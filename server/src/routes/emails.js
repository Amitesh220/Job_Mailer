const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const EmailLog = require('../models/EmailLog');
const Recruiter = require('../models/Recruiter');

// GET /api/emails/logs — Email logs with pagination
router.get('/logs', protect, async (req, res, next) => {
  try {
    const { page = 1, limit = 20, status, campaignId } = req.query;
    const query = { user: req.user._id };
    if (status) query.status = status;
    if (campaignId) query.campaign = campaignId;

    const [logs, total] = await Promise.all([
      EmailLog.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit))
        .populate('recruiter', 'companyName hrName hrEmail')
        .populate('campaign', 'name status')
        .lean(),
      EmailLog.countDocuments(query),
    ]);

    res.json({
      logs,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/emails/track/:trackingId — Open tracking pixel
router.get('/track/:trackingId', async (req, res) => {
  try {
    await EmailLog.findOneAndUpdate(
      { trackingId: req.params.trackingId, openedAt: { $exists: false } },
      { openedAt: new Date() }
    );
    await Recruiter.findOneAndUpdate(
      { _id: (await EmailLog.findOne({ trackingId: req.params.trackingId }))?.recruiter },
      { openedAt: new Date() }
    );
  } catch (_) {}

  // Return 1x1 transparent GIF
  const pixel = Buffer.from(
    'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64'
  );
  res.set('Content-Type', 'image/gif');
  res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.send(pixel);
});

// GET /api/emails/campaign/:campaignId/stats
router.get('/campaign/:campaignId/stats', protect, async (req, res, next) => {
  try {
    const stats = await EmailLog.aggregate([
      { $match: { campaign: require('mongoose').Types.ObjectId.createFromHexString(req.params.campaignId), user: req.user._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    const result = { queued: 0, sending: 0, sent: 0, failed: 0, retrying: 0 };
    stats.forEach(({ _id, count }) => { result[_id] = count; });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// POST /api/emails/retry-failed — Retry failed emails for a campaign
router.post('/retry-failed', protect, async (req, res, next) => {
  try {
    const { campaignId } = req.body;
    if (!campaignId) return res.status(400).json({ error: 'campaignId is required.' });

    const failed = await Recruiter.find({
      campaign: campaignId,
      user: req.user._id,
      emailStatus: 'failed',
    }).lean();

    if (!failed.length) return res.json({ message: 'No failed emails to retry.' });

    // Reset to pending
    await Recruiter.updateMany(
      { _id: { $in: failed.map((r) => r._id) } },
      { emailStatus: 'pending', retryCount: 0, failureReason: null }
    );

    // Restart the in-process processor for this campaign to pick up the reset recruiters
    await Campaign.findByIdAndUpdate(campaignId, { status: 'running' });
    const { startCampaignProcessor } = require('../services/campaignProcessor');
    startCampaignProcessor(campaignId, req.user._id.toString());

    res.json({ message: `${failed.length} emails queued for retry.`, count: failed.length });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
