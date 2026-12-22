import express from 'express';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Project from '../models/Project.js';
import Rubric from '../models/Rubric.js';
import Review from '../models/Review.js';
import { getDatabaseMode } from '../config/db.js';

const router = express.Router();

const API_ROUTE_CATALOG = [
  {
    method: 'POST',
    path: '/api/auth/register',
    guard: 'Public',
    collections: ['users'],
    summary: 'Hashes password with bcryptjs (salt 10) and inserts a new User document, returning a signed JWT.',
  },
  {
    method: 'POST',
    path: '/api/auth/login',
    guard: 'Public',
    collections: ['users'],
    summary: 'Verifies username/email + bcrypt hash and issues a 7-day JWT with userId and role.',
  },
  {
    method: 'POST',
    path: '/api/projects',
    guard: 'JWT (student, admin)',
    collections: ['projects', 'rubrics'],
    summary: 'Validates SDG tags & metadata via Mongoose, auto-generates projectUuid, embeds v1 in revisions[] and timeline[].',
  },
  {
    method: 'PUT',
    path: '/api/projects/:id',
    guard: 'JWT (author or admin)',
    collections: ['projects'],
    summary: 'Updates project metadata, increments currentVersion, and appends a new snapshot to revisions[] and timeline[].',
  },
  {
    method: 'POST',
    path: '/api/projects/:id/revisions',
    guard: 'JWT (author or admin)',
    collections: ['projects'],
    summary: 'Appends a versioned revision snapshot responding to reviewer feedback and returns status to Under Review.',
  },
  {
    method: 'PATCH',
    path: '/api/projects/:id/assign',
    guard: 'JWT (admin only)',
    collections: ['projects', 'users'],
    summary: 'Links reviewer ObjectIds to assignedReviewers[] and updates project status to Under Review.',
  },
  {
    method: 'POST',
    path: '/api/reviews',
    guard: 'JWT (assigned reviewer or admin)',
    collections: ['reviews', 'projects'],
    summary: 'Saves weighted criterion scores in Review collection and recalculates averageScore & status on Project.',
  },
  {
    method: 'GET',
    path: '/api/projects/showcase',
    guard: 'Public (everyone)',
    collections: ['projects', 'reviews', 'users', 'rubrics'],
    summary: 'Queries Approved projects with SDG/category/text filters and joins author, rubric, and review summaries.',
  },
];

