import twilio from 'twilio';

const TWILIO_ACCOUNT_SID  = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_AUTH_TOKEN   = process.env.TWILIO_AUTH_TOKEN;
const TWILIO_VERIFY_SID   = process.env.TWILIO_VERIFY_SID;   // e.g. VA...

export const hasTwilio = !!(TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN && TWILIO_VERIFY_SID);

let client = null;

const getClient = () => {
  if (!client && hasTwilio) {
    client = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
  }
  return client;
};

/**
 * Normalize a phone number to E.164 format (+91XXXXXXXXXX for India).
 */
export const normalizePhoneE164 = (phone) => {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length >= 11 && digits.length <= 15) return `+${digits}`;
  return null;
};

/**
 * Send OTP via Twilio Verify SMS.
 * Returns { success: true } or { success: false, message: string }
 */
export const sendOtp = async (phone) => {
  if (!hasTwilio) {
    console.warn('[SMS] Twilio not configured — skipping SMS OTP');
    return { success: false, message: 'Twilio not configured' };
  }

  const e164 = normalizePhoneE164(phone);
  if (!e164) {
    console.error(`[SMS] Invalid phone number: ${phone}`);
    return { success: false, message: 'Invalid phone number' };
  }

  try {
    const verification = await getClient()
      .verify.v2.services(TWILIO_VERIFY_SID)
      .verifications.create({ to: e164, channel: 'sms' });

    console.log(`📱 [Twilio Verify] OTP sent to ${e164} — status: ${verification.status}`);
    return { success: true, status: verification.status };
  } catch (err) {
    console.error(`[SMS] Twilio send error: ${err.message}`);
    return { success: false, message: err.message };
  }
};

/**
 * Verify OTP token via Twilio Verify.
 * Returns { success: true } or { success: false, message: string }
 */
export const verifyOtp = async (phone, token) => {
  if (!hasTwilio) {
    return { success: false, message: 'Twilio not configured' };
  }

  const e164 = normalizePhoneE164(phone);
  if (!e164) {
    return { success: false, message: 'Invalid phone number' };
  }

  try {
    const check = await getClient()
      .verify.v2.services(TWILIO_VERIFY_SID)
      .verificationChecks.create({ to: e164, code: String(token).trim() });

    if (check.status === 'approved') {
      console.log(`📱 [Twilio Verify] OTP approved for ${e164}`);
      return { success: true };
    }

    console.warn(`📱 [Twilio Verify] OTP rejected for ${e164} — status: ${check.status}`);
    return { success: false, message: 'Invalid or expired OTP' };
  } catch (err) {
    console.error(`[SMS] Twilio verify error: ${err.message}`);
    return { success: false, message: err.message };
  }
};

export default { sendOtp, verifyOtp, normalizePhoneE164, hasTwilio };
