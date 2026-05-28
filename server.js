require('dotenv').config();

const express = require('express');
const twilio = require('twilio');
const Anthropic = require('@anthropic-ai/sdk');

const SYSTEM_PROMPT = 'You are a helpful assistant. Keep replies concise — this is SMS.';
const MAX_SMS_LENGTH = 1500;

// ---------------------------------------------------------------------------
// Session storage
// ---------------------------------------------------------------------------

let sessions; // { get(key): Promise<arr|null>, set(key, arr): Promise<void> }

if (process.env.UPSTASH_REDIS_URL) {
  const { Redis } = require('@upstash/redis');
  const redis = new Redis({
    url: process.env.UPSTASH_REDIS_URL,
    token: process.env.UPSTASH_REDIS_TOKEN,
  });
  sessions = {
    async get(key) {
      const val = await redis.get(key);
      return val ? (typeof val === 'string' ? JSON.parse(val) : val) : null;
    },
    async set(key, history) {
      await redis.set(key, JSON.stringify(history));
    },
  };
} else {
  const store = new Map();
  sessions = {
    async get(key) { return store.get(key) || null; },
    async set(key, history) { store.set(key, history); },
  };
}

// ---------------------------------------------------------------------------
// Clients
// ---------------------------------------------------------------------------

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ---------------------------------------------------------------------------
// Express app
// ---------------------------------------------------------------------------

const app = express();
app.set('trust proxy', true); // needed for Twilio signature validation behind proxies
app.use(express.urlencoded({ extended: false }));

// Twilio request validation middleware — skipped in test mode
const twilioAuth = twilio.webhook({
  authToken: process.env.TWILIO_AUTH_TOKEN,
  validate: process.env.NODE_ENV !== 'test',
});

// ---------------------------------------------------------------------------
// POST /sms
// ---------------------------------------------------------------------------

app.post('/sms', twilioAuth, async (req, res) => {
  const from = req.body.From;
  const userText = (req.body.Body || '').trim();

  if (!from || !userText) {
    res.type('text/xml').send('<Response/>');
    return;
  }

  // Load or create history
  let history = (await sessions.get(from)) || [];

  // Append user message
  history.push({ role: 'user', content: userText });

  let replyText;
  try {
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 512,
      system: SYSTEM_PROMPT,
      messages: history,
    });

    replyText = response.content[0].text.trim();
  } catch (err) {
    console.error('Anthropic API error:', err.message);
    replyText = 'Sorry, something went wrong. Please try again.';
    // Don't persist the failed turn — pop the user message back off
    history.pop();
    await sessions.set(from, history);
    sendTwiml(res, replyText);
    return;
  }

  // Trim to SMS safe length
  if (replyText.length > MAX_SMS_LENGTH) {
    replyText = replyText.slice(0, MAX_SMS_LENGTH - 1) + '…';
  }

  // Persist updated history (user msg + assistant reply)
  history.push({ role: 'assistant', content: replyText });
  await sessions.set(from, history);

  sendTwiml(res, replyText);
});

function sendTwiml(res, message) {
  const twiml = new twilio.twiml.MessagingResponse();
  twiml.message(message);
  res.type('text/xml').send(twiml.toString());
}

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`nfc-chat listening on port ${PORT}`);
});

module.exports = app; // for testing
