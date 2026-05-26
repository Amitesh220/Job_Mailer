const mongoose = require('mongoose');

const recruiterSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  campaign: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Campaign',
    index: true,
  },
  companyName: {
    type: String,
    required: [true, 'Company name is required'],
    trim: true,
  },
  hrName: {
    type: String,
    required: [true, 'HR name is required'],
    trim: true,
  },
  hrEmail: {
    type: String,
    required: [true, 'HR email is required'],
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
  },
  jobTitle: {
    type: String,
    trim: true,
    default: '',
  },
  location: {
    type: String,
    trim: true,
    default: '',
  },
  website: {
    type: String,
    trim: true,
    default: '',
  },
  emailStatus: {
    type: String,
    enum: ['pending', 'sent', 'failed', 'retried', 'skipped'],
    default: 'pending',
    index: true,
  },
  sentAt: Date,
  failureReason: String,
  retryCount: {
    type: Number,
    default: 0,
  },
  openedAt: Date,
  repliedAt: Date,
  // Row number from original file
  rowIndex: Number,
  isValid: {
    type: Boolean,
    default: true,
  },
  tags: [String],
}, {
  timestamps: true,
});

// Compound index for efficient querying
recruiterSchema.index({ user: 1, emailStatus: 1 });
recruiterSchema.index({ campaign: 1, emailStatus: 1 });
recruiterSchema.index({ hrEmail: 1, user: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model('Recruiter', recruiterSchema);
