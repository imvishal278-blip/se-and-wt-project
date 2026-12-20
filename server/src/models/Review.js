import mongoose from 'mongoose';

const scoreEntrySchema = new mongoose.Schema(
  {
    criterionKey: { type: String, required: true },
    criterionLabel: { type: String, required: true },
    weight: { type: Number, required: true },
    maxScore: { type: Number, default: 5 },
    score: { type: Number, required: true, min: 1, max: 10 },
    comment: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const reviewSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    projectVersion: { type: Number, required: true, default: 1 },
    reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    rubric: { type: mongoose.Schema.Types.ObjectId, ref: 'Rubric', required: true },
    scores: {
      type: [scoreEntrySchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one rubric criterion score is required.',
      },
    },
    weightedTotal: { type: Number, required: true },
    overallFeedback: { type: String, required: true, trim: true },
    strengths: { type: String, default: '', trim: true },
    actionableImprovements: { type: String, default: '', trim: true },
    decision: {
      type: String,
      enum: ['Approve', 'Request Revisions'],
      required: true,
    },
  },
  { timestamps: true }
);

reviewSchema.index({ project: 1, reviewer: 1, projectVersion: 1 }, { unique: true });

export default mongoose.model('Review', reviewSchema);
