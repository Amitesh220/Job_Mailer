const mongoose = require('mongoose');

const campaignSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  name: {
    type: String,
    required: [true, 'Campaign name is required'],
    trim: true,
    maxlength: [200, 'Campaign name cannot exceed 200 characters'],
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters'],
  },
  status: {
    type: String,
    enum: ['draft', 'queued', 'running', 'paused', 'completed', 'stopped', 'failed'],
    default: 'draft',
    index: true,
  },
  // Email template
  template: {
    subject: {
      type: String,
      required: [true, 'Email subject is required'],
    },
    body: {
      type: String,
      required: [true, 'Email body is required'],
    },
    variables: [String], // e.g., ['hrName', 'companyName']
  },
  // Resume attachment
  resume: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Resume',
  },
  // Stats (denormalized for performance)
  stats: {
    total: { type: Number, default: 0 },
    sent: { type: Number, default: 0 },
    failed: { type: Number, default: 0 },
    pending: { type: Number, default: 0 },
    retried: { type: Number, default: 0 },
    openRate: { type: Number, default: 0 },
  },
  // Queue config
  config: {
    delayBetweenEmails: { type: Number, default: 3000 }, // ms
    maxRetries: { type: Number, default: 3 },
    dailyLimit: { type: Number, default: 100 },
    sendRate: { type: Number, default: 30 }, // per hour
    scheduledAt: Date,
  },
  // BullMQ job IDs
  jobIds: [String],
  startedAt: Date,
  completedAt: Date,
  pausedAt: Date,
}, {
  timestamps: true,
  toJSON: { virtuals: true },
});

// Virtual: success rate
campaignSchema.virtual('successRate').get(function () {
  if (this.stats.total === 0) return 0;
  return Math.round((this.stats.sent / this.stats.total) * 100);
});

module.exports = mongoose.model('Campaign', campaignSchema);
