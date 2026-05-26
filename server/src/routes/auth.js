const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { protect, generateToken } = require('../middleware/auth');
const { encrypt, decrypt } = require('../services/cryptoService');
const { verifyTransporter } = require('../services/emailService');

// POST /api/auth/signup
router.post('/signup', async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(409).json({ error: 'Email already registered.' });

    const user = await User.create({ name, email, password });
    const token = generateToken(user._id);

    res.status(201).json({
      message: 'Account created successfully!',
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        senderEmail: user.senderEmail,
        isEmailConfigured: user.isEmailConfigured,
        plan: user.plan,
        preferences: user.preferences,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = generateToken(user._id);
    res.json({
      message: 'Login successful!',
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        senderEmail: user.senderEmail,
        senderName: user.senderName,
        isEmailConfigured: user.isEmailConfigured,
        plan: user.plan,
        preferences: user.preferences,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  res.json({ user: req.user });
});

// PUT /api/auth/profile
router.put('/profile', protect, async (req, res, next) => {
  try {
    const { name, senderName, preferences } = req.body;
    const updates = {};
    if (name) updates.name = name;
    if (senderName) updates.senderName = senderName;
    if (preferences) updates.preferences = { ...req.user.preferences, ...preferences };

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
    res.json({ message: 'Profile updated.', user });
  } catch (err) {
    next(err);
  }
});

// PUT /api/auth/change-password
router.put('/change-password', protect, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current and new passwords are required.' });
    }
    const user = await User.findById(req.user._id).select('+password');
    if (!(await user.comparePassword(currentPassword))) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }
    user.password = newPassword;
    await user.save();
    res.json({ message: 'Password changed successfully.' });
  } catch (err) {
    next(err);
  }
});

// PUT /api/auth/email-config — Save & verify Gmail config
router.put('/email-config', protect, async (req, res, next) => {
  try {
    const { senderEmail, appPassword, senderName } = req.body;
    if (!senderEmail || !appPassword) {
      return res.status(400).json({ error: 'Sender email and app password are required.' });
    }

    // Encrypt the app password
    const encryptedAppPassword = encrypt(appPassword);

    // Verify credentials with Gmail
    try {
      await verifyTransporter(senderEmail, encryptedAppPassword);
    } catch (verifyErr) {
      return res.status(400).json({
        error: 'Gmail verification failed. Please check your email and app password.',
        detail: verifyErr.message,
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { senderEmail, encryptedAppPassword, senderName, isEmailConfigured: true },
      { new: true }
    );

    res.json({ message: 'Email configuration saved and verified!', user });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/auth/email-config
router.delete('/email-config', protect, async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user._id, {
      $unset: { senderEmail: '', encryptedAppPassword: '' },
      isEmailConfigured: false,
    });
    res.json({ message: 'Email configuration removed.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
