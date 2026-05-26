const mongoose = require('mongoose')

const suggestionSchema = new mongoose.Schema(
  {
    original: { type: String, required: true },
    rewritten: { type: String, required: true },
    reason: { type: String, required: true },
  },
  { _id: false }
)

const resumeVersionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  resumeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Resume',
    default: null,
    index: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 120,
  },
  jobDescription: {
    type: String,
    required: true,
  },
  companyName: {
    type: String,
    default: null,
    trim: true,
    maxlength: 120,
  },
  matchScore: {
    type: Number,
    min: 0,
    max: 100,
    required: true,
  },
  matchedSkills: {
    type: [String],
    default: [],
  },
  missingSkills: {
    type: [String],
    default: [],
  },
  suggestions: {
    type: [suggestionSchema],
    default: [],
  },
  summary: {
    type: String,
    default: '',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
})

resumeVersionSchema.index({ userId: 1, createdAt: -1 })

module.exports = mongoose.model('ResumeVersion', resumeVersionSchema)

