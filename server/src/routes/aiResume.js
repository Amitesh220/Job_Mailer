const express = require('express')
const multer = require('multer')
const fs = require('fs')

const router = express.Router()

const { protect } = require('../middleware/auth')
// Imported to match existing patterns (not used for in-memory PDF extraction)
const { handleResumeUpload } = require('../middleware/upload')

const Resume = require('../models/Resume')
const ResumeVersion = require('../models/ResumeVersion')
const { analyzeResumeWithJD } = require('../services/aiService')
const { generateATSResume } = require('../services/resumeGeneratorService')
const { extractTextFromPDF } = require('../utils/pdfExtractor')
const { generateResumePDF } = require('../utils/pdfGenerator')

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== 'application/pdf') return cb(new Error('Only PDF files are allowed.'), false)
    cb(null, true)
  },
}).single('resume')

const sendValidationError = (res, message) => res.status(400).json({ success: false, error: message })

// POST /api/ai-resume/analyze
router.post('/analyze', protect, async (req, res) => {
  const { jobDescription, resumeText } = req.body || {}

  if (!jobDescription || String(jobDescription).trim().length < 50) {
    return sendValidationError(res, 'Job description must be at least 50 characters.')
  }
  if (!resumeText || String(resumeText).trim().length < 100) {
    return sendValidationError(res, 'Resume text must be at least 100 characters.')
  }

  try {
    const analysis = await analyzeResumeWithJD(String(jobDescription), String(resumeText))
    return res.json({ success: true, data: analysis })
  } catch (e) {
    const msg = e?.message || 'AI service unavailable. Please try again.'
    if (msg.includes('AI service unavailable')) {
      return res.status(503).json({ success: false, error: 'AI service unavailable. Please try again.' })
    }
    return res.status(503).json({ success: false, error: 'AI service unavailable. Please try again.' })
  }
})

// POST /api/ai-resume/extract-text
router.post('/extract-text', protect, (req, res) => {
  upload(req, res, async (err) => {
    if (err) return res.status(400).json({ success: false, error: err.message || 'Upload failed' })
    if (!req.file?.buffer) return res.status(400).json({ success: false, error: 'No PDF file uploaded.' })

    try {
      const resumeText = await extractTextFromPDF(req.file.buffer)
      return res.json({ success: true, resumeText })
    } catch (e) {
      return res.status(400).json({ success: false, error: e?.message || 'Unable to extract text from PDF.' })
    }
  })
})

// POST /api/ai-resume/save-version
router.post('/save-version', protect, async (req, res) => {
  try {
    const {
      name,
      jobDescription,
      companyName,
      matchScore,
      matchedSkills,
      missingSkills,
      suggestions,
      summary,
      resumeId,
    } = req.body || {}

    if (!name || String(name).trim().length < 2) return sendValidationError(res, 'Version name is required.')
    if (!jobDescription || String(jobDescription).trim().length < 50) return sendValidationError(res, 'Job description is required.')
    const score = Number(matchScore)
    if (!Number.isFinite(score) || score < 0 || score > 100) return sendValidationError(res, 'matchScore must be a number between 0 and 100.')

    let linkedResumeId = resumeId || null
    if (linkedResumeId) {
      const owned = await Resume.findOne({ _id: linkedResumeId, user: req.user._id }).select('_id')
      if (!owned) return res.status(404).json({ success: false, error: 'Linked resume not found.' })
    }

    const saved = await ResumeVersion.create({
      userId: req.user._id,
      resumeId: linkedResumeId,
      name: String(name).trim(),
      jobDescription: String(jobDescription),
      companyName: companyName ? String(companyName).trim() : null,
      matchScore: Math.round(score),
      matchedSkills: Array.isArray(matchedSkills) ? matchedSkills.map(String) : [],
      missingSkills: Array.isArray(missingSkills) ? missingSkills.map(String) : [],
      suggestions: Array.isArray(suggestions) ? suggestions : [],
      summary: summary ? String(summary) : '',
    })

    return res.status(201).json({ success: true, data: saved })
  } catch (e) {
    return res.status(400).json({ success: false, error: e?.message || 'Unable to save version.' })
  }
})

// POST /api/ai-resume/generate-pdf
router.post('/generate-pdf', protect, async (req, res) => {
  const { originalResumeText, jobDescription, suggestions } = req.body || {}

  if (!originalResumeText || String(originalResumeText).trim().length < 100) {
    return sendValidationError(res, 'originalResumeText must be at least 100 characters.')
  }
  if (!jobDescription || String(jobDescription).trim().length < 50) {
    return sendValidationError(res, 'jobDescription must be at least 50 characters.')
  }
  if (!Array.isArray(suggestions)) {
    return sendValidationError(res, 'suggestions must be an array.')
  }

  try {
    const resumeData = await generateATSResume(String(originalResumeText), String(jobDescription), suggestions)
    const pdfBuffer = await generateResumePDF(resumeData)

    const fileName = `ATS_Resume_${Date.now()}.pdf`
    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`)
    return res.send(pdfBuffer)
  } catch (e) {
    const msg = e?.message || 'AI service unavailable. Please try again.'
    if (msg.includes('AI service unavailable')) {
      return res.status(503).json({ success: false, error: 'AI service unavailable. Please try again.' })
    }
    return res.status(503).json({ success: false, error: 'AI service unavailable. Please try again.' })
  }
})

// GET /api/ai-resume/versions
router.get('/versions', protect, async (req, res) => {
  try {
    const versions = await ResumeVersion.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean()

    return res.json({ success: true, data: versions })
  } catch (e) {
    return res.status(400).json({ success: false, error: e?.message || 'Unable to load versions.' })
  }
})

// DELETE /api/ai-resume/versions/:id
router.delete('/versions/:id', protect, async (req, res) => {
  try {
    const doc = await ResumeVersion.findById(req.params.id)
    if (!doc) return res.status(404).json({ success: false, error: 'Version not found.' })
    if (String(doc.userId) !== String(req.user._id)) {
      return res.status(403).json({ success: false, error: 'Not authorized to delete this version.' })
    }

    await doc.deleteOne()
    return res.json({ success: true, message: 'Version deleted' })
  } catch (e) {
    return res.status(400).json({ success: false, error: e?.message || 'Unable to delete version.' })
  }
})

// Avoid unused var lint in some setups
void handleResumeUpload
void fs

module.exports = router

