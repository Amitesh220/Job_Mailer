const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Campaign = require('../models/Campaign');
const Recruiter = require('../models/Recruiter');
const EmailLog = require('../models/EmailLog');

// GET /api/dashboard/stats
router.get('/stats', protect, async (req, res, next) => {
  try {
    const userId = req.user._id;

    const [
      totalRecruiters,
      statusCounts,
      campaignStats,
      recentLogs,
      dailyActivity,
    ] = await Promise.all([
      Recruiter.countDocuments({ user: userId }),

      Recruiter.aggregate([
        { $match: { user: userId } },
        { $group: { _id: '$emailStatus', count: { $sum: 1 } } },
      ]),

      Campaign.aggregate([
        { $match: { user: userId } },
        {
          $group: {
            _id: null,
            totalCampaigns: { $sum: 1 },
            totalSent: { $sum: '$stats.sent' },
            totalFailed: { $sum: '$stats.failed' },
            totalPending: { $sum: '$stats.pending' },
          },
        },
      ]),

      EmailLog.find({ user: userId })
        .sort({ createdAt: -1 })
        .limit(10)
        .populate('recruiter', 'companyName hrName hrEmail')
        .populate('campaign', 'name')
        .lean(),

      // Daily sent emails for last 7 days
      EmailLog.aggregate([
        {
          $match: {
            user: userId,
            status: 'sent',
            sentAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$sentAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    // Normalize status counts
    const statMap = { pending: 0, sent: 0, failed: 0, retried: 0, skipped: 0 };
    statusCounts.forEach(({ _id, count }) => { statMap[_id] = count; });

    const cStats = campaignStats[0] || { totalCampaigns: 0, totalSent: 0, totalFailed: 0, totalPending: 0 };
    const successRate = cStats.totalSent + cStats.totalFailed > 0
      ? Math.round((cStats.totalSent / (cStats.totalSent + cStats.totalFailed)) * 100)
      : 0;

    // Fill missing days in chart data
    const chartData = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const key = date.toISOString().split('T')[0];
      const found = dailyActivity.find((d) => d._id === key);
      chartData.push({ date: key, sent: found ? found.count : 0 });
    }

    res.json({
      overview: {
        totalRecruiters,
        emailsSent: statMap.sent,
        emailsPending: statMap.pending,
        emailsFailed: statMap.failed,
        totalCampaigns: cStats.totalCampaigns,
        successRate,
      },
      statusBreakdown: statMap,
      recentActivity: recentLogs,
      chartData,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/dashboard/campaigns — Campaign summary list
router.get('/campaigns', protect, async (req, res, next) => {
  try {
    const campaigns = await Campaign.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('name status stats startedAt completedAt createdAt');
    res.json({ campaigns });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
