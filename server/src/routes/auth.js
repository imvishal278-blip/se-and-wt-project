import express from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Project from '../models/Project.js';
import Review from '../models/Review.js';
import { requireAuth, requireRole, signToken } from '../middleware/auth.js';

const router = express.Router();

router.get('/demo-accounts', async (_req, res) => {
  try {
    const users = await User.find({
      username: { $in: ['student', 'viewer', 'admin'] },
    }).sort({ role: 1 });

    res.json({
      accounts: users.map((u) => u.toPublicJSON()),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { identifier, email, username, password, expectedRole } = req.body || {};
    const rawLookup = (identifier || username || email || '').toLowerCase().trim();
    if (!rawLookup || !password) {
      return res.status(400).json({ error: 'Username/email and password are required.' });
    }

    // Support common spelling alias 'veiwer' -> 'viewer'
    const normalizedLookup = rawLookup === 'veiwer' ? 'viewer' : rawLookup;

    const user = await User.findOne({
      $or: [{ username: normalizedLookup }, { email: normalizedLookup }],
    });

    if (!user || !(await user.verifyPassword(password))) {
      return res.status(401).json({ error: 'Invalid username/email or password.' });
    }

    if (expectedRole && user.role !== expectedRole) {
      return res.status(403).json({
        error: `This account belongs to the ${user.role} portal, not the ${expectedRole} portal.`,
      });
    }

    const token = signToken(user);
    res.json({ token, user: user.toPublicJSON() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/register', async (req, res) => {
  try {
    const { name, username, email, password, role, department } = req.body || {};
    if (!name?.trim() || !username?.trim() || !email?.trim() || !password) {
      return res.status(400).json({
        error: 'Full name, username, email, and password are required.',
      });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const normalizedUsername = username.toLowerCase().trim().replace(/\s+/g, '');
    const normalizedEmail = email.toLowerCase().trim();

    const existing = await User.findOne({
      $or: [{ email: normalizedEmail }, { username: normalizedUsername }],
    });
    if (existing) {
      return res.status(409).json({
        error:
          existing.username === normalizedUsername
            ? 'Username is already taken.'
            : 'An account with this email already exists.',
      });
    }

    const safeRole = role === 'reviewer' ? 'reviewer' : 'student';
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      username: normalizedUsername,
      email: normalizedEmail,
      passwordHash,
      role: safeRole,
      department: department?.trim() || 'Computer Science & Engineering',
    });

    const token = signToken(user);
    res.status(201).json({ token, user: user.toPublicJSON() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user.toPublicJSON() });
});

router.get('/reviewers', requireAuth, requireRole('admin'), async (_req, res) => {
  try {
    const reviewers = await User.find({ role: 'reviewer' }).sort({ name: 1 });
    const projects = await Project.find({
      status: { $in: ['Under Review', 'Revisions Requested'] },
    }).select('assignedReviewers');

    const loadMap = new Map();
    for (const p of projects) {
      for (const rId of p.assignedReviewers) {
        const key = rId.toString();
        loadMap.set(key, (loadMap.get(key) || 0) + 1);
      }
    }

    res.json({
      reviewers: reviewers.map((r) => ({
        ...r.toPublicJSON(),
        activeAssignments: loadMap.get(r._id.toString()) || 0,
      })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/users', requireAuth, requireRole('admin'), async (_req, res) => {
  try {
    const [users, projects, reviews] = await Promise.all([
      User.find().sort({ role: 1, createdAt: -1 }),
      Project.find().select('author status'),
      Review.find().select('reviewer'),
    ]);

    const submittedCount = new Map();
    const reviewedCount = new Map();

    for (const p of projects) {
      const k = p.author.toString();
      submittedCount.set(k, (submittedCount.get(k) || 0) + 1);
    }
    for (const r of reviews) {
      const k = r.reviewer.toString();
      reviewedCount.set(k, (reviewedCount.get(k) || 0) + 1);
    }

    res.json({
      users: users.map((u) => {
        const pub = u.toPublicJSON();
        return {
          ...pub,
          submittedProjects: submittedCount.get(pub.id) || 0,
          completedReviews: reviewedCount.get(pub.id) || 0,
        };
      }),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
