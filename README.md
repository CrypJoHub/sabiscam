# SabiScam — Check am before you send am

An AI-agent-style scam checker built for Nigerian fintech users, fresh for
**Zura Hack: Beta Edition** (7–20 Dec 2026; built 13 Dec 2026).
Tracks: AI & agents / Fintech & payments / Social impact.

Paste any suspicious **link, username, or offer/message**. Sabi, the agent,
inspects it step by step and returns a 0–100 risk score with every reason
explained in **plain English or Nigerian Pidgin** — plus what to do next and
a copyable report to warn family and friends.

## Why

Fintech fraud in Nigeria rarely breaks encryption — it breaks trust. Fake
OPay/PalmPay/Kuda alerts, "double your money" offers, and support-handle
impersonation on WhatsApp, Telegram and X drain accounts daily. Existing
advice ("don't share your OTP") is abstract; people need a verdict on the
exact message in front of them, in language they actually speak. SabiScam
gives that verdict in seconds, for free, with no sign-up.

## How it works

Sabi is a transparent, rule-based agent (no black box, no server):

1. **Link inspection** — official-domain matching for 20+ Nigerian
   banks/fintechs (OPay, PalmPay, Kuda, Moniepoint, GTBank, Access, Zenith,
   FirstBank, UBA, PiggyVest, Cowrywise, Flutterwave, Paystack, …),
   look-alike/typosquat domains (edit distance), brand-name-in-wrong-domain,
   URL shorteners, risky TLDs (`.xyz`, `.click`, …), free site-builder
   hosts, raw IPs, `@` destination tricks, punycode, hyphen/number stuffing,
   credential-harvesting paths (`/login`, `/verify`, `/claim`).
2. **Sender impersonation** — handles like `@palmpay_official_support1`,
   personal phone numbers posing as official support.
3. **Message tactics** — OTP/BVN/NIN/PIN requests, guaranteed/double-money
   returns, impossible % yields, account-block threats, urgency pressure,
   prize/grant bait, upfront activation fees, instant-loan traps,
   WhatsApp/Telegram-only funnels, gift-card/crypto payment demands.
4. **Cross-check** — a message claiming to be a brand whose links never touch
   that brand's official domain is flagged; verified official domains cap
   the score low.

Every point is itemised (`+38 Domain 'opay-verify.xyz' uses the OPay name
but is NOT OPay's official domain…`) in English and Pidgin.

## Privacy

Analysis runs **100% in the browser**. No account, no upload, no tracking,
no API keys. Works offline once loaded — important on metered data.

## Run it

Static site, no build step:

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

Or deploy the folder as-is to Vercel/Netlify/GitHub Pages (`vercel.json`
included).

## Tests

```bash
node test_scorer.js   # 10 cases: fake alerts, double-money, fake handles,
                      # official links stay low-risk, Pidgin coverage
```

## Files

- `index.html` — page structure, bilingual (EN/Pidgin) copy
- `styles.css` — dark green, monospace, mobile-first
- `scorer.js` — the agent: heuristics + scoring (also runs in Node for tests)
- `app.js` — UI: agent trace animation, verdict, copyable share report
- `test_scorer.js` — scoring test suite
- `DEMO-SCRIPT.md` — 2-minute X demo video script (#zurahack)
- `SUBMISSION.md` — paste-ready workspace write-up

## Honest limitations

- Heuristic scoring, not official verification: a low score is **not** a
  guarantee, and the UI says so. Always confirm inside the official app.
- Shortened links are flagged, not followed (following them would break the
  no-network privacy promise).
- Brand/domain list is curated, not exhaustive; new fintechs can be added
  in one line in `scorer.js`.
- Next steps: optional live domain-age/WHOIS checks, screenshot OCR input,
  and a WhatsApp-bot front end so people can forward a message to Sabi.
