import crypto from 'node:crypto';
import mongoose from 'mongoose';

const revisionSchema = new mongoose.Schema(
  {
    version: { type: Number, required: true },
    summary: { type: String, required: true, trim: true },
    changesMade: { type: String, required: true, trim: true },
    repoUrl: { type: String, trim: true },
    demoUrl: { type: String, trim: true },
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    submittedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const activityEventSchema = new mongoose.Schema(
  {
    action: { type: String, required: true },
    actorName: { type: String, required: true },
    actorRole: { type: String, required: true },
    note: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    projectUuid: {
      type: String,
      unique: true,
      default: () => crypto.randomUUID(),
    },
    title: { type: String, required: true, trim: true },
    tagline: { type: String, required: true, trim: true },
    abstract: { type: String, required: true, trim: true },
    problemStatement: { type: String, default: '', trim: true },
    sdgTags: {
      type: [String],
      enum: ['SDG 4', 'SDG 9'],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Select at least one SDG alignment tag (SDG 4 or SDG 9).',
      },
    },
    sdgImpactNote: { type: String, default: '', trim: true },
    category: {
      type: String,
      enum: [
        'EdTech & Inclusive Learning',
        'Accessible Infrastructure',
        'AI & Adaptive Tutoring',
        'Open Research & Labs',
        'Sustainable Campus Tech',
      ],
      default: 'EdTech & Inclusive Learning',
    },
    techStack: [{ type: String, trim: true }],
    teamMembers: [{ type: String, trim: true }],
    repoUrl: { type: String, required: true, trim: true },
    demoUrl: { type: String, default: '', trim: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    rubric: { type: mongoose.Schema.Types.ObjectId, ref: 'Rubric' },
    assignedReviewers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    status: {
      type: String,
      enum: ['Draft', 'Submitted', 'Under Review', 'Revisions Requested', 'Approved'],
      default: 'Submitted',
    },
    currentVersion: { type: Number, default: 1 },
    revisions: [revisionSchema],
    averageScore: { type: Number, default: null },
    reviewCount: { type: Number, default: 0 },
    featured: { type: Boolean, default: false },
    timeline: [activityEventSchema],
  },
  { timestamps: true }
);

export default mongoose.model('Project', projectSchema);
