require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const mongoose  = require('mongoose');
const connectDB = require('../config/db');
const { getChannel, QUEUE_NAME } = require('../config/rabbitmq');
const { v4: uuidv4 } = require('uuid');

const User      = require('../models/User');
const Recruiter = require('../models/Recruiter');
const Campaign  = require('../models/Campaign');
const EmailLog  = require('../models/EmailLog');
const { sendEmail, buildEmailContent } = require('../services/emailService');

const PREFETCH  = 3;   // max concurrent messages (mirrors old BullMQ concurrency)
const MAX_RETRY = 3;

// ── helpers ─────────────────────────────────────────────────────────────────

const randomDelay = (base = 3000) =>
  new Promise((r) => setTimeout(r, base + Math.floor(Math.random() * 2000)));

// ── core processor ───────────────────────────────────────────────────────────

async function processJob(payload) {
  const { recruiterId, campaignId, userId } = payload;
  const startTime = Date.now();
  let log = null;

  const [recruiter, campaign, user] = await Promise.all([
    Recruiter.findById(recruiterId),
    Campaign.findById(campaignId).populate('resume'),
    User.findById(userId).select('+encryptedAppPassword'),
  ]);

  if (!recruiter || !campaign || !user)
    throw new Error('Missing recruiter, campaign, or user');
  if (!user.senderEmail || !user.encryptedAppPassword)
    throw new Error('User email configuration is incomplete');

  // Check if campaign was paused / stopped
  if (['paused', 'stopped'].includes(campaign.status)) {
    console.log(`⏸  Campaign ${campaignId} is ${campaign.status} — skipping job`);
    return { skipped: true };
  }

  const { subject, body } = buildEmailContent(campaign.template, recruiter);
  const trackingId = uuidv4();

  log = await EmailLog.create({
    user: userId, campaign: campaignId, recruiter: recruiterId,
    to: recruiter.hrEmail, subject, status: 'sending',
    trackingId, attemptNumber: (payload.attempt || 0) + 1,
    metadata: { hrName: recruiter.hrName, companyName: recruiter.companyName },
  });

  const resumePath = campaign.resume?.filePath || null;

  const result = await sendEmail({
    senderEmail:          user.senderEmail,
    encryptedAppPassword: user.encryptedAppPassword,
    senderName:           user.senderName || user.name,
    to:                   recruiter.hrEmail,
    subject, body, resumePath, trackingId,
  });

  const processingTime = Date.now() - startTime;

  await Promise.all([
    log.updateOne({ status: 'sent', messageId: result.messageId, sentAt: new Date(), processingTime }),
    Recruiter.findByIdAndUpdate(recruiterId, { emailStatus: 'sent', sentAt: new Date() }),
    Campaign.findByIdAndUpdate(campaignId, { $inc: { 'stats.sent': 1, 'stats.pending': -1 } }),
  ]);

  console.log(`✅ Email sent → ${recruiter.hrEmail} (${recruiter.companyName})`);
  await randomDelay(campaign.config?.delayBetweenEmails || 3000);
  return { success: true, messageId: result.messageId };
}

// ── consumer ─────────────────────────────────────────────────────────────────

async function startWorker() {
  await connectDB();
  const ch = await getChannel();

  // Fair dispatch: don't buffer more than PREFETCH unacked messages per consumer
  await ch.prefetch(PREFETCH);

  ch.consume(QUEUE_NAME, async (msg) => {
    if (!msg) return; // consumer cancelled

    let payload;
    try {
      payload = JSON.parse(msg.content.toString());
    } catch {
      ch.nack(msg, false, false); // malformed JSON → DLQ
      return;
    }

    const attempt = payload.attempt || 0;

    try {
      const result = await processJob(payload);
      ch.ack(msg);

      // Check campaign completion after each successful send
      if (!result?.skipped) await checkCampaignCompletion(payload.campaignId);

    } catch (err) {
      console.error(`❌ Job failed (attempt ${attempt + 1}):`, err.message);

      if (attempt < MAX_RETRY - 1) {
        // Re-publish with incremented attempt counter (manual retry)
        const retryPayload = { ...payload, attempt: attempt + 1 };
        const delay = 5000 * Math.pow(2, attempt); // 5s, 10s, 20s

        setTimeout(() => {
          ch.sendToQueue(QUEUE_NAME, Buffer.from(JSON.stringify(retryPayload)), {
            persistent: true, contentType: 'application/json',
          });
        }, delay);

        ch.ack(msg); // ack original; retry re-queued manually
        console.log(`🔄 Retry ${attempt + 1}/${MAX_RETRY} scheduled in ${delay / 1000}s`);

        // Update recruiter status to 'retried'
        await Recruiter.findByIdAndUpdate(payload.recruiterId, {
          emailStatus: 'retried', failureReason: err.message, $inc: { retryCount: 1 },
        }).catch(() => {});
      } else {
        // Final failure → nack → DLQ
        ch.nack(msg, false, false);
        console.error(`💀 Job permanently failed after ${MAX_RETRY} attempts`);

        await Promise.all([
          Recruiter.findByIdAndUpdate(payload.recruiterId, {
            emailStatus: 'failed', failureReason: err.message,
          }),
          Campaign.findByIdAndUpdate(payload.campaignId, {
            $inc: { 'stats.failed': 1, 'stats.pending': -1 },
          }),
        ]).catch(() => {});
      }
    }
  });

  console.log(`🚀 Email Worker listening on "${QUEUE_NAME}" (prefetch=${PREFETCH})`);
}

async function checkCampaignCompletion(campaignId) {
  try {
    const campaign = await Campaign.findById(campaignId);
    if (!campaign || campaign.status !== 'running') return;
    const pending = await Recruiter.countDocuments({ campaign: campaignId, emailStatus: 'pending' });
    if (pending === 0) {
      await Campaign.findByIdAndUpdate(campaignId, { status: 'completed', completedAt: new Date() });
      console.log(`🎉 Campaign ${campaignId} completed!`);
    }
  } catch (e) {
    console.error('Campaign completion check error:', e.message);
  }
}

// ── graceful shutdown ─────────────────────────────────────────────────────────
const { closeConnection } = require('../config/rabbitmq');

process.on('SIGTERM', async () => { await closeConnection(); process.exit(0); });
process.on('SIGINT',  async () => { await closeConnection(); process.exit(0); });

startWorker().catch((err) => {
  console.error('Worker startup failed:', err.message);
  process.exit(1);
});

module.exports = { startWorker };
