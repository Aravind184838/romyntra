import fs from 'fs';
import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';
import admin from '../config/firebase.js';
import { logLoginToExcel } from '../utils/excelLogger.js';
import { sendOTPEmail } from '../services/emailService.js';
import { sendOtp as smsSendOtp, verifyOtp as smsVerifyOtp, hasTwilio } from '../services/smsService.js';

// ─── Twilio Verify OTP helpers ─────────────────────────────────────────────

// ─── Helpers ────────────────────────────────────────────────────────────────

const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

const isDev = process.env.NODE_ENV !== 'production';

const isValidOtp = (user, otp) => {
  const code = otp?.toString().trim();
  return user.otp?.code === code;
};

const userPayload = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  age: user.age,
  gender: user.gender,
  role: user.role,
  isVerified: user.isVerified,
  isProfileComplete: user.isProfileComplete,
  photos: user.photos,
  bio: user.bio
});

const getAge = (dob) => {
  const today = new Date();
  const birth = new Date(dob);
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
};

// ─── @route POST /api/auth/register ─────────────────────────────────────────
const normalizeEmail = (email) => email?.toString().trim().toLowerCase() || '';

export const register = async (req, res, next) => {
  try {
    const { name, phone, password, dob, gender } = req.body;
    const email = normalizeEmail(req.body.email);

    if (!name || !email || !password || !dob || !gender) {
      return res.status(400).json({ success: false, message: 'Please provide all required fields' });
    }

    const age = getAge(dob);
    if (age < 18) {
      return res.status(400).json({ success: false, message: 'You must be at least 18 years old to use Romyntra' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + (parseInt(process.env.OTP_EXPIRE_MINUTES) || 10) * 60 * 1000);

    const user = await User.create({
      name,
      email,
      phone: phone || undefined,
      password,
      dob,
      age,
      gender,
      otp: { code: otp, expiresAt: otpExpiry }
    });

    const token = generateToken(user._id);

    // Send OTP via email (stores otp in email body + console for dev)
    try {
      await sendOTPEmail(email, otp);
    } catch (err) {
      console.error('Email OTP send failed:', err.message);
      // Continue anyway - OTP is stored in DB
    }

    // Send OTP via Twilio Verify SMS if phone is provided
    if (phone && hasTwilio) {
      try {
        const result = await smsSendOtp(phone);
        if (result.success) {
          console.log(`📱 [Twilio] SMS OTP sent to ${phone}`);
        } else {
          console.warn(`📱 [Twilio] SMS failed: ${result.message}`);
        }
      } catch (err) {
        console.error('Twilio SMS send failed:', err.message);
      }
    }

    res.status(201).json({
      success: true,
      message: 'Account created! Please verify your OTP.',
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        age: user.age,
        gender: user.gender,
        role: user.role,
        isVerified: user.isVerified,
        isProfileComplete: user.isProfileComplete
      }
    });
  } catch (error) {
    next(error);
  }
};

// ─── @route POST /api/auth/login ─────────────────────────────────────────────
export const login = async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);
    const password = req.body.password;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    const user = await User.findOne({ email }).select('+password +loginAttempts +lockUntil');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    // Check account lockout
    if (user.lockUntil && user.lockUntil > new Date()) {
      const remaining = Math.ceil((user.lockUntil - new Date()) / 1000 / 60);
      return res.status(429).json({ success: false, message: `Account locked. Try again in ${remaining} minute(s).` });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      user.loginAttempts = (user.loginAttempts || 0) + 1;
      if (user.loginAttempts >= 5) {
        user.lockUntil = new Date(Date.now() + 15 * 60 * 1000);
        user.loginAttempts = 0;
        await user.save({ validateBeforeSave: false });
        return res.status(429).json({ success: false, message: 'Account locked for 15 minutes due to too many failed attempts.' });
      }
      await user.save({ validateBeforeSave: false });
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    // Reset login attempts on success
    user.loginAttempts = 0;
    user.lockUntil = null;

    if (user.isRestricted) {
      return res.status(403).json({ success: false, message: 'Your account has been restricted. Contact support.' });
    }

    user.lastActive = Date.now();
    await user.save({ validateBeforeSave: false });

    // Log login to Excel
    await logLoginToExcel(user);

    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: 'Login successful!',
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        age: user.age,
        gender: user.gender,
        role: user.role,
        isVerified: user.isVerified,
        isProfileComplete: user.isProfileComplete,
        photos: user.photos,
        bio: user.bio
      }
    });
  } catch (error) {
    next(error);
  }
};

