const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Campaign = require('../models/Campaign');
const Recruiter = require('../models/Recruiter');
const EmailLog = require('../models/EmailLog');
const Resume = require('../models/Resume');
const { extractVariables } = require('../utils/fileParser');
const {
  startCampaignProcessor,
  stopCampaignProcessor,
  isProcessorActive,
} = require('../services/campaignProcessor');

// POST /api/campaigns
router.post('/', protect, async (req, res, next) => {
  try {
    const { name, description, template, resumeId, config } = req.body;
    if (!name || !template?.subject || !template?.body) {
      return res.status(400).json({ error: 'Name, email subject, and body are required.' });
    }
    const variables = [
      ...extractVariables(template.subject),
      ...extractVariables(template.body),
    ];
    let resume = resumeId;
    if (!resume) {
      const active = await Resume.findOne({ user: req.user._id, isActive: true });
      resume = active?._id;
    }
    const campaign = await Campaign.create({
      user: req.user._id,
      name, description,
      template: { ...template, variables: [...new Set(variables)] },
      resume,
      config: {
        delayBetweenEmails: config?.delayBetweenEmails || 3000,
        maxRetries: config?.maxRetries || 3,
        dailyLimit: config?.dailyLimit || 100,
        sendRate: config?.sendRate || 30,
        scheduledAt: config?.scheduledAt,
      },
      status: 'draft',
    });
    res.status(201).json({ message: 'Campaign created!', campaign });
  } catch (err) { next(err); }
});

// GET /api/campaigns
router.get('/', protect, async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const query = { user: req.user._id };
    if (status) query.status = status;
    const [campaigns, total] = await Promise.all([
      Campaign.find(query).sort({ createdAt: -1 })
        .skip((page - 1) * limit).limit(parseInt(limit))
        .populate('resume', 'originalName fileName mimeType fileSize'),
      Campaign.countDocuments(query),
    ]);
    res.json({ campaigns, pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / limit) } });
  } catch (err) { next(err); }
});

// GET /api/campaigns/:id
router.get('/:id', protect, async (req, res, next) => {
  try {
    const campaign = await Campaign.findOne({ _id: req.params.id, user: req.user._id })
      .populate('resume', 'originalName fileName mimeType fileSize');
    if (!campaign) return res.status(404).json({ error: 'Campaign not found.' });
    res.json({ campaign });
  } catch (err) { next(err); }
});

// PUT /api/campaigns/:id
router.put('/:id', protect, async (req, res, next) => {
  try {
    const campaign = await Campaign.findOne({ _id: req.params.id, user: req.user._id });
    if (!campaign) return res.status(404).json({ error: 'Campaign not found.' });
    if (!['draft', 'paused'].includes(campaign.status)) {
      return res.status(400).json({ error: 'Cannot edit a running or completed campaign.' });
    }
    const { name, description, template, config } = req.body;
    if (name) campaign.name = name;
    if (description) campaign.description = description;
    if (template) {
      campaign.template = { ...template, variables: [...new Set([...extractVariables(template.subject), ...extractVariables(template.body)])] };
    }
    if (config) campaign.config = { ...campaign.config.toObject(), ...config };
    await campaign.save();
    res.json({ message: 'Campaign updated.', campaign });
  } catch (err) { next(err); }
});

// POST /api/campaigns/:id/start
router.post('/:id/start', protect, async (req, res, next) => {
  try {
    if (!req.user.isEmailConfigured) {
      return res.status(400).json({ error: 'Configure your Gmail settings in Settings before starting a campaign.' });
    }

    const campaign = await Campaign.findOne({ _id: req.params.id, user: req.user._id });
    if (!campaign) return res.status(404).json({ error: 'Campaign not found.' });
    if (['running', 'completed'].includes(campaign.status)) {
      return res.status(400).json({ error: `Campaign is already ${campaign.status}.` });
    }

    // Find pending recruiters linked to this campaign
    let recruiters = await Recruiter.find({ campaign: campaign._id, emailStatus: 'pending' }).lean();

    // Auto-assign any unassigned recruiters belonging to this user
    if (!recruiters.length) {
      const unassigned = await Recruiter.find({
        user: req.user._id,
        campaign: null,
        emailStatus: 'pending',
      }).lean();

      if (!unassigned.length) {
        return res.status(400).json({
          error: 'No pending recruiters found. Please upload a CSV/XLSX file on the Recruiters page first.',
        });
      }

      await Recruiter.updateMany(
        { _id: { $in: unassigned.map((r) => r._id) } },
        { campaign: campaign._id }
      );
      recruiters = unassigned;
    }

    // Update campaign to running
    await Campaign.findByIdAndUpdate(campaign._id, {
      status:           'running',
      startedAt:        new Date(),
      'stats.total':    recruiters.length,
      'stats.pending':  recruiters.length,
      'stats.sent':     0,
      'stats.failed':   0,
    });

    // Start in-process background processor (non-blocking)
    startCampaignProcessor(campaign._id, req.user._id);

    res.json({
      message: `Campaign started! Processing ${recruiters.length} emails in the background.`,
      queued: recruiters.length,
    });
  } catch (err) { next(err); }
});

// POST /api/campaigns/:id/pause
router.post('/:id/pause', protect, async (req, res, next) => {
  try {
    const campaign = await Campaign.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id, status: 'running' },
      { status: 'paused', pausedAt: new Date() },
      { new: true }
    );
    if (!campaign) return res.status(404).json({ error: 'Running campaign not found.' });

    // Signal the in-process processor to stop
    stopCampaignProcessor(campaign._id);

    res.json({ message: 'Campaign paused.', campaign });
  } catch (err) { next(err); }
});

// POST /api/campaigns/:id/resume
router.post('/:id/resume', protect, async (req, res, next) => {
  try {
    const campaign = await Campaign.findOne({ _id: req.params.id, user: req.user._id, status: 'paused' });
    if (!campaign) return res.status(404).json({ error: 'Paused campaign not found.' });

    const pendingCount = await Recruiter.countDocuments({ campaign: campaign._id, emailStatus: 'pending' });
    if (!pendingCount) {
      await Campaign.findByIdAndUpdate(campaign._id, { status: 'completed', completedAt: new Date() });
      return res.json({ message: 'No pending recruiters — campaign marked as completed.' });
    }

    await Campaign.findByIdAndUpdate(campaign._id, { status: 'running' });

    // Restart in-process processor
    startCampaignProcessor(campaign._id, req.user._id);

    res.json({ message: `Campaign resumed. ${pendingCount} emails remaining.` });
  } catch (err) { next(err); }
});

// POST /api/campaigns/:id/stop
router.post('/:id/stop', protect, async (req, res, next) => {
  try {
    const campaign = await Campaign.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { status: 'stopped' },
      { new: true }
    );
    if (!campaign) return res.status(404).json({ error: 'Campaign not found.' });

    // Signal the in-process processor to stop
    stopCampaignProcessor(campaign._id);

    res.json({ message: 'Campaign stopped.', campaign });
  } catch (err) { next(err); }
});

// DELETE /api/campaigns/:id
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const campaign = await Campaign.findOne({ _id: req.params.id, user: req.user._id });
    if (!campaign) return res.status(404).json({ error: 'Campaign not found.' });
    if (campaign.status === 'running') return res.status(400).json({ error: 'Stop the campaign before deleting.' });
    await Promise.all([
      campaign.deleteOne(),
      Recruiter.deleteMany({ campaign: campaign._id }),
      EmailLog.deleteMany({ campaign: campaign._id }),
    ]);
    res.json({ message: 'Campaign deleted.' });
  } catch (err) { next(err); }
});

module.exports = router;
