/*
 * SabiScam scoring engine.
 * A transparent, rule-based "agent": every point in the score comes with a
 * plain-English and Pidgin reason the user can read. Runs fully in the
 * browser — nothing the user pastes ever leaves their device.
 */
(function (root) {
  "use strict";

  // Nigerian fintechs / banks scammers impersonate most, with official domains.
  var BRANDS = [
    { name: "OPay", token: "opay", domains: ["opayweb.com"] },
    { name: "PalmPay", token: "palmpay", domains: ["palmpay.com"] },
    { name: "Kuda", token: "kuda", domains: ["kuda.com"] },
    { name: "Moniepoint", token: "moniepoint", domains: ["moniepoint.com"] },
    { name: "GTBank", token: "gtbank", domains: ["gtbank.com"] },
    { name: "GTBank", token: "gtb", domains: ["gtbank.com"] },
    { name: "Access Bank", token: "accessbank", domains: ["accessbankplc.com"] },
    { name: "Zenith Bank", token: "zenithbank", domains: ["zenithbank.com"] },
    { name: "FirstBank", token: "firstbank", domains: ["firstbanknigeria.com"] },
    { name: "UBA", token: "ubagroup", domains: ["ubagroup.com"] },
    { name: "PiggyVest", token: "piggyvest", domains: ["piggyvest.com"] },
    { name: "Cowrywise", token: "cowrywise", domains: ["cowrywise.com"] },
    { name: "Flutterwave", token: "flutterwave", domains: ["flutterwave.com"] },
    { name: "Paystack", token: "paystack", domains: ["paystack.com"] },
    { name: "Interswitch", token: "interswitch", domains: ["interswitchgroup.com"] },
    { name: "Remita", token: "remita", domains: ["remita.net"] },
    { name: "FairMoney", token: "fairmoney", domains: ["fairmoney.io"] },
    { name: "Carbon", token: "carbon", domains: ["getcarbon.co"] },
    { name: "Bamboo", token: "bamboo", domains: ["investbamboo.com"] },
    { name: "Risevest", token: "risevest", domains: ["risevest.com"] },
    { name: "Chipper Cash", token: "chipper", domains: ["chippercash.com"] },
    { name: "CBN", token: "cbn", domains: ["cbn.gov.ng"] }
  ];

  var SHORTENERS = ["bit.ly", "tinyurl.com", "t.co", "cutt.ly", "rb.gy",
    "is.gd", "v.gd", "shorturl.at", "qr.ae", "rebrand.ly", "bl.ink", "s.id"];

  var RISKY_TLDS = ["xyz", "top", "click", "buzz", "loan", "work", "online",
    "site", "fun", "icu", "rest", "monster", "quest", "bond", "cfd", "sbs",
    "zip", "mov", "gq", "ml", "cf", "tk", "ga"];

  var FREE_HOSTS = ["blogspot.", "wordpress.com", "weebly.com", "wixsite.com",
    "github.io", "netlify.app", "vercel.app", "firebaseapp.com", "web.app",
    "000webhostapp.com", "glitch.me", "repl.co", "pages.dev"];

  // [regex, points, english, pidgin]
  var TEXT_RULES = [
    [/\b(otp|one[- ]?time (password|pin|code)|verification code)\b/i, 30,
      "It mentions an OTP / verification code. No real bank or fintech will ever ask for your OTP.",
      "E dey talk about OTP / verification code. No real bank or fintech go ever ask you for OTP."],
    [/\b(bvn|nin)\b/i, 25,
      "It mentions BVN or NIN. Sharing these helps scammers open accounts and loans in your name.",
      "E dey mention BVN or NIN. If you share am, scammers fit open account and collect loan for your name."],
    [/\b(pin|password|cvv|card (number|details)|atm card)\b/i, 25,
      "It asks about a PIN, password or card details — secrets you must never share with anyone.",
      "E dey ask PIN, password or card details — na secret wey you no suppose share with anybody."],
    [/\b(double|triple|multiply) (your )?(money|investment|cash|funds)\b/i, 30,
      "It promises to double or multiply your money — the classic investment-scam hook.",
      "E dey promise say e go double your money — na the classic investment-scam hook be that."],
    [/\b(guaranteed|100%|sure|risk[- ]?free)\b[^.]{0,40}\b(profit|return|income|interest|earning)/i, 28,
      "It guarantees profit/returns. Real investments never guarantee returns.",
      "E dey guarantee profit. Real investment no dey ever guarantee return."],
    [/\b\d{2,4}\s?%\b[^.]{0,30}\b(daily|per day|weekly|per week|monthly|per month|in \d+ (days|hours|weeks))\b/i, 28,
      "It promises a huge percentage return in a short time — mathematically a Ponzi scheme.",
      "E dey promise big percentage return for short time — for maths, na Ponzi scheme be that."],
    [/\b(urgent|act now|limited (time|slots?|offer)|expires? (today|soon|in \d+)|hurry|last chance|only \d+ slots? left)\b/i, 14,
      "It pressures you to act fast so you don't stop to think or verify.",
      "E dey rush you make you act quick, so you no go get time think or verify."],
    [/\b(account|wallet) (will be|has been|is) (blocked|suspended|frozen|deactivated|restricted)\b/i, 24,
      "It threatens to block/suspend your account — a fear tactic banks don't use by message.",
      "E dey threaten say dem go block your account — na fear tactic, bank no dey do that kind thing for message."],
    [/\b(you (have )?won|winner|congratulations|selected|prize|giveaway|grant|empowerment fund)\b/i, 18,
      "It says you won a prize/grant you never entered for — bait for an 'activation fee'.",
      "E dey say you win prize/grant wey you no enter for — na bait make you pay 'activation fee'."],
    [/\b(activation|processing|clearance|delivery|registration|upgrade) fee\b/i, 24,
      "It asks for an upfront 'activation/processing fee' before you receive anything.",
      "E dey ask make you pay 'activation/processing fee' first before you receive anything."],
    [/\b(send|transfer|pay|deposit)\b[^.]{0,40}\b(first|before|to (activate|unlock|release|claim))\b/i, 22,
      "It wants you to send money first before receiving the promised benefit.",
      "E wan make you send money first before you collect wetin dem promise."],
    [/\b(instant loan|loan (approval|approved)|no collateral|borrow up to)\b/i, 14,
      "Instant-loan offers with no checks are usually fee-harvesting or data-harvesting apps.",
      "Instant loan wey no get check na usually fee-harvesting or data-harvesting app."],
    [/\b(whatsapp|telegram) (only|me|us|now|chat)\b|chat (us|me) on (whatsapp|telegram)\b/i, 12,
      "It pushes you to WhatsApp/Telegram only, where there's no paper trail or dispute process.",
      "E dey push you go WhatsApp/Telegram only, where no paper trail or dispute process dey."],
    [/\b(gift ?card|bitcoin|btc|usdt|crypto)\b[^.]{0,30}\b(pay|payment|send|only)\b/i, 16,
      "It wants payment in gift cards/crypto — payments that can't be reversed or traced.",
      "E wan make you pay with gift card/crypto — payment wey no fit reverse or trace."],
    [/\b(dear customer|valued customer|dear user)\b/i, 8,
      "Generic greeting ('Dear customer') — your real bank knows your name.",
      "Generic greeting ('Dear customer') — your real bank sabi your name."],
    [/\b(click (here|the link)|tap (here|the link)|verify (now|your account|immediately)|confirm your (details|account))\b/i, 14,
      "It pushes you to click and 'verify' — usually a fake login page that steals credentials.",
      "E dey push you make you click and 'verify' — usually na fake login page wey dey steal password."],
    [/\b(job|vacancy|hiring|work from home)\b[^.]{0,60}\b(fee|pay|deposit|training kit)\b/i, 20,
      "A job that asks you to pay first is not a job — it's a fee scam.",
      "Job wey ask you make you pay first no be job — na fee scam."],
    [/\b(forex|binary|trading signal|crypto signal)\b[^.]{0,40}\b(guaranteed|sure|100%|daily profit)\b/i, 24,
      "Guaranteed forex/crypto trading profits don't exist; this is a deposit trap.",
      "Guaranteed forex/crypto profit no exist; na deposit trap be this."]
  ];

  function levenshtein(a, b) {
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) d.push([i]);
    for (j = 0; j <= n; j++) d[0].push(j);
    for (i = 1; i <= m; i++) {
      for (j = 1; j <= n; j++) {
        d[i][j] = Math.min(
          d[i - 1][j] + 1, d[i][j - 1] + 1,
          d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
    }
    return d[m][n];
  }

  function registrable(host) {
    var parts = host.split(".").filter(Boolean);
    if (parts.length <= 2) return host;
    var last2 = parts.slice(-2).join(".");
    if (/\.(com|org|net|gov|edu|co)\.[a-z]{2}$/.test(last2)) {
      return parts.slice(-3).join(".");
    }
    return last2;
  }

  function extractUrls(text) {
    var matches = text.match(/\b(?:https?:\/\/|www\.)[^\s<>"')]+/gi) || [];
    var bare = text.match(/\b[a-z0-9][a-z0-9-]*\.(?:com|ng|net|org|io|co|xyz|top|click|online|site|fun|buzz|loan|work|icu|rest|app|me|link|live|info|biz)(?:\.[a-z]{2})?(?:\/[^\s<>"')]*)?/gi) || [];
    var all = matches.concat(bare);
    var seen = {}, out = [];
    all.forEach(function (u) {
      var clean = u.replace(/[.,;:!?]+$/, "");
      var key = clean.toLowerCase();
      if (!seen[key]) { seen[key] = 1; out.push(clean); }
    });
    return out.slice(0, 5);
  }

  function analyze(input) {
    var text = String(input || "").trim();
    var reasons = [];
    var positives = [];
    var score = 0;
    var steps = [];

    var seenReasons = {}, seenPositives = {};
    function add(points, en, pid) {
      if (seenReasons[en]) return;
      seenReasons[en] = 1;
      score += points;
      reasons.push({ points: points, en: en, pidgin: pid });
    }
    function good(en, pid) {
      if (seenPositives[en]) return;
      seenPositives[en] = 1;
      positives.push({ en: en, pidgin: pid });
    }

    if (!text) {
      return { score: 0, verdict: "empty", reasons: [], positives: [],
        steps: [], urls: [] };
    }

    var urls = extractUrls(text);
    var lower = text.toLowerCase();
    var officialDomainSeen = false;
    var brandMentioned = null;

    BRANDS.forEach(function (b) {
      if (lower.indexOf(b.token) !== -1 && !brandMentioned) brandMentioned = b;
    });

    // ---- Step 1: link inspection -------------------------------------------
    steps.push({ en: "Inspecting every link in the message",
                 pidgin: "I dey inspect every link for the message" });
    urls.forEach(function (raw) {
      var url;
      try {
        url = new URL(/^https?:\/\//i.test(raw) ? raw : "https://" + raw);
      } catch (e) { return; }
      var host = url.hostname.toLowerCase();
      var reg = registrable(host);
      var tld = host.split(".").pop();

      if (url.protocol === "http:") {
        add(12, "Link uses http:// (no encryption): " + host,
                "The link na http:// (no encryption): " + host);
      }
      if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
        add(30, "Link goes to a raw IP address (" + host + "), not a real company domain.",
                "The link dey go raw IP address (" + host + "), no be real company domain.");
      }
      if (raw.indexOf("@") !== -1 && raw.indexOf("@") < raw.indexOf(host)) {
        add(26, "Link hides its real destination behind an '@' trick.",
                "The link dey hide where e really dey go with '@' trick.");
      }
      if (host.indexOf("xn--") !== -1) {
        add(26, "Domain uses punycode (xn--) — look-alike letters designed to fool your eyes.",
                "Domain dey use punycode (xn--) — look-alike letters wey dem design fool your eye.");
      }
      if (SHORTENERS.indexOf(reg) !== -1) {
        add(18, "Shortened link (" + reg + ") hides where it really goes. Never enter bank details after one.",
                "Shortened link (" + reg + ") dey hide where e really dey go. No enter bank details after am.");
      }
      if (RISKY_TLDS.indexOf(tld) !== -1) {
        add(14, "Domain ends in ." + tld + " — a cheap extension scammers love; Nigerian banks/fintechs don't use it.",
                "Domain end with ." + tld + " — cheap extension wey scammers love; Nigerian bank/fintech no dey use am.");
      }
      FREE_HOSTS.forEach(function (fh) {
        if (host.indexOf(fh) !== -1) {
          add(16, "Hosted on a free site builder (" + host + ") — a real fintech runs its own domain.",
                  "Na free site builder host am (" + host + ") — real fintech dey run im own domain.");
        }
      });
      var hyphens = (reg.match(/-/g) || []).length;
      if (hyphens >= 2) {
        add(10, "Domain has " + hyphens + " hyphens (" + reg + ") — typical of throwaway scam sites.",
                "Domain get " + hyphens + " hyphens (" + reg + ") — na so throwaway scam site be.");
      }
      if (/\d/.test(reg.split(".")[0])) {
        add(8, "Domain name contains numbers (" + reg + ") — official brands rarely do.",
               "Domain name get numbers inside (" + reg + ") — official brand no too dey do that.");
      }
      if (host.split(".").length >= 4) {
        add(10, "Many subdomains (" + host + ") — often used to bury a fake brand name up front.",
                "Plenty subdomains (" + host + ") — dem dey use am bury fake brand name for front.");
      }

      // Brand impersonation on this domain?
      var isOfficial = false;
      BRANDS.forEach(function (b) {
        if (b.domains.indexOf(reg) !== -1) { isOfficial = true; officialDomainSeen = true; }
      });
      if (isOfficial) {
        good("Link domain " + reg + " is an official domain we recognise.",
             "Link domain " + reg + " na official domain wey we sabi.");
      } else {
        BRANDS.forEach(function (b) {
          var label = reg.split(".")[0].replace(/-/g, "");
          if (label.indexOf(b.token) !== -1 && b.domains.indexOf(reg) === -1) {
            add(38, "Domain '" + reg + "' uses the " + b.name + " name but is NOT " +
                    b.name + "'s official domain (" + b.domains[0] + "). Classic impersonation.",
                    "Domain '" + reg + "' dey use " + b.name + " name but e NO be " +
                    b.name + " official domain (" + b.domains[0] + "). Na classic impersonation.");
          } else if (b.token.length >= 5 && label.length >= 5 &&
                     levenshtein(label, b.token) <= 2 &&
                     levenshtein(label, b.token) > 0) {
            add(34, "Domain '" + reg + "' is a look-alike spelling of " + b.name +
                    " (official: " + b.domains[0] + ").",
                    "Domain '" + reg + "' na look-alike spelling of " + b.name +
                    " (official: " + b.domains[0] + ").");
          }
        });
        if (/\/(login|verify|secure|update|confirm|claim|bonus|reward)/i.test(url.pathname)) {
          add(12, "Link path asks you to login/verify/claim — the page is likely harvesting credentials.",
                  "Link path dey ask make you login/verify/claim — the page likely dey harvest password.");
        }
      }
    });
    if (!urls.length) {
      steps.push({ en: "No link found — checking the words and the sender instead",
                   pidgin: "No link dey — I dey check the words and who send am instead" });
    }

    // ---- Step 2: username / sender impersonation ---------------------------
    steps.push({ en: "Checking the username / sender for impersonation",
                 pidgin: "I dey check the username / sender whether na impersonation" });
    var handleMatch = text.match(/@([a-z0-9._]{3,30})/i);
    if (handleMatch) {
      var handle = handleMatch[1].toLowerCase();
      var flat = handle.replace(/[._]/g, "");
      BRANDS.forEach(function (b) {
        if (flat.indexOf(b.token) !== -1) {
          if (/(support|official|admin|help|care|customer|service|hq|ng|nigeria)/.test(flat) ||
              /[._]/.test(handle) || /\d/.test(handle)) {
            add(26, "Username @" + handle + " imitates " + b.name +
                    " with extra words/symbols/numbers. Real brands use one clean official handle — verify it inside the official app.",
                    "Username @" + handle + " dey imitate " + b.name +
                    " with extra words/symbols/numbers. Real brand get one clean official handle — verify am inside official app.");
          }
        }
      });
    }
    if (/\b\+?234[\s-]?\d{3}[\s-]?\d{3}[\s-]?\d{4}\b|\b0[789]\d{9}\b/.test(text) &&
        brandMentioned) {
      add(10, "A personal phone number is presented as " + brandMentioned.name +
              " support. Official support comes through the app or verified channels.",
              "Personal phone number dey pose as " + brandMentioned.name +
              " support. Official support na through app or verified channel.");
    }

    // ---- Step 3: message content -------------------------------------------
    steps.push({ en: "Reading the message for scam tactics",
                 pidgin: "I dey read the message for scam tactics" });
    TEXT_RULES.forEach(function (rule) {
      if (rule[0].test(text)) add(rule[1], rule[2], rule[3]);
    });

    // ---- Step 4: cross-check ------------------------------------------------
    steps.push({ en: "Cross-checking brand claims against official domains",
                 pidgin: "I dey cross-check brand claim against official domains" });
    if (brandMentioned && urls.length && !officialDomainSeen &&
        reasons.every(function (r) { return r.en.indexOf(brandMentioned.name) === -1; })) {
      add(16, "Message claims to be " + brandMentioned.name + " but no link goes to " +
              brandMentioned.domains[0] + ".",
              "Message dey claim say na " + brandMentioned.name + " but no link dey go " +
              brandMentioned.domains[0] + ".");
    }
    if (officialDomainSeen && score < 30) {
      score = Math.min(score, 15);
    }
    if (!reasons.length && !urls.length && text.length < 25) {
      add(6, "Very little to check — paste the full message, link or username for a stronger verdict.",
             "Small thing dey to check — paste the full message, link or username make verdict strong.");
    }

    score = Math.max(0, Math.min(100, Math.round(score)));
    reasons.sort(function (a, b) { return b.points - a.points; });

    var verdict = score >= 70 ? "scam"
      : score >= 45 ? "high"
      : score >= 22 ? "caution"
      : "low";

    return { score: score, verdict: verdict, reasons: reasons,
             positives: positives, steps: steps, urls: urls,
             brand: brandMentioned ? brandMentioned.name : null };
  }

  var api = { analyze: analyze, extractUrls: extractUrls, BRANDS: BRANDS };
  root.SabiScam = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
