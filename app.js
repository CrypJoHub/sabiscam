"use strict";

var EXAMPLES = [
  "Dear customer, your OPay account will be blocked today. Verify now to avoid suspension: http://opay-verify.xyz/login and enter your OTP.",
  "Investment opportunity! Send 50,000 and we double your money in 24 hours. Guaranteed 200% profit, risk-free. Only 5 slots left, chat us on WhatsApp only.",
  "@palmpay_official_support1: Hello, we noticed an issue with your wallet. Kindly confirm your BVN and PIN so we can fix it.",
  "Manage your money with PalmPay: https://www.palmpay.com — download the app from your official app store."
];

var VERDICTS = {
  low: {
    title: { en: "Looks low-risk", pidgin: "E look low-risk" },
    sub: { en: "No strong scam signals found. Still confirm inside the official app before sending money.",
           pidgin: "No strong scam signal. Still confirm inside official app before you send money." },
    color: "#176b3a", cls: "v-low",
    advice: [
      { en: "Open the official app yourself instead of tapping message links.",
        pidgin: "Open official app by yourself instead of tapping message link." },
      { en: "If anything later asks for OTP/PIN, stop — that changes everything.",
        pidgin: "If anything later ask OTP/PIN, stop — that one don change everything." }
    ]
  },
  caution: {
    title: { en: "Caution — verify first", pidgin: "Caution — verify first" },
    sub: { en: "Some warning signs. Do not send money or details until you verify through official channels.",
           pidgin: "Some warning sign dey. No send money or details until you verify through official channel." },
    color: "#8a5a00", cls: "v-caution",
    advice: [
      { en: "Contact the company through the number/handle inside its official app — not from this message.",
        pidgin: "Contact the company through number/handle inside im official app — no be from this message." },
      { en: "Ask a friend or family member to look at it with you before acting.",
        pidgin: "Tell friend or family make dem look am with you before you act." }
    ]
  },
  high: {
    title: { en: "High risk — likely a scam", pidgin: "High risk — e be like scam" },
    sub: { en: "Strong scam signals. Do not click, reply, or send anything.",
           pidgin: "Strong scam signal dey. No click, no reply, no send anything." },
    color: "#b33c00", cls: "v-high",
    advice: [
      { en: "Delete the message and block the sender.",
        pidgin: "Delete the message and block the sender." },
      { en: "Warn family/friends who might receive the same message — copy the report below.",
        pidgin: "Warn family/friends wey fit receive same message — copy the report below." },
      { en: "If you already shared details, call your bank now to freeze/secure the account.",
        pidgin: "If you don share details, call your bank now make dem freeze/secure the account." }
    ]
  },
  scam: {
    title: { en: "Scam — do not engage", pidgin: "Na scam — no engage am" },
    sub: { en: "This matches known Nigerian fintech scam patterns. Do not click, reply, or send money/details.",
           pidgin: "This one match known Nigerian fintech scam pattern. No click, no reply, no send money/details." },
    color: "#c8102e", cls: "v-scam",
    advice: [
      { en: "Delete it, block the sender, and report the number/handle in the app it came from.",
        pidgin: "Delete am, block sender, report the number/handle for the app wey e come from." },
      { en: "Share the copied report in family/community groups — these messages spread fast.",
        pidgin: "Share copied report for family/community group — these messages dey spread fast." },
      { en: "Already paid or shared OTP/BVN? Call your bank immediately, then report to the EFCC.",
        pidgin: "You don pay or share OTP/BVN? Call your bank immediately, then report give EFCC." }
    ]
  }
};

var lang = "en";
var lastResult = null;
var lastInput = "";

function $(id) { return document.getElementById(id); }
function t(obj) { return obj[lang] || obj.en; }

function setLang(next) {
  lang = next;
  $("lang-en").classList.toggle("active", lang === "en");
  $("lang-pidgin").classList.toggle("active", lang === "pidgin");
  document.querySelectorAll("[data-en]").forEach(function (el) {
    if (el.tagName === "H1") {
      el.innerHTML = "Check am<br>before you<br><mark>send am.</mark>";
    } else {
      el.textContent = el.dataset[lang] || el.dataset.en;
    }
  });
  if (lastResult) render(lastResult);
}

