const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { signToken, requireAuth } = require('../middleware/auth');
const { requireFields, isValidEmail } = require('../middleware/validate');

const router = express.Router();

// POST /api/auth/register
router.post('/register', requireFields(['name', 'email', 'password']), async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const allowedRole = ['host', 'manager'].includes(role) ? role : 'host';
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: allowedRole,
      title: allowedRole === 'manager' ? 'Floor Manager' : 'Floor Host',
    });

    const token = signToken(user);
    res.status(201).json({ token, user: user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login
router.post('/login', requireFields(['email', 'password']), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const match = await user.comparePassword(password);
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signToken(user);
    res.json({ token, user: user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/demo — One-Click Portfolio Demo Host / Manager Login
router.post('/demo', async (req, res, next) => {
  try {
    const requestedRole = req.body?.role === 'admin' || req.body?.role === 'manager' ? 'admin' : 'host';
    const targetEmail = requestedRole === 'admin' ? 'manager@tablepulse.io' : 'host@tablepulse.io';

    let user = await User.findOne({ email: targetEmail });
    if (!user) {
      const passwordHash = await bcrypt.hash('demo1234', 10);
      user = await User.create({
        name: requestedRole === 'admin' ? 'Maya Lin' : 'Alex Rivera',
        email: targetEmail,
        passwordHash,
        role: requestedRole,
        title: requestedRole === 'admin' ? 'General Manager' : 'Lead Floor Host',
      });
    }

    const token = signToken(user);
    res.json({ token, user: user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
});

module.exports = router;
