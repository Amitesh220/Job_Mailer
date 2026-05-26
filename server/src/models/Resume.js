const mongoose = require('mongoose');

const resumeSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  originalName: {
    type: String,
    required: true,
  },
  fileName: {
    type: String,
    required: true,
  },
  filePath: {
    type: String,
    required: true,
  },
  fileSize: {
    type: Number,
    required: true,
  },
  mimeType: {
    type: String,
    enum: ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    required: true,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  // Extracted skills (optional AI feature)
  extractedSkills: [String],
  extractedText: {
    type: String,
    select: false, // exclude by default
  },
  uploadedAt: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

// Only one active resume per user
resumeSchema.index({ user: 1, isActive: 1 });

module.exports = mongoose.model('Resume', resumeSchema);