router.get('/storage', async (_req, res) => {
  try {
    const [
      userCount,
      projectCount,
      rubricCount,
      reviewCount,
      usersByRoleRaw,
      projectsByStatusRaw,
      recentProjects,
      defaultRubric,
    ] = await Promise.all([
      User.countDocuments(),
      Project.countDocuments(),
      Rubric.countDocuments(),
      Review.countDocuments(),
      User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
      Project.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Project.find()
        .select(
          'projectUuid title tagline category sdgTags status currentVersion averageScore reviewCount featured techStack teamMembers author rubric revisions timeline createdAt updatedAt'
        )
        .populate('author', 'name username role department')
        .populate('rubric', 'title')
        .sort({ updatedAt: -1 })
        .limit(8),
      Rubric.findOne({ isDefault: true }).select('title description criteria isDefault'),
    ]);

    const roleBreakdown = { student: 0, reviewer: 0, admin: 0 };
    for (const item of usersByRoleRaw) {
      if (item._id in roleBreakdown) roleBreakdown[item._id] = item.count;
    }

    const statusBreakdown = {
      Draft: 0,
      Submitted: 0,
      'Under Review': 0,
      'Revisions Requested': 0,
      Approved: 0,
    };
    for (const item of projectsByStatusRaw) {
      if (item._id in statusBreakdown) statusBreakdown[item._id] = item.count;
    }

    const hasExternalUri = Boolean((process.env.MONGODB_URI || process.env.MONGO_URL)?.trim());

    const collections = [
      {
        name: 'users',
        model: 'User',
        count: userCount,
        primaryKey: '_id (ObjectId), unique username & email',
        schemaFields: [
          'name',
          'username (unique, lowercase)',
          'email (unique, lowercase)',
          'passwordHash (bcrypt)',
          'role (student | reviewer | admin)',
          'department',
          'expertise[]',
        ],
        howStored:
          'Passwords are never stored in plain text; bcryptjs hashes them before inserting into the users collection.',
      },
      {
        name: 'projects',
        model: 'Project',
        count: projectCount,
        primaryKey: '_id (ObjectId) + projectUuid (UUID v4)',
        schemaFields: [
          'projectUuid (unique QR key)',
          'title, tagline, abstract',
          'sdgTags[] (SDG 4 / SDG 9)',
          'category, techStack[], teamMembers[]',
          'author (ref -> User), rubric (ref -> Rubric)',
          'assignedReviewers[] (ref -> User)',
          'status, currentVersion, averageScore',
          'revisions[] (embedded subdocuments)',
          'timeline[] (embedded audit events)',
        ],
        howStored:
          'Core project metadata plus embedded revision snapshots and workflow audit events live in one document for atomic version tracking.',
      },
      {
        name: 'rubrics',
        model: 'Rubric',
        count: rubricCount,
        primaryKey: '_id (ObjectId)',
        schemaFields: [
          'title, description, isDefault',
          'criteria[] ({ key, label, description, weight, maxScore })',
          'createdBy (ref -> User)',
        ],
        howStored:
          'Stores weighted evaluation criteria (weights sum to 100%) referenced by projects and reviews.',
      },
      {
        name: 'reviews',
        model: 'Review',
        count: reviewCount,
        primaryKey: '_id (ObjectId)',
        schemaFields: [
          'project (ref -> Project), projectVersion',
          'reviewer (ref -> User), rubric (ref -> Rubric)',
          'scores[] ({ criterionKey, weight, maxScore, score, comment })',
          'weightedTotal (0-100), decision (Approve | Request Revisions)',
          'overallFeedback, strengths, actionableImprovements',
        ],
        howStored:
          'Each peer review stores per-criterion scores and computes weightedTotal; saving a review updates averageScore and status on the parent Project.',
      },
    ];

    const liveDocuments = recentProjects.map((p) => ({
      _id: p._id.toString(),
      projectUuid: p.projectUuid,
      title: p.title,
      tagline: p.tagline,
      category: p.category,
      sdgTags: p.sdgTags,
      status: p.status,
      currentVersion: p.currentVersion,
      averageScore: p.averageScore,
      reviewCount: p.reviewCount,
      techStack: p.techStack,
      teamMembers: p.teamMembers,
      author: p.author
        ? {
            name: p.author.name,
            username: p.author.username,
            role: p.author.role,
            department: p.author.department,
          }
        : null,
      rubricTitle: p.rubric?.title || defaultRubric?.title || null,
      revisions: (p.revisions || []).map((r) => ({
        version: r.version,
        summary: r.summary,
        changesMade: r.changesMade,
        submittedAt: r.submittedAt,
      })),
      timeline: (p.timeline || []).map((t) => ({
        action: t.action,
        actorName: t.actorName,
        actorRole: t.actorRole,
        note: t.note,
        timestamp: t.timestamp,
      })),
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    }));

    res.json({
      database: {
        engine: 'MongoDB',
        odm: 'Mongoose',
        mode: getDatabaseMode(),
        connected: mongoose.connection.readyState === 1,
        databaseName: mongoose.connection.name || 'sdg_project_portal',
        hostType: hasExternalUri
          ? 'External / Cloud MongoDB (Persistent Storage)'
          : 'Embedded MongoDB Memory Server (Local Dev)',
      },
      totals: {
        users: userCount,
        projects: projectCount,
        rubrics: rubricCount,
        reviews: reviewCount,
        totalDocuments: userCount + projectCount + rubricCount + reviewCount,
      },
      roleBreakdown,
      statusBreakdown,
      collections,
      apiRoutes: API_ROUTE_CATALOG,
      defaultRubric,
      liveDocuments,
      inspectedAt: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
