const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { PrismaClient } = require('@prisma/client');
const { generateToken, authMiddleware } = require('../middleware/auth');
const { sendVerificationEmail } = require('../utils/email');
const router = express.Router();
const prisma = new PrismaClient();

// Signup
router.post('/signup', async (req, res) => {
  try {
    const { email, password, name } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
    if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) return res.status(400).json({ error: 'Invalid email address' });

    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (existing) return res.status(409).json({ error: 'Account already exists with this email' });

    const hash = await bcrypt.hash(password, 12);
    const verifyToken = crypto.randomBytes(32).toString('hex');

    const user = await prisma.user.create({
      data: { email: email.toLowerCase(), password: hash, name: name || null, verifyToken }
    });

    // Send verification email (falls back to console)
    await sendVerificationEmail(user.email, verifyToken, user.name);

    const token = generateToken(user);
    res.cookie('token', token, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    res.json({
      user: { id: user.id, email: user.email, name: user.name, verified: user.verified },
      message: 'Account created successfully'
    });
  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ error: 'Failed to create account' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user) return res.status(401).json({ error: 'Invalid email or password' });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: 'Invalid email or password' });

    const token = generateToken(user);
    res.cookie('token', token, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    res.json({
      user: { id: user.id, email: user.email, name: user.name, verified: user.verified }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Failed to login' });
  }
});

// Logout
router.post('/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ message: 'Logged out' });
});

// Get current user
router.get('/me', authMiddleware, (req, res) => {
  res.json({ user: req.user });
});

// Verify email
router.get('/verify/:token', async (req, res) => {
  try {
    const user = await prisma.user.findFirst({ where: { verifyToken: req.params.token } });
    if (!user) return res.status(400).json({ error: 'Invalid verification link' });

    await prisma.user.update({
      where: { id: user.id },
      data: { verified: true, verifyToken: null }
    });

    res.json({ message: 'Email verified successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Verification failed' });
  }
});

// Forgot password
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email required' });

    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    // Always return success to prevent email enumeration
    if (!user) return res.json({ message: 'If an account exists, a reset link has been sent.' });

    const resetToken = crypto.randomBytes(32).toString('hex');
    await prisma.user.update({ where: { id: user.id }, data: { resetToken: resetToken } });

    const APP_URL = process.env.APP_URL || 'http://localhost:3000';
    const resetUrl = `${APP_URL}/api/auth/reset/${resetToken}`;

    // Try SMTP, fall back to console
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
          subject: 'Reset your SiteScope password',
          html: `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:40px 20px;background:#0c1628;color:#e0e6f0;border-radius:12px;"><h2 style="color:#00d4aa;">Password Reset</h2><p>Click below to reset your password:</p><a href="${resetUrl}" style="display:inline-block;padding:12px 32px;background:#00d4aa;color:#060d18;text-decoration:none;border-radius:8px;font-weight:700;margin:16px 0;">Reset Password</a><p style="color:#7a8ba8;font-size:13px;">Or copy: ${resetUrl}</p></div>`
        });
        console.log(`✅ Reset email sent to ${email}`);
      } catch (err) {
        console.error('SMTP error:', err.message);
      }
    }

    console.log('\n' + '='.repeat(60));
    console.log('🔑 PASSWORD RESET LINK (console fallback)');
    console.log('='.repeat(60));
    console.log(`To: ${email}`);
    console.log(`Reset URL: ${resetUrl}`);
    console.log('='.repeat(60) + '\n');

    // If no SMTP configured, return the link directly (dev mode)
    const smtpConfigured = !!(process.env.SMTP_HOST && process.env.SMTP_USER);

    res.json({ message: smtpConfigured ? 'If an account exists, a reset link has been sent.' : 'Reset link generated (check response)', resetUrl: resetUrl, emailSent: smtpConfigured });
  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({ error: 'Failed to process request' });
  }
});

// Reset password page
router.get('/reset/:token', async (req, res) => {
  try {
    const user = await prisma.user.findFirst({ where: { resetToken: req.params.token } });
    if (!user) return res.status(400).send('<html><body style="font-family:system-ui;background:#060d18;color:#e0e6f0;display:flex;align-items:center;justify-content:center;height:100vh"><div style="text-align:center"><h1 style="color:#ff6b6b">Invalid or Expired Link</h1><p style="color:#7a8ba8">This reset link is no longer valid.</p><a href="/" style="color:#00d4aa">← Back to SiteScope</a></div></body></html>');

    // Show inline reset form
    res.send(`<html><head><title>Reset Password — SiteScope</title><style>body{font-family:system-ui,sans-serif;background:#060d18;color:#e0e6f0;display:flex;align-items:center;justify-content:center;height:100vh;margin:0}form{background:#0c1628;padding:36px;border-radius:16px;border:1px solid #1a2a4a;max-width:380px;width:100%}h2{margin-bottom:20px}input{width:100%;padding:12px 14px;background:#060d18;border:1px solid #1a2a4a;border-radius:8px;color:#e0e6f0;font-size:15px;margin-bottom:14px;outline:none;box-sizing:border-box}input:focus{border-color:#00d4aa}button{width:100%;padding:12px;background:#00d4aa;color:#060d18;border:none;border-radius:8px;font-size:15px;font-weight:700;cursor:pointer}</style></head><body><form method="POST" action="/api/auth/reset/${req.params.token}"><h2>Reset Password</h2><input type="password" name="password" placeholder="New password (min 6 chars)" required minlength="6"><button type="submit">Reset Password</button></form></body></html>`);
  } catch (err) {
    res.status(500).send('Error');
  }
});

// Handle reset submission
router.post('/reset/:token', async (req, res) => {
  try {
    const { password } = req.body;
    if (!password || password.length < 6) return res.status(400).send('Password must be at least 6 characters');

    const user = await prisma.user.findFirst({ where: { resetToken: req.params.token } });
    if (!user) return res.status(400).send('Invalid or expired link');

    const hash = await bcrypt.hash(password, 12);
    await prisma.user.update({ where: { id: user.id }, data: { password: hash, resetToken: null } });

    res.send(`<html><head><title>Password Reset — SiteScope</title><style>body{font-family:system-ui,sans-serif;background:#060d18;color:#e0e6f0;display:flex;align-items:center;justify-content:center;height:100vh;margin:0}div{text-align:center}h1{color:#00d4aa}a{color:#00d4aa;text-decoration:none}</style></head><body><div><h1>✓ Password Reset</h1><p style="color:#7a8ba8">Your password has been updated.</p><a href="/">← Sign in to SiteScope</a></div></body></html>`);
  } catch (err) {
    res.status(500).send('Error resetting password');
  }
});

module.exports = router;
