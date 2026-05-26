/**
 * campaignProcessor.js
 * 
 * Processes emails as fast as possible using concurrent batches.
 * No artificial delays — only natural SMTP latency.
 */

const User      = require('../models/User');
const Recruiter = require('../models/Recruiter');
const Campaign  = require('../models/Campaign');
const EmailLog  = require('../models/EmailLog');
const { sendEmail, buildEmailContent } = require('./emailService');
const { v4: uuidv4 } = require('uuid');

const BATCH_SIZE = 5;   // send 5 emails concurrently per batch
const MAX_RETRY  = 2;   // max retries per email

// Track active processors: campaignId (string) → { stop: boolean }
const activeProcessors = new Map();

/**
 * Start processing a campaign in the background (non-blocking).
 */
function startCampaignProcessor(campaignId, userId) {
  const key = campaignId.toString();
  if (activeProcessors.has(key)) {
    console.log(`[Processor] Campaign ${key} already running`);
    return;
  }
  const state = { stop: false };
  activeProcessors.set(key, state);
  setImmediate(() => runCampaign(key, userId, state));
}

/**
 * Signal a running processor to stop.
 */
function stopCampaignProcessor(campaignId) {
  const key = campaignId.toString();
  const state = activeProcessors.get(key);
  if (state) {
    state.stop = true;
    activeProcessors.delete(key);
    console.log(`[Processor] Stopped campaign ${key}`);
  }
}

function isProcessorActive(campaignId) {
  return activeProcessors.has(campaignId.toString());
}

// ─── core loop ───────────────────────────────────────────────────────────────

async function runCampaign(campaignId, userId, state) {
  console.log(`[Processor] 🚀 Started campaign ${campaignId}`);

  try {
    const user = await User.findById(userId).select('+encryptedAppPassword');
    if (!user || !user.senderEmail || !user.encryptedAppPassword) {
      await Campaign.findByIdAndUpdate(campaignId, { status: 'stopped' });
      console.error(`[Processor] ❌ Gmail not configured for campaign ${campaignId}`);
      activeProcessors.delete(campaignId);
      return;
    }

    while (!state.stop) {
      // Pull the next batch of pending recruiters
      const batch = await Recruiter.find({ campaign: campaignId, emailStatus: 'pending' })
        .limit(BATCH_SIZE)
        .lean();

      if (!batch.length) {
        // Check if campaign is still running (not paused/stopped)
        const campaign = await Campaign.findById(campaignId).lean();
        if (!campaign || ['paused', 'stopped'].includes(campaign.status)) break;

        // All done
        await Campaign.findByIdAndUpdate(campaignId, {
          status: 'completed',
          completedAt: new Date(),
        });
        console.log(`[Processor] 🎉 Campaign ${campaignId} completed!`);
        break;
      }

      // Check campaign status before processing batch
      const campaign = await Campaign.findById(campaignId).populate('resume').lean();
      if (!campaign || ['paused', 'stopped', 'completed'].includes(campaign.status)) {
        console.log(`[Processor] Campaign ${campaignId} is ${campaign?.status} — stopping`);
        break;
      }

      // Process the batch concurrently
      await Promise.all(batch.map((recruiter) =>
        sendOneEmail({ user, campaign, recruiter, campaignId })
      ));
    }
  } catch (err) {
    console.error(`[Processor] Fatal error in campaign ${campaignId}:`, err.message);
    await Campaign.findByIdAndUpdate(campaignId, { status: 'stopped' }).catch(() => {});
  } finally {
    activeProcessors.delete(campaignId);
    console.log(`[Processor] 🏁 Exited campaign ${campaignId}`);
  }
}

// ─── single email handler ─────────────────────────────────────────────────────

async function sendOneEmail({ user, campaign, recruiter, campaignId }) {
  const { subject, body } = buildEmailContent(campaign.template, recruiter);
  const trackingId = uuidv4();
  const startTime  = Date.now();

  const log = await EmailLog.create({
    user:          user._id,
    campaign:      campaignId,
    recruiter:     recruiter._id,
    to:            recruiter.hrEmail,
    subject,
    status:        'sending',
    trackingId,
    attemptNumber: (recruiter.retryCount || 0) + 1,
    metadata:      { hrName: recruiter.hrName, companyName: recruiter.companyName },
  });

  try {
    const result = await sendEmail({
      senderEmail:          user.senderEmail,
      encryptedAppPassword: user.encryptedAppPassword,
      senderName:           user.senderName || user.name,
      to:                   recruiter.hrEmail,
      subject, body,
      resumePath:           campaign.resume?.filePath || null,
      trackingId,
    });

    await Promise.all([
      log.updateOne({ status: 'sent', messageId: result.messageId, sentAt: new Date(), processingTime: Date.now() - startTime }),
      Recruiter.findByIdAndUpdate(recruiter._id, { emailStatus: 'sent', sentAt: new Date() }),
      Campaign.findByIdAndUpdate(campaignId, { $inc: { 'stats.sent': 1, 'stats.pending': -1 } }),
    ]);

    console.log(`[Processor] ✅ ${recruiter.hrEmail}`);

  } catch (err) {
    console.error(`[Processor] ❌ ${recruiter.hrEmail}: ${err.message}`);

    if ((recruiter.retryCount || 0) < MAX_RETRY) {
      await Promise.all([
        log.updateOne({ status: 'failed', error: err.message, failedAt: new Date() }),
        Recruiter.findByIdAndUpdate(recruiter._id, {
          emailStatus: 'retried',
          failureReason: err.message,
          $inc: { retryCount: 1 },
        }),
      ]);
    } else {
      await Promise.all([
        log.updateOne({ status: 'failed', error: err.message, failedAt: new Date() }),
        Recruiter.findByIdAndUpdate(recruiter._id, { emailStatus: 'failed', failureReason: err.message }),
        Campaign.findByIdAndUpdate(campaignId, { $inc: { 'stats.failed': 1, 'stats.pending': -1 } }),
      ]);
    }
  }
}

module.exports = { startCampaignProcessor, stopCampaignProcessor, isProcessorActive };
