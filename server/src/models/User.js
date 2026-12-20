import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ['student', 'reviewer', 'admin'],
      default: 'student',
    },
    department: { type: String, default: 'Computer Science & Engineering', trim: true },
    expertise: [{ type: String, trim: true }],
    avatarColor: { type: String, default: '#2563eb' },
  },
  { timestamps: true }
);

userSchema.methods.verifyPassword = function verifyPassword(plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

userSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: this._id.toString(),
    name: this.name,
    username: this.username,
    email: this.email,
    role: this.role,
    department: this.department,
    expertise: this.expertise,
    avatarColor: this.avatarColor,
    createdAt: this.createdAt,
  };
};

export default mongoose.model('User', userSchema);
