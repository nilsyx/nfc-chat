# Programming Your NFC Tag for SMS Chat

This guide walks you through writing an `sms:` URI to an NFC tag using the **NFC Tools** app (iOS / Android). When someone taps the tag, their phone will open a pre-addressed SMS message ready to send.

---

## What you need

| Item | Notes |
|------|-------|
| NFC-enabled smartphone | iPhone 7+ or any modern Android |
| Writable NFC tag | NTAG213 (144 bytes) is plenty |
| **NFC Tools** app | Free — [iOS](https://apps.apple.com/app/nfc-tools/id1252962749) / [Android](https://play.google.com/store/apps/details?id=com.wakdev.wdnfc) |
| Your Twilio phone number | e.g. `+15551234567` |

---

## Steps

### 1. Open NFC Tools and tap **Write**

### 2. Tap **Add a record → Custom URL / URI**

Choose the **URI** record type (not "Text").

### 3. Enter your `sms:` URI

```
sms:+15551234567?body=Hi
```

- Replace `+15551234567` with your Twilio number (include the `+` and country code).
- The `?body=Hi` pre-fills a greeting — edit or remove it as you like.
- URL-encode any spaces or special characters: space → `%20`.

**Example with a custom opener:**
```
sms:+15551234567?body=Hello%2C%20I%27d%20like%20some%20help
```

### 4. Tap **Write / OK**, then hold your phone over the NFC tag

NFC Tools will confirm once the write is successful (usually under 1 second).

### 5. Test it

Hold another phone near the tag (or re-scan your own). The native Messages app should open with the number pre-filled. Hit send — your chatbot should reply within a few seconds.

---

## Tips

- **Tag size**: An NTAG213 tag holds 144 bytes — more than enough for an `sms:` URI.
- **Read-only after writing**: Once you're happy with the tag, use NFC Tools → **Write** → **Lock tag** to prevent accidental overwrites.
- **Multiple tags**: Program different tags with different `?body=` openers to route conversations (e.g. one tag for support, one for FAQs).
- **iOS note**: iOS 13+ automatically reads NFC tags without opening an app — the SMS sheet pops up natively.
