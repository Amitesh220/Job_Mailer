const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters'],
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false,
  },
  // Sender email config (for Nodemailer)
  senderEmail: {
    type: String,
    lowercase: true,
    trim: true,
  },
  // AES-256 encrypted Gmail App Password
  encryptedAppPassword: {
    type: String,
    select: false,
  },
  senderName: {
    type: String,
    trim: true,
  },
  avatar: String,
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user',
  },
  isEmailConfigured: {
    type: Boolean,
    default: false,
  },
  emailsRemaining: {
    type: Number,
    default: 1000,
  },
  plan: {
    type: String,
    enum: ['free', 'pro', 'enterprise'],
    default: 'free',
  },
  preferences: {
    darkMode: { type: Boolean, default: true },
    emailDelay: { type: Number, default: 3000 }, // ms between emails
    dailyLimit: { type: Number, default: 100 },
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Hash password before saving
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

// Compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Virtual: stats
userSchema.virtual('campaigns', {
  ref: 'Campaign',
  localField: '_id',
  foreignField: 'user',
  count: true,
});

module.exports = mongoose.model('User', userSchema);
