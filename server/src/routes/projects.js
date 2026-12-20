import express from 'express';
import Project from '../models/Project.js';
import Rubric from '../models/Rubric.js';
import Review from '../models/Review.js';
import User from '../models/User.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();

function formatProject(project, reviews = []) {
  const obj = project.toObject ? project.toObject() : project;
  return {
    ...obj,
    id: obj._id.toString(),
    reviews,
  };
}

router.get('/showcase', async (req, res) => {
  try {
    const { sdg, category, q } = req.query;
    const filter = { status: 'Approved' };

    if (sdg && ['SDG 4', 'SDG 9'].includes(sdg)) {
      filter.sdgTags = sdg;
    }
    if (category && category !== 'All') {
      filter.category = category;
    }
    if (q && q.trim()) {
      const regex = new RegExp(q.trim(), 'i');
      filter.$or = [
        { title: regex },
        { tagline: regex },
        { abstract: regex },
        { techStack: regex },
        { projectUuid: regex },
      ];
    }

    const projects = await Project.find(filter)
      .populate('author', 'name username email department avatarColor')
      .populate('assignedReviewers', 'name username email department avatarColor')
      .populate('rubric')
      .sort({ featured: -1, averageScore: -1, updatedAt: -1 });

    const projectIds = projects.map((p) => p._id);
    const reviews = await Review.find({ project: { $in: projectIds } })
      .populate('reviewer', 'name department avatarColor')
      .sort({ createdAt: -1 });

    const reviewMap = new Map();
    for (const r of reviews) {
      const pid = r.project.toString();
      if (!reviewMap.has(pid)) reviewMap.set(pid, []);
      reviewMap.get(pid).push(r);
    }

    const stats = {
      approvedCount: projects.length,
      sdg4Count: projects.filter((p) => p.sdgTags.includes('SDG 4')).length,
      sdg9Count: projects.filter((p) => p.sdgTags.includes('SDG 9')).length,
    };

    res.json({
      projects: projects.map((p) => formatProject(p, reviewMap.get(p._id.toString()) || [])),
      stats,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/', requireAuth, async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === 'student') {
      filter = { author: req.user._id };
    } else if (req.user.role === 'reviewer') {
      filter = { assignedReviewers: req.user._id };
    }

    const projects = await Project.find(filter)
      .populate('author', 'name username email department avatarColor')
      .populate('assignedReviewers', 'name username email department avatarColor')
      .populate('rubric')
      .sort({ updatedAt: -1 });

    const projectIds = projects.map((p) => p._id);
    const reviews = await Review.find({ project: { $in: projectIds } })
      .populate('reviewer', 'name email department avatarColor')
      .sort({ createdAt: -1 });

    const reviewMap = new Map();
    for (const r of reviews) {
      const pid = r.project.toString();
      if (!reviewMap.has(pid)) reviewMap.set(pid, []);
      reviewMap.get(pid).push(r);
    }

    res.json({
      projects: projects.map((p) => formatProject(p, reviewMap.get(p._id.toString()) || [])),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/code/:uuid', async (req, res) => {
  try {
    const project = await Project.findOne({ projectUuid: req.params.uuid })
      .populate('author', 'name username email department avatarColor')
      .populate('assignedReviewers', 'name username email department avatarColor')
      .populate('rubric');

    if (!project) {
      return res.status(404).json({ error: 'Project UUID not found.' });
    }

    const reviews = await Review.find({ project: project._id })
      .populate('reviewer', 'name email department avatarColor')
      .sort({ projectVersion: -1, createdAt: -1 });

    res.json({ project: formatProject(project, reviews) });
  } catch (err) {
    res.status(404).json({ error: 'Project not found.' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('author', 'name username email department avatarColor')
      .populate('assignedReviewers', 'name username email department avatarColor')
      .populate('rubric');

    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    const reviews = await Review.find({ project: project._id })
      .populate('reviewer', 'name email department avatarColor')
      .sort({ projectVersion: -1, createdAt: -1 });

    res.json({ project: formatProject(project, reviews) });
  } catch (err) {
    res.status(404).json({ error: 'Project not found.' });
  }
});

router.post('/', requireAuth, requireRole('student', 'admin'), async (req, res) => {
  try {
    const {
      title,
      tagline,
      abstract,
      problemStatement,
      sdgTags,
      sdgImpactNote,
      category,
      techStack,
      teamMembers,
      repoUrl,
      demoUrl,
      rubricId,
      saveAsDraft,
    } = req.body || {};

    if (!title?.trim() || !tagline?.trim() || !abstract?.trim() || !repoUrl?.trim()) {
      return res.status(400).json({
        error: 'Title, tagline, abstract, and repository URL are required.',
      });
    }

    const normalizedTags = Array.isArray(sdgTags)
      ? sdgTags.filter((t) => ['SDG 4', 'SDG 9'].includes(t))
      : [];
    if (normalizedTags.length === 0) {
      return res.status(400).json({ error: 'Select at least one SDG tag (SDG 4 or SDG 9).' });
    }

    let rubric = rubricId ? await Rubric.findById(rubricId) : null;
    if (!rubric) {
      rubric = (await Rubric.findOne({ isDefault: true })) || (await Rubric.findOne());
    }

    const initialStatus = saveAsDraft ? 'Draft' : 'Submitted';

    const project = await Project.create({
      title: title.trim(),
      tagline: tagline.trim(),
      abstract: abstract.trim(),
      problemStatement: problemStatement?.trim() || '',
      sdgTags: normalizedTags,
      sdgImpactNote: sdgImpactNote?.trim() || '',
      category: category || 'EdTech & Inclusive Learning',
      techStack: Array.isArray(techStack)
        ? techStack.map((s) => s.trim()).filter(Boolean)
        : String(techStack || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
      teamMembers: Array.isArray(teamMembers)
        ? teamMembers.map((s) => s.trim()).filter(Boolean)
        : String(teamMembers || req.user.name)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
      repoUrl: repoUrl.trim(),
      demoUrl: demoUrl?.trim() || '',
      author: req.user._id,
      rubric: rubric?._id,
      status: initialStatus,
      currentVersion: 1,
      revisions: [
        {
          version: 1,
          summary: 'Initial Capstone Submission',
          changesMade: 'First submission via KLE Student Project Portal.',
          repoUrl: repoUrl.trim(),
          demoUrl: demoUrl?.trim() || '',
          submittedBy: req.user._id,
        },
      ],
      timeline: [
        {
          action: initialStatus,
          actorName: req.user.name,
          actorRole: req.user.role,
          note: saveAsDraft
            ? 'Saved project as draft.'
            : 'Submitted project v1 for admin reviewer assignment.',
        },
      ],
    });

    const populated = await Project.findById(project._id)
      .populate('author', 'name username email department avatarColor')
      .populate('rubric');

    res.status(201).json({ project: formatProject(populated, []) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/:id', requireAuth, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found.' });
    if (project.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only the project author or admin can edit this project.' });
    }

    const { title, tagline, abstract, category, techStack, teamMembers, repoUrl, demoUrl, sdgTags, sdgImpactNote, editNote } =
      req.body || {};

    if (title?.trim()) project.title = title.trim();
    if (tagline?.trim()) project.tagline = tagline.trim();
    if (abstract?.trim()) project.abstract = abstract.trim();
    if (category) project.category = category;
    if (repoUrl?.trim()) project.repoUrl = repoUrl.trim();
    if (demoUrl !== undefined) project.demoUrl = demoUrl.trim();
    if (sdgImpactNote !== undefined) project.sdgImpactNote = sdgImpactNote.trim();
    if (Array.isArray(sdgTags) && sdgTags.length > 0) {
      project.sdgTags = sdgTags.filter((t) => ['SDG 4', 'SDG 9'].includes(t));
    }
    if (techStack !== undefined) {
      project.techStack = Array.isArray(techStack)
        ? techStack.map((s) => s.trim()).filter(Boolean)
        : String(techStack)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
    }
    if (teamMembers !== undefined) {
      project.teamMembers = Array.isArray(teamMembers)
        ? teamMembers.map((s) => s.trim()).filter(Boolean)
        : String(teamMembers)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
    }

    const nextVersion = (project.currentVersion || 1) + 1;
    project.currentVersion = nextVersion;
    project.revisions.push({
      version: nextVersion,
      summary: editNote?.trim() || 'Project Details Updated',
      changesMade: `Edited metadata/links on ${new Date().toLocaleDateString()}.`,
      repoUrl: project.repoUrl,
      demoUrl: project.demoUrl,
      submittedBy: req.user._id,
    });

    if (project.status === 'Revisions Requested') {
      project.status = project.assignedReviewers.length > 0 ? 'Under Review' : 'Submitted';
    }

    project.timeline.push({
      action: `Edited (v${nextVersion})`,
      actorName: req.user.name,
      actorRole: req.user.role,
      note: editNote?.trim() || 'Updated project details.',
    });

    await project.save();
    const populated = await Project.findById(project._id)
      .populate('author', 'name username email department avatarColor')
      .populate('assignedReviewers', 'name username email department avatarColor')
      .populate('rubric');

    res.json({ project: formatProject(populated) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.patch('/:id/submit', requireAuth, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found.' });
    if (project.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only the project author can submit this draft.' });
    }
    project.status = 'Submitted';
    project.timeline.push({
      action: 'Submitted',
      actorName: req.user.name,
      actorRole: req.user.role,
      note: 'Draft finalized and submitted for review.',
    });
    await project.save();
    res.json({ project: formatProject(project) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.patch('/:id/assign', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const { reviewerIds, rubricId } = req.body || {};
    if (!Array.isArray(reviewerIds) || reviewerIds.length === 0) {
      return res.status(400).json({ error: 'Select at least one reviewer to assign.' });
    }

    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found.' });

    const reviewers = await User.find({
      _id: { $in: reviewerIds },
      role: 'reviewer',
    });
    if (reviewers.length === 0) {
      return res.status(400).json({ error: 'No valid reviewers selected.' });
    }

    const filtered = reviewers.filter((r) => r._id.toString() !== project.author.toString());
    if (filtered.length === 0) {
      return res.status(400).json({ error: 'Authors cannot be assigned to review their own project.' });
    }

    project.assignedReviewers = filtered.map((r) => r._id);
    if (rubricId) {
      project.rubric = rubricId;
    }
    if (['Draft', 'Submitted', 'Revisions Requested'].includes(project.status)) {
      project.status = 'Under Review';
    }
    project.timeline.push({
      action: 'Reviewer Assigned',
      actorName: req.user.name,
      actorRole: req.user.role,
      note: `Assigned ${filtered.map((r) => r.name).join(', ')} for rubric evaluation.`,
    });

    await project.save();
    const populated = await Project.findById(project._id)
      .populate('author', 'name username email department avatarColor')
      .populate('assignedReviewers', 'name username email department avatarColor')
      .populate('rubric');

    res.json({ project: formatProject(populated) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/:id/revisions', requireAuth, async (req, res) => {
  try {
    const { summary, changesMade, repoUrl, demoUrl } = req.body || {};
    if (!summary?.trim() || !changesMade?.trim()) {
      return res.status(400).json({ error: 'Revision summary and changes description are required.' });
    }

    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found.' });
    if (project.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only the project author can submit revisions.' });
    }

    const nextVersion = (project.currentVersion || 1) + 1;
    const nextRepo = repoUrl?.trim() || project.repoUrl;
    const nextDemo = demoUrl !== undefined ? demoUrl.trim() : project.demoUrl;

    project.currentVersion = nextVersion;
    project.repoUrl = nextRepo;
    project.demoUrl = nextDemo;
    project.revisions.push({
      version: nextVersion,
      summary: summary.trim(),
      changesMade: changesMade.trim(),
      repoUrl: nextRepo,
      demoUrl: nextDemo,
      submittedBy: req.user._id,
    });

    project.status = project.assignedReviewers.length > 0 ? 'Under Review' : 'Submitted';
    project.timeline.push({
      action: `Revision v${nextVersion} Submitted`,
      actorName: req.user.name,
      actorRole: req.user.role,
      note: summary.trim(),
    });

    await project.save();
    const populated = await Project.findById(project._id)
      .populate('author', 'name username email department avatarColor')
      .populate('assignedReviewers', 'name username email department avatarColor')
      .populate('rubric');

    res.status(201).json({ project: formatProject(populated) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