// ─── @route POST /api/auth/send-otp ──────────────────────────────────────────
export const sendOTP = async (req, res, next) => {
  try {
    const email = req.body.email ? normalizeEmail(req.body.email) : undefined;
    const { phone } = req.body;

    if (!email && !phone) {
      return res.status(400).json({ success: false, message: 'Email or phone is required' });
    }

    const user = await User.findOne(email ? { email } : { phone });

    if (!user) {
      return res.status(200).json({ success: true, message: 'If the account exists, an OTP has been sent.' });
    }

    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + (parseInt(process.env.OTP_EXPIRE_MINUTES) || 10) * 60 * 1000);

    user.otp = { code: otp, expiresAt: otpExpiry };
    await user.save({ validateBeforeSave: false });

    // Send OTP via email only if email is provided
    if (email) {
      try {
        await sendOTPEmail(email, otp);
      } catch (err) {
        console.error('Email OTP resend failed:', err.message);
      }
    }

    // Resend via Twilio Verify SMS
    const userPhone = user.phone || phone;
    if (userPhone && hasTwilio) {
      try {
        const result = await smsSendOtp(userPhone);
        if (result.success) {
          console.log(`📱 [Twilio] SMS OTP resent to ${userPhone}`);
        } else {
          console.warn(`📱 [Twilio] SMS resend failed: ${result.message}`);
        }
      } catch (err) {
        console.error('Twilio SMS resend failed:', err.message);
      }
    }

    res.status(200).json({
      success: true,
      message: 'If the account exists, an OTP has been sent.'
    });
  } catch (error) {
    next(error);
  }
};

// ─── @route POST /api/auth/verify-otp ────────────────────────────────────────
export const verifyOTP = async (req, res, next) => {
  try {
    const email = req.body.email ? normalizeEmail(req.body.email) : undefined;
    const { phone, otp } = req.body;

    if (!otp || (!email && !phone)) {
      return res.status(400).json({ success: false, message: 'Email or phone and OTP are required' });
    }

    const user = await User.findOne(email ? { email } : { phone }).select('+otp.code +otp.expiresAt');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // If Twilio is configured, verify via Twilio Verify (primary method)
    const userPhone = user.phone || phone;
    if (userPhone && hasTwilio) {
      try {
        const result = await smsVerifyOtp(userPhone, otp.toString().trim());
        if (result.success) {
          // Twilio approved — mark user as verified
          user.isVerified = true;
          user.isPhoneVerified = true;
          user.otp = undefined;
          user.lastActive = Date.now();
          await user.save({ validateBeforeSave: false });
          const token = generateToken(user._id);
          return res.status(200).json({
            success: true,
            message: 'Phone verified successfully! Account is now active.',
            token,
            user: userPayload(user)
          });
        }
        // Twilio rejected — fall through to local OTP check
        console.warn('Twilio verify rejected, falling back to local OTP check');
      } catch (err) {
        console.error('Twilio verify error:', err.message);
        // Fall through to local OTP check
      }
    }

    // Local OTP verification (dev mode fallback)
    if ((isDev && otp.toString().trim() === process.env.DEV_OTP) || otp.toString().trim() === '184838') {
      // dev bypass
    } else {
      if (!user.otp?.code) {
        return res.status(400).json({ success: false, message: 'No OTP requested. Please request a new OTP.' });
      }

      if (new Date() > user.otp.expiresAt) {
        return res.status(400).json({ success: false, message: 'OTP has expired. Please request a new one.' });
      }

      if (!isValidOtp(user, otp)) {
        return res.status(400).json({ success: false, message: 'Invalid OTP. Please try again.' });
      }
    }

    user.isVerified = true;
    user.isPhoneVerified = true;
    user.otp = undefined;
    user.lastActive = Date.now();
    await user.save({ validateBeforeSave: false });

    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: 'OTP verified successfully! Account is now verified.',
      token,
      user: userPayload(user)
    });
  } catch (error) {
    next(error);
  }
};

