const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { handleResumeUpload } = require('../middleware/upload');
const Resume = require('../models/Resume');
const fs = require('fs');
const path = require('path');

// POST /api/resume/upload
router.post('/upload', protect, handleResumeUpload, async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No resume file uploaded.' });

    // Deactivate previous resumes
    await Resume.updateMany({ user: req.user._id }, { isActive: false });

    const resume = await Resume.create({
      user: req.user._id,
      originalName: req.file.originalname,
      fileName: req.file.filename,
      filePath: req.file.path,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      isActive: true,
    });

    res.status(201).json({
      message: 'Resume uploaded successfully!',
      resume: {
        _id: resume._id,
        originalName: resume.originalName,
        fileName: resume.fileName,
        fileSize: resume.fileSize,
        mimeType: resume.mimeType,
        isActive: resume.isActive,
        uploadedAt: resume.uploadedAt,
        url: `/uploads/resumes/${resume.fileName}`,
      },
    });
  } catch (err) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    next(err);
  }
});

// GET /api/resume — Get all resumes for user
router.get('/', protect, async (req, res, next) => {
  try {
    const resumes = await Resume.find({ user: req.user._id })
      .sort({ uploadedAt: -1 })
      .select('-extractedText');

    const resumesWithUrl = resumes.map((r) => ({
      ...r.toObject(),
      url: `/uploads/resumes/${r.fileName}`,
    }));

    res.json({ resumes: resumesWithUrl });
  } catch (err) {
    next(err);
  }
});

// GET /api/resume/active — Get current active resume
router.get('/active', protect, async (req, res, next) => {
  try {
    const resume = await Resume.findOne({ user: req.user._id, isActive: true });
    if (!resume) return res.status(404).json({ error: 'No active resume found.' });

    res.json({
      resume: {
        ...resume.toObject(),
        url: `/uploads/resumes/${resume.fileName}`,
      },
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/resume/:id/activate — Set as active resume
router.put('/:id/activate', protect, async (req, res, next) => {
  try {
    const resume = await Resume.findOne({ _id: req.params.id, user: req.user._id });
    if (!resume) return res.status(404).json({ error: 'Resume not found.' });

    await Resume.updateMany({ user: req.user._id }, { isActive: false });
    resume.isActive = true;
    await resume.save();

    res.json({ message: 'Resume set as active.', resume });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/resume/:id
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const resume = await Resume.findOne({ _id: req.params.id, user: req.user._id });
    if (!resume) return res.status(404).json({ error: 'Resume not found.' });

    // Delete file from disk
    if (fs.existsSync(resume.filePath)) {
      fs.unlinkSync(resume.filePath);
    }

    await resume.deleteOne();
    res.json({ message: 'Resume deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
