# nfc-chat

An SMS AI chatbot triggered by an NFC tag. Tap the tag → phone opens SMS → send a message → Claude replies. Built with Node.js, Twilio, and the Anthropic Claude API.

[![Deploy on Railway](https://railway.app/button.svg)](https://railway.app/new/template?template=https://github.com/nilsyx/nfc-chat)

---

## How it works

1. An NFC tag encodes an `sms:` URI pointing to your Twilio number.
2. Tapping the tag opens the native SMS app with the number pre-filled.
3. The user sends a message; Twilio forwards it to this server via webhook.
4. The server calls Claude with the full conversation history.
5. Claude's reply is sent back as an SMS through Twilio.

Session history is stored per phone number (in-memory by default, Upstash Redis optionally).

---

## Prerequisites

- [Node.js](https://nodejs.org/) v18+
- A [Twilio](https://console.twilio.com) account with an SMS-capable phone number
- An [Anthropic](https://console.anthropic.com) API key
- [ngrok](https://ngrok.com/) for local webhook testing

---

## Local setup

### 1. Clone and install

```bash
git clone https://github.com/nilsyx/nfc-chat.git
cd nfc-chat
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token_here
TWILIO_PHONE_NUMBER=+15551234567
ANTHROPIC_API_KEY=sk-ant-...
```

### 3. Start the server

```bash
npm start
```

Server runs on `http://localhost:3000`.

### 4. Expose it with ngrok

```bash
ngrok http 3000
```

Copy the `https://` forwarding URL (e.g. `https://abc123.ngrok-free.app`).

### 5. Set the Twilio webhook

In the [Twilio console](https://console.twilio.com/us1/develop/phone-numbers/manage/incoming):

1. Click your phone number.
2. Under **Messaging** → **A message comes in**, set:
   - **Webhook**: `https://abc123.ngrok-free.app/sms`
   - **HTTP**: `HTTP POST`
3. Save.

### 6. Test

Send an SMS to your Twilio number. You should get a Claude-powered reply within seconds.

---

## Optional: Persistent sessions with Upstash Redis

By default, conversation history lives in memory and resets when the server restarts. To persist sessions:

1. Create a free database at [upstash.com](https://upstash.com/).
2. Copy the REST URL and token into `.env`:

```
UPSTASH_REDIS_URL=https://xxxx.upstash.io
UPSTASH_REDIS_TOKEN=your_token_here
```

---

## Deploy to Railway (one click)

[![Deploy on Railway](https://railway.app/button.svg)](https://railway.app/new/template?template=https://github.com/nilsyx/nfc-chat)

After deploying:

1. Set all environment variables in the Railway dashboard (Settings → Variables).
2. Copy the Railway public URL (e.g. `https://nfc-chat.up.railway.app`).
3. Update your Twilio webhook to `https://nfc-chat.up.railway.app/sms`.

---

## Program your NFC tag

See [nfc-instructions.md](./nfc-instructions.md) for step-by-step instructions on writing an `sms:` URI to an NFC tag using the NFC Tools app.

---

## Project structure

```
nfc-chat/
├── server.js            # Express webhook server
├── nfc-instructions.md  # How to program the NFC tag
├── .env.example         # Environment variable template
├── package.json
└── README.md
```

## Customising the bot

Edit the `SYSTEM_PROMPT` constant at the top of `server.js`:

```js
const SYSTEM_PROMPT = 'You are a helpful assistant. Keep replies concise — this is SMS.';
```

Replies are automatically trimmed to 1500 characters to stay within Twilio's concatenation limits.
