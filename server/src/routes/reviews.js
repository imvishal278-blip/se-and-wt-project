import express from 'express';
import Project from '../models/Project.js';
import Rubric from '../models/Rubric.js';
import Review from '../models/Review.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.post('/', requireAuth, requireRole('reviewer', 'admin'), async (req, res) => {
  try {
    const {
      projectId,
      scores,
      overallFeedback,
      strengths,
      actionableImprovements,
      decision,
    } = req.body || {};

    if (!projectId || !Array.isArray(scores) || !overallFeedback?.trim() || !decision) {
      return res.status(400).json({
        error: 'Project ID, rubric scores, overall feedback, and decision are required.',
      });
    }

    if (!['Approve', 'Request Revisions'].includes(decision)) {
      return res.status(400).json({ error: 'Decision must be Approve or Request Revisions.' });
    }

    const project = await Project.findById(projectId).populate('rubric');
    if (!project) return res.status(404).json({ error: 'Project not found.' });

    const isAssigned = project.assignedReviewers.some(
      (id) => id.toString() === req.user._id.toString()
    );
    if (!isAssigned && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'You are not assigned as a reviewer for this project.' });
    }

    const rubric = project.rubric || (await Rubric.findOne({ isDefault: true }));
    if (!rubric) {
      return res.status(400).json({ error: 'Project does not have an evaluation rubric attached.' });
    }

    const normalizedScores = rubric.criteria.map((criterion) => {
      const submitted = scores.find((s) => s.criterionKey === criterion.key);
      const numericScore = Number(submitted?.score);
      if (!numericScore || numericScore < 1 || numericScore > criterion.maxScore) {
        throw new Error(
          `Score for "${criterion.label}" must be between 1 and ${criterion.maxScore}.`
        );
      }
      return {
        criterionKey: criterion.key,
        criterionLabel: criterion.label,
        weight: criterion.weight,
        maxScore: criterion.maxScore,
        score: numericScore,
        comment: submitted?.comment?.trim() || '',
      };
    });

    const weightedTotal = Math.round(
      normalizedScores.reduce((acc, item) => acc + (item.score / item.maxScore) * item.weight, 0)
    );

    const review = await Review.findOneAndUpdate(
      {
        project: project._id,
        reviewer: req.user._id,
        projectVersion: project.currentVersion,
      },
      {
        project: project._id,
        projectVersion: project.currentVersion,
        reviewer: req.user._id,
        rubric: rubric._id,
        scores: normalizedScores,
        weightedTotal,
        overallFeedback: overallFeedback.trim(),
        strengths: strengths?.trim() || '',
        actionableImprovements: actionableImprovements?.trim() || '',
        decision,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).populate('reviewer', 'name email department avatarColor');

    const versionReviews = await Review.find({
      project: project._id,
      projectVersion: project.currentVersion,
    });

    const avgScore = Math.round(
      versionReviews.reduce((sum, r) => sum + r.weightedTotal, 0) / versionReviews.length
    );
    const hasRevisionRequest = versionReviews.some((r) => r.decision === 'Request Revisions');

    project.averageScore = avgScore;
    project.reviewCount = await Review.countDocuments({ project: project._id });
    project.status = hasRevisionRequest ? 'Revisions Requested' : 'Approved';
    project.timeline.push({
      action: decision === 'Approve' ? 'Approved' : 'Revisions Requested',
      actorName: req.user.name,
      actorRole: req.user.role,
      note: `v${project.currentVersion} scored ${weightedTotal}/100 (${decision}).`,
    });

    await project.save();

    res.status(201).json({
      review,
      projectStatus: project.status,
      averageScore: project.averageScore,
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
