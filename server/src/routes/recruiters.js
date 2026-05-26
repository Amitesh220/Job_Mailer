const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { handleRecruiterUpload } = require('../middleware/upload');
const { parseRecruiterFile, cleanupFile } = require('../utils/fileParser');
const Recruiter = require('../models/Recruiter');
const Campaign = require('../models/Campaign');

// POST /api/recruiters/upload — Parse & preview file (no save yet)
router.post('/upload/preview', protect, handleRecruiterUpload, async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });

    const { valid, invalid, total } = parseRecruiterFile(req.file.path);
    cleanupFile(req.file.path);

    res.json({
      message: `Parsed ${total} rows. ${valid.length} valid, ${invalid.length} invalid.`,
      preview: valid,          // all valid rows (no cap)
      invalid: invalid.slice(0, 20),
      stats: { total, valid: valid.length, invalid: invalid.length },
      data: valid,
    });
  } catch (err) {
    if (req.file) cleanupFile(req.file.path);
    next(err);
  }
});

// POST /api/recruiters — Save parsed recruiters to DB
router.post('/', protect, async (req, res, next) => {
  try {
    const { recruiters, campaignId } = req.body;
    if (!recruiters || !Array.isArray(recruiters) || recruiters.length === 0) {
      return res.status(400).json({ error: 'No recruiter data provided.' });
    }

    // Remove duplicate emails for this user
    const emails = recruiters.map((r) => r.hrEmail.toLowerCase());
    await Recruiter.deleteMany({ user: req.user._id, hrEmail: { $in: emails }, emailStatus: 'pending' });

    const docs = recruiters.map((r) => ({
      user: req.user._id,
      campaign: campaignId || undefined,
      companyName: r.companyName,
      hrName: r.hrName,
      hrEmail: r.hrEmail.toLowerCase(),
      jobTitle: r.jobTitle || '',
      location: r.location || '',
      website: r.website || '',
      rowIndex: r.rowIndex,
      isValid: true,
      emailStatus: 'pending',
    }));

    const inserted = await Recruiter.insertMany(docs, { ordered: false });

    // Update campaign total if provided
    if (campaignId) {
      await Campaign.findByIdAndUpdate(campaignId, { 'stats.total': inserted.length, 'stats.pending': inserted.length });
    }

    res.status(201).json({
      message: `${inserted.length} recruiters saved successfully.`,
      count: inserted.length,
    });
  } catch (err) {
    // Partial inserts on duplicate key — still return success count
    if (err.code === 11000) {
      return res.status(207).json({ message: 'Some duplicates were skipped.', partial: true });
    }
    next(err);
  }
});

// GET /api/recruiters — List recruiters with pagination & filters
router.get('/', protect, async (req, res, next) => {
  try {
    const { page = 1, limit = 50, status, campaignId, search } = req.query;
    const query = { user: req.user._id };

    if (status) query.emailStatus = status;
    if (campaignId) query.campaign = campaignId;
    if (search) {
      query.$or = [
        { companyName: { $regex: search, $options: 'i' } },
        { hrName: { $regex: search, $options: 'i' } },
        { hrEmail: { $regex: search, $options: 'i' } },
      ];
    }

    const [recruiters, total] = await Promise.all([
      Recruiter.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit))
        .lean(),
      Recruiter.countDocuments(query),
    ]);

    res.json({
      recruiters,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/recruiters/stats — Counts by status
router.get('/stats', protect, async (req, res, next) => {
  try {
    const { campaignId } = req.query;
    const match = { user: req.user._id };
    if (campaignId) match.campaign = require('mongoose').Types.ObjectId(campaignId);

    const stats = await Recruiter.aggregate([
      { $match: match },
      { $group: { _id: '$emailStatus', count: { $sum: 1 } } },
    ]);

    const result = { total: 0, pending: 0, sent: 0, failed: 0, retried: 0, skipped: 0 };
    stats.forEach(({ _id, count }) => {
      result[_id] = count;
      result.total += count;
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/recruiters/:id
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const recruiter = await Recruiter.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!recruiter) return res.status(404).json({ error: 'Recruiter not found.' });
    res.json({ message: 'Recruiter deleted.' });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/recruiters — Bulk delete
router.delete('/', protect, async (req, res, next) => {
  try {
    const { ids, campaignId, status } = req.body;
    const query = { user: req.user._id };
    if (ids?.length) query._id = { $in: ids };
    if (campaignId) query.campaign = campaignId;
    if (status) query.emailStatus = status;

    const result = await Recruiter.deleteMany(query);
    res.json({ message: `${result.deletedCount} recruiters deleted.` });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