function render(result) {
  var v = VERDICTS[result.verdict];
  var verdictEl = $("verdict");
  verdictEl.textContent = t(v.title);
  verdictEl.className = "verdict " + v.cls;
  $("verdict-sub").textContent = t(v.sub);
  $("score").textContent = result.score;
  $("score").className = "score " + v.cls;
  var fill = $("meter-fill");
  fill.style.background = v.color;
  fill.style.transform = "scaleX(0)";
  requestAnimationFrame(function () { fill.style.transform = "scaleX(" + (result.score / 100) + ")"; });

  var reasons = $("reasons");
  reasons.innerHTML = "";
  if (!result.reasons.length) {
    var li = document.createElement("li");
    li.textContent = lang === "pidgin"
      ? "Sabi no find any red flag for wetin you paste."
      : "Sabi found no red flags in what you pasted.";
    reasons.appendChild(li);
  }
  result.reasons.forEach(function (r) {
    var li = document.createElement("li");
    var pts = document.createElement("span");
    pts.className = "pts";
    pts.textContent = "+" + r.points;
    li.appendChild(pts);
    li.appendChild(document.createTextNode(t(r)));
    reasons.appendChild(li);
  });

  var positives = $("positives");
  positives.innerHTML = "";
  result.positives.forEach(function (p) {
    var li = document.createElement("li");
    li.textContent = t(p);
    positives.appendChild(li);
  });

  var advice = $("advice");
  advice.innerHTML = "";
  v.advice.forEach(function (a) {
    var li = document.createElement("li");
    li.textContent = t(a);
    advice.appendChild(li);
  });

  $("result").classList.remove("hidden");
  $("copied").classList.add("hidden");
}

function check() {
  var input = $("input").value.trim();
  if (!input) { $("input").focus(); return; }
  lastInput = input;
  var result = window.SabiScam.analyze(input);
  lastResult = result;

  var trace = $("trace"), steps = $("steps");
  steps.innerHTML = "";
  trace.classList.remove("hidden");
  $("result").classList.add("hidden");
  $("check").disabled = true;

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  result.steps.forEach(function (step, i) {
    var li = document.createElement("li");
    li.textContent = t(step);
    steps.appendChild(li);
    setTimeout(function () { li.classList.add("on"); }, reduced ? 0 : i * 420);
  });

  setTimeout(function () {
    trace.classList.add("hidden");
    $("check").disabled = false;
    render(result);
    $("result").scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }, reduced ? 50 : result.steps.length * 420 + 350);
}

function reportText() {
  if (!lastResult) return "";
  var v = VERDICTS[lastResult.verdict];
  var lines = [
    "SabiScam report — " + t(v.title) + " (" + lastResult.score + "/100 risk)",
    "",
    "Checked: " + lastInput.slice(0, 300),
    "",
    lang === "pidgin" ? "Why:" : "Why:"
  ];
  lastResult.reasons.slice(0, 6).forEach(function (r) {
    lines.push("- " + t(r));
  });
  lines.push("", t(v.sub), "Check yours before you send money — SabiScam");
  return lines.join("\n");
}

document.addEventListener("DOMContentLoaded", function () {
  $("check").addEventListener("click", check);
  $("lang-en").addEventListener("click", function () { setLang("en"); });
  $("lang-pidgin").addEventListener("click", function () { setLang("pidgin"); });
  document.querySelectorAll("[data-example]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      $("input").value = EXAMPLES[Number(btn.dataset.example)];
      check();
    });
  });
  $("again").addEventListener("click", function () {
    $("input").value = "";
    $("result").classList.add("hidden");
    lastResult = null;
    $("input").focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  $("copy").addEventListener("click", function () {
    var text = reportText();
    function done() { $("copied").classList.remove("hidden"); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, done);
    } else {
      var ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (e) { /* clipboard unavailable */ }
      ta.remove();
      done();
    }
  });
  $("input").addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") check();
  });
});
