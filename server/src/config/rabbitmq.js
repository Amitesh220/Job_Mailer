const amqp = require('amqplib');

const QUEUE_NAME   = 'email_queue';
const DLQ_NAME     = 'email_dead_letter';
const DLX_NAME     = 'email_dlx';         // dead-letter exchange
const ROUTING_KEY  = 'email';

let _connection = null;
let _channel    = null;

/**
 * Get (or create) a shared RabbitMQ channel.
 * Reconnects automatically if the connection was dropped.
 */
const getChannel = async () => {
  if (_channel) return _channel;

  const url = process.env.RABBITMQ_URL || 'amqp://localhost';

  _connection = await amqp.connect(url);

  // Surface connection errors so the process can restart/alert
  _connection.on('error', (err) => {
    console.error('[RabbitMQ] Connection error:', err.message);
    _connection = null;
    _channel    = null;
  });
  _connection.on('close', () => {
    console.warn('[RabbitMQ] Connection closed');
    _connection = null;
    _channel    = null;
  });

  _channel = await _connection.createChannel();

  // ── Dead-Letter Exchange + Queue ────────────────────────────────────────
  await _channel.assertExchange(DLX_NAME, 'direct', { durable: true });
  await _channel.assertQueue(DLQ_NAME, { durable: true });
  await _channel.bindQueue(DLQ_NAME, DLX_NAME, ROUTING_KEY);

  // ── Main email queue (routes failures to DLX) ───────────────────────────
  await _channel.assertQueue(QUEUE_NAME, {
    durable: true,
    arguments: {
      'x-dead-letter-exchange':    DLX_NAME,
      'x-dead-letter-routing-key': ROUTING_KEY,
    },
  });

  console.log('[RabbitMQ] Connected and queues ready ✅');
  return _channel;
};

/**
 * Publish a single email job to the main queue.
 * @param {object} payload  – { recruiterId, campaignId, userId, attemptDelay? }
 */
const publishEmailJob = async (payload) => {
  const ch = await getChannel();
  const message = Buffer.from(JSON.stringify(payload));
  ch.sendToQueue(QUEUE_NAME, message, {
    persistent:  true,           // survives broker restart
    contentType: 'application/json',
  });
};

/**
 * Gracefully close the connection (call on process exit).
 */
const closeConnection = async () => {
  try {
    if (_channel)    await _channel.close();
    if (_connection) await _connection.close();
  } catch (_) { /* ignore */ }
};

module.exports = { getChannel, publishEmailJob, closeConnection, QUEUE_NAME, DLQ_NAME };