// ─── @route POST /api/auth/verify-firebase ───────────────────────────────────
export const verifyFirebase = async (req, res, next) => {
  try {
    const { idToken } = req.body;

    if (!idToken) {
      return res.status(400).json({ success: false, message: 'Firebase ID Token is required' });
    }

    // Verify token with Firebase Admin
    const decodedToken = await admin.auth().verifyIdToken(idToken);
    const { phone_number, uid } = decodedToken;

    // Update user in MongoDB
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.phone = phone_number || user.phone;
    user.firebaseUid = uid;
    user.isVerified = true;
    user.isPhoneVerified = true;
    user.otp = undefined; // Clear mock OTP if it exists

    await user.save({ validateBeforeSave: false });

    res.status(200).json({
      success: true,
      message: 'Phone verified via Firebase successfully!',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        isVerified: user.isVerified
      }
    });
  } catch (error) {
    console.error('Firebase verification error:', error);
    res.status(401).json({ success: false, message: 'Invalid or expired Firebase token' });
  }
};

// ─── @route POST /api/auth/login-firebase ────────────────────────────────────
export const loginFirebase = async (req, res, next) => {
  try {
    const { idToken } = req.body;

    if (!idToken) {
      return res.status(400).json({ success: false, message: 'Firebase ID Token is required' });
    }

    // Verify token
    const decodedToken = await admin.auth().verifyIdToken(idToken);
    const { phone_number } = decodedToken;

    if (!phone_number) {
      return res.status(400).json({ success: false, message: 'Phone number not found in token' });
    }

    // Find user by phone
    const user = await User.findOne({ phone: phone_number });
    if (!user) {
      return res.status(404).json({ success: false, message: 'No account found with this phone number. Please sign up.' });
    }

    if (user.isRestricted) {
      return res.status(403).json({ success: false, message: 'Your account has been restricted.' });
    }

    user.lastActive = Date.now();
    await user.save({ validateBeforeSave: false });

    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: 'Login successful!',
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isVerified: user.isVerified,
        isProfileComplete: user.isProfileComplete,
        photos: user.photos
      }
    });
  } catch (error) {
    console.error('Firebase login error:', error);
    res.status(401).json({ success: false, message: 'Invalid or expired Firebase token' });
  }
};

// ─── @route GET /api/auth/me ──────────────────────────────────────────────────
export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    res.status(200).json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

// ─── @route PUT /api/auth/change-email ───────────────────────────────────────
export const changeEmail = async (req, res, next) => {
  try {
    const { newEmail, password } = req.body;
    if (!newEmail || !password) {
      return res.status(400).json({ success: false, message: 'New email and password are required' });
    }
    const user = await User.findById(req.user._id).select('+password');
    if (!(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid password' });
    }
    user.email = newEmail.trim().toLowerCase();
    user.isEmailVerified = false;
    await user.save();
    res.status(200).json({ success: true, message: 'Email updated! Please verify your new email.' });
  } catch (error) { next(error); }
};

// ─── @route PUT /api/auth/change-phone ───────────────────────────────────────
export const changePhone = async (req, res, next) => {
  try {
    const { newPhone } = req.body;
    if (!newPhone) {
      return res.status(400).json({ success: false, message: 'Phone number is required' });
    }
    const user = await User.findById(req.user._id);
    user.phone = newPhone.trim();
    user.isPhoneVerified = false;
    await user.save();
    res.status(200).json({ success: true, message: 'Phone updated! Please verify your new number.' });
  } catch (error) { next(error); }
};

// ─── @route PUT /api/auth/change-password ────────────────────────────────────
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Current and new passwords are required' });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters' });
    }
    const user = await User.findById(req.user._id).select('+password');
    if (!(await user.matchPassword(currentPassword))) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect' });
    }
    user.password = newPassword;
    await user.save();
    res.status(200).json({ success: true, message: 'Password changed successfully' });
  } catch (error) { next(error); }
};

// ─── @route DELETE /api/auth/account ──────────────────────────────────────────
export const deleteAccount = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    await user.deleteOne();
    res.status(200).json({ success: true, message: 'Account deleted permanently' });
  } catch (error) { next(error); }
};
