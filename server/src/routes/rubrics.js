import express from 'express';
import Rubric from '../models/Rubric.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.get('/', async (_req, res) => {
  try {
    const rubrics = await Rubric.find().sort({ isDefault: -1, createdAt: -1 });
    res.json({ rubrics });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const { title, description, criteria, isDefault } = req.body || {};
    if (!title || !Array.isArray(criteria) || criteria.length === 0) {
      return res.status(400).json({ error: 'Rubric title and criteria are required.' });
    }
    const totalWeight = criteria.reduce((sum, c) => sum + Number(c.weight || 0), 0);
    if (totalWeight !== 100) {
      return res.status(400).json({
        error: `Criterion weights must total 100% (currently ${totalWeight}%).`,
      });
    }

    if (isDefault) {
      await Rubric.updateMany({}, { isDefault: false });
    }

    const rubric = await Rubric.create({
      title: title.trim(),
      description: description?.trim() || '',
      isDefault: Boolean(isDefault),
      criteria: criteria.map((c, idx) => ({
        key: c.key?.trim() || `criterion_${idx + 1}`,
        label: c.label.trim(),
        description: c.description?.trim() || 'Evaluate quality and alignment.',
        weight: Number(c.weight),
        maxScore: Number(c.maxScore || 5),
      })),
      createdBy: req.user._id,
    });

    res.status(201).json({ rubric });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
