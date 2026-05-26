const nodemailer = require('nodemailer');
const path = require('path');
const fs = require('fs');
const { decrypt } = require('./cryptoService');
const { replaceTemplateVariables } = require('../utils/fileParser');

/**
 * Create a Nodemailer transporter for a user's Gmail
 */
const createTransporter = (senderEmail, encryptedAppPassword) => {
  const appPassword = decrypt(encryptedAppPassword);
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: senderEmail,
      pass: appPassword,
    },
    pool: true,
    maxConnections: 5,
    maxMessages: 100,
    rateLimit: 10, // max 10 messages/second
  });
};

/**
 * Send a single email with optional resume attachment
 */
const sendEmail = async ({ senderEmail, encryptedAppPassword, senderName, to, subject, body, resumePath, trackingId }) => {
  const transporter = createTransporter(senderEmail, encryptedAppPassword);

  const htmlBody = `
    <div style="font-family: Arial, sans-serif; font-size: 15px; line-height: 1.6; color: #333;">
      ${body.replace(/\n/g, '<br/>')}
      ${trackingId ? `<img src="${process.env.CLIENT_URL}/api/emails/track/${trackingId}" width="1" height="1" style="display:none;" alt="" />` : ''}
    </div>
  `;

  const mailOptions = {
    from: `"${senderName || 'Job Seeker'}" <${senderEmail}>`,
    to,
    subject,
    html: htmlBody,
    text: body, // plaintext fallback
  };

  // Attach resume if provided
  if (resumePath && fs.existsSync(resumePath)) {
    mailOptions.attachments = [
      {
        filename: path.basename(resumePath),
        path: resumePath,
      },
    ];
  }

  const info = await transporter.sendMail(mailOptions);
  return { messageId: info.messageId, accepted: info.accepted, rejected: info.rejected };
};

/**
 * Build personalized email from template + recruiter data
 */
const buildEmailContent = (template, recruiter) => {
  const data = {
    hrName: recruiter.hrName,
    companyName: recruiter.companyName,
    jobTitle: recruiter.jobTitle || 'Software Engineer',
    location: recruiter.location || '',
    website: recruiter.website || '',
  };
  return {
    subject: replaceTemplateVariables(template.subject, data),
    body: replaceTemplateVariables(template.body, data),
  };
};

/**
 * Verify Gmail credentials before saving
 */
const verifyTransporter = async (senderEmail, encryptedAppPassword) => {
  const transporter = createTransporter(senderEmail, encryptedAppPassword);
  return transporter.verify();
};

module.exports = { sendEmail, buildEmailContent, verifyTransporter, createTransporter };
