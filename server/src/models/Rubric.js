import mongoose from 'mongoose';

const criterionSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    weight: { type: Number, required: true, min: 1, max: 100 },
    maxScore: { type: Number, default: 5, min: 1, max: 10 },
  },
  { _id: false }
);

const rubricSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    isDefault: { type: Boolean, default: false },
    criteria: {
      type: [criterionSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'A rubric must define at least one evaluation criterion.',
      },
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export default mongoose.model('Rubric', rubricSchema);
