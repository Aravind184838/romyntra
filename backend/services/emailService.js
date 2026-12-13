import nodemailer from 'nodemailer';

const EMAIL_USER = process.env.EMAIL_USER || 'test@example.com';
const EMAIL_PASS = process.env.EMAIL_PASS || 'password';
const EMAIL_SERVICE = process.env.EMAIL_SERVICE || 'gmail';
const OTP_EXPIRE_MINUTES = parseInt(process.env.OTP_EXPIRE_MINUTES) || 10;

let transporter = null;
let initPromise = null;

// Lazy initialization (non-blocking)
const ensureTransporter = async () => {
  if (transporter) return;

  // If already initializing, wait for it
  if (initPromise) {
    return initPromise;
  }

  // Start initialization
  initPromise = initTransporter();
  return initPromise;
};

const initTransporter = async () => {
  try {
    // Real credentials provided
    if (EMAIL_USER !== 'test@example.com' && EMAIL_PASS !== 'password') {
      transporter = nodemailer.createTransport({
        service: EMAIL_SERVICE,
        auth: { user: EMAIL_USER, pass: EMAIL_PASS }
      });
      console.log('📧 Email service: Real credentials ready');
      return;
    }

    // Test mode: request Ethereal account
    console.log('📧 Email service: Requesting Ethereal test account (this may take a few seconds)...');
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: { user: testAccount.user, pass: testAccount.pass }
    });
    console.log('📧 Email service: TEST mode ready (Ethereal)');
  } catch (err) {
    console.error('📧 Email service: Ethereal initialization failed, using fallback');
    // Fallback: dummy transporter that just logs
    transporter = {
      sendMail: async (opts) => {
        console.log(`📧 [FALLBACK] Would send OTP email to: ${opts.to}`);
        return { messageId: 'fallback-' + Date.now() };
      }
    };
  }
  initPromise = null;
};

// Start initialization in background (non-blocking)
initTransporter().catch(err => {
  console.error('📧 Email service background init error:', err.message);
  // Still set a fallback transporter
  transporter = {
    sendMail: async (opts) => {
      console.log(`📧 [FALLBACK] Would send OTP email to: ${opts.to}`);
      return { messageId: 'fallback-' + Date.now() };
    }
  };
});

export const sendOTPEmail = async (email, otp) => {
  try {
    // If using the default test account, bypass SMTP sending to avoid slow internet/network requests
    if (EMAIL_USER === 'test@example.com') {
      console.log(`📧 [BYPASS] Default email test account detected. Logging OTP directly:`);
      console.log(`\n🔑 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
      console.log(`🔑  DEV OTP for ${email}: ${otp}`);
      console.log(`🔑 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);
      return true;
    }

    // Ensure transporter is ready (wait up to 35 seconds for initialization)
    await ensureTransporter();

    if (!transporter) {
      throw new Error('Email service could not initialize');
    }

    const mailOptions = {
      from: EMAIL_USER !== 'test@example.com' ? EMAIL_USER : 'noreply@romyntra.com',
      to: email,
      subject: '💘 Your Romyntra OTP Code',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #f43f5e 0%, #a855f7 100%); color: white; padding: 32px; border-radius: 16px; text-align: center; margin-bottom: 20px;">
            <h1 style="margin: 0; font-size: 28px;">💘 Romyntra</h1>
            <p style="margin: 8px 0 0 0; font-size: 14px; opacity: 0.9;">Your verification code</p>
          </div>
          
          <div style="background: #f8f9fa; padding: 24px; border-radius: 12px; text-align: center; margin-bottom: 20px;">
            <p style="margin: 0 0 16px 0; color: #666; font-size: 14px;">Enter this code to verify your account:</p>
            <div style="background: white; border: 3px solid #f43f5e; border-radius: 8px; padding: 16px; margin-bottom: 12px;">
              <div style="font-size: 36px; font-weight: bold; letter-spacing: 4px; color: #f43f5e; font-family: 'Courier New', monospace;">
                ${otp}
              </div>
            </div>
            <p style="margin: 0; color: #999; font-size: 12px;">
              This code expires in ${OTP_EXPIRE_MINUTES} minutes
            </p>
          </div>
          
          <div style="background: white; padding: 20px; border-radius: 12px; border: 1px solid #e0e0e0; margin-bottom: 20px;">
            <p style="margin: 0 0 12px 0; color: #666; font-size: 14px;">
              <strong>Didn't request this code?</strong>
            </p>
            <p style="margin: 0; color: #999; font-size: 12px;">
              If you didn't request this verification code, please ignore this email. Your account remains secure.
            </p>
          </div>
          
          <div style="text-align: center; color: #999; font-size: 12px;">
            <p style="margin: 0;">© 2024 Romyntra. Find love. Plan the perfect date.</p>
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);

    // Always log OTP in dev mode for easy access
    if (process.env.NODE_ENV !== 'production') {
      console.log(`\n🔑 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
      console.log(`🔑  DEV OTP for ${email}: ${otp}`);
      console.log(`🔑 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);
    }

    // For Ethereal test emails, provide clickable preview URL
    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      console.log(`📧 [Email OTP] Ethereal preview (fake inbox): ${previewUrl}`);
    } else {
      console.log(`📧 [Email OTP] Sent to ${email} | ID: ${info.messageId}`);
    }

    return true;
  } catch (error) {
    console.error(`📧 [Email OTP Error] Failed to send to ${email}:`, error.message);
    throw error;
  }
};

export default { sendOTPEmail };
