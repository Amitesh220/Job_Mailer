const mongoose = require('mongoose');

const emailLogSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  campaign: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Campaign',
    required: true,
    index: true,
  },
  recruiter: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Recruiter',
    required: true,
  },
  to: {
    type: String,
    required: true,
    lowercase: true,
  },
  subject: String,
  status: {
    type: String,
    enum: ['queued', 'sending', 'sent', 'failed', 'retrying', 'bounced'],
    default: 'queued',
    index: true,
  },
  messageId: String, // Nodemailer messageId
  attemptNumber: {
    type: Number,
    default: 1,
  },
  error: String,
  sentAt: Date,
  failedAt: Date,
  // Tracking
  openedAt: Date,
  clickedAt: Date,
  trackingId: {
    type: String,
    unique: true,
    sparse: true,
  },
  // Queue
  jobId: String,
  processingTime: Number, // ms
  metadata: {
    hrName: String,
    companyName: String,
    ipAddress: String,
  },
}, {
  timestamps: true,
});

emailLogSchema.index({ campaign: 1, status: 1 });
emailLogSchema.index({ user: 1, createdAt: -1 });
emailLogSchema.index({ trackingId: 1 });

module.exports = mongoose.model('EmailLog', emailLogSchema);
