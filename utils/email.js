const nodemailer = require('nodemailer');

const APP_URL = process.env.APP_URL || 'http://localhost:3000';

async function sendVerificationEmail(email, token, name) {
  const verifyUrl = `${APP_URL}/api/auth/verify/${token}`;

  // Try SMTP first, fall back to console
  if (process.env.SMTP_HOST && process.env.SMTP_USER) {
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: false,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      });

      await transporter.sendMail({
        from: process.env.SMTP_FROM || 'noreply@sitescope.io',
        to: email,
        subject: 'Verify your SiteScope account',
        html: `
          <div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:40px 20px;background:#0c1628;color:#e0e6f0;border-radius:12px;">
            <h2 style="color:#00d4aa;">Welcome to SiteScope</h2>
            <p>Hi ${name || 'there'},</p>
            <p>Click below to verify your email address:</p>
            <a href="${verifyUrl}" style="display:inline-block;padding:12px 32px;background:#00d4aa;color:#060d18;text-decoration:none;border-radius:8px;font-weight:700;margin:16px 0;">Verify Email</a>
            <p style="color:#7a8ba8;font-size:13px;">Or copy this link: ${verifyUrl}</p>
          </div>
        `
      });
      console.log(`✅ Verification email sent to ${email}`);
      return;
    } catch (err) {
      console.error('SMTP error:', err.message);
    }
  }

  // Console fallback
  console.log('\n' + '='.repeat(60));
  console.log('📧 EMAIL VERIFICATION (console fallback)');
  console.log('='.repeat(60));
  console.log(`To: ${email}`);
  console.log(`Subject: Verify your SiteScope account`);
  console.log(`Verify URL: ${verifyUrl}`);
  console.log('='.repeat(60) + '\n');
}

module.exports = { sendVerificationEmail };
