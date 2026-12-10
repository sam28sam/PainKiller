/* ==========================================================================
   PainKiller Consulting cookie consent (UK GDPR / PECR + EU GDPR)
   Google Consent Mode v2. No dependencies. Self-contained.

   INSTALL, one line, on every page:

     <script src="/consent.js"></script>

   Put it as the FIRST thing inside <head>, above the existing Google tag.
   That is the only rule. The leading slash matters so the same line works in
   /blog/ as it does at the root.

   It is loaded synchronously and on purpose: the consent defaults have to be
   set before any Google tag runs, or tags fire before consent is known. The
   file is ~16KB from your own domain, so the cost is negligible. The banner
   itself is built later, on DOMContentLoaded, so it never blocks rendering.

   Nothing else is needed. This file sets the Consent Mode defaults itself,
   replays a returning visitor's stored choice before the first pageview, shows
   the banner, and handles the preference centre.

   Any element given  data-cookie-settings  reopens the panel. Required:
   consent must be as easy to withdraw as it is to give.

   COMPLIANCE NOTES, deliberate choices:
   - Nothing non-essential runs until consent. Defaults are denied.
   - Accept and Reject are identical in size, weight and colour on the first
     layer. Regulators have repeatedly ruled that a prominent Accept beside a
     faint or buried Reject is not valid consent.
   - No pre-ticked boxes. Every optional category starts off.
   - Not a cookie wall. The banner never blocks reading the page.
   - Choice is stored with a timestamp and a version, and expires, so consent
     is refreshed rather than assumed forever.
   - Raising CONSENT_VERSION re-prompts everyone. Do that whenever the
     categories or the vendors behind them change.
   ========================================================================== */
(function () {
  "use strict";

  /* Safe against double inclusion. This flag MUST be set at parse time, not
     inside init(): both <script> tags execute while the document is still
     parsing, so a guard that waits for DOMContentLoaded fires too late and you
     get two banners. */
  if (window.__pkConsentLoaded) return;
  window.__pkConsentLoaded = true;

  var COOKIE_NAME      = "pk_consent";
  var CONSENT_VERSION  = 1;
  var EXPIRY_DAYS      = 182;          // ~6 months, then ask again
  var POLICY_URL       = "https://painkillerconsulting.co.uk/cookies.html";

  /* Category to Consent Mode signal mapping. security_storage is always
     granted: it covers anti-fraud and is strictly necessary. */
  var SIGNALS = {
    analytics:   ["analytics_storage"],
    ads:         ["ad_storage", "ad_user_data", "ad_personalization"],
    functional:  ["functionality_storage", "personalization_storage"]
  };

  var CATEGORIES = [
    { id:"necessary", locked:true,
      name:"Strictly necessary",
      desc:"Needed for the site to work: security, load balancing and remembering this cookie choice. These cannot be switched off." },
    { id:"analytics", locked:false,
      name:"Analytics",
      desc:"Google Analytics, to count visits and see which pages are useful. Aggregated. Never used to identify you." },
    { id:"ads", locked:false,
      name:"Advertising",
      desc:"Measures whether an advert led to an enquiry, and allows ads to be tailored. Off unless you turn it on." },
    { id:"functional", locked:false,
      name:"Functional",
      desc:"Remembers preferences such as embedded content and form details, so you do not re-enter them." }
  ];

  /* ---------------- storage: first-party cookie, with a safe fallback ------ */
  function writeStore(value) {
    var json = JSON.stringify(value);
    try {
      var d = new Date();
      d.setTime(d.getTime() + EXPIRY_DAYS * 864e5);
      var secure = location.protocol === "https:" ? "; Secure" : "";
      document.cookie = COOKIE_NAME + "=" + encodeURIComponent(json) +
        "; expires=" + d.toUTCString() + "; path=/; SameSite=Lax" + secure;
      if (readStore()) return true;
    } catch (e) {}
    try { window.localStorage.setItem(COOKIE_NAME, json); return true; } catch (e) {}
    return false;   // sandboxed preview: banner simply reappears next load
  }

  function readStore() {
    var raw = null;
    try {
      var m = document.cookie.match(new RegExp("(?:^|; )" + COOKIE_NAME + "=([^;]*)"));
      if (m) raw = decodeURIComponent(m[1]);
    } catch (e) {}
    if (!raw) { try { raw = window.localStorage.getItem(COOKIE_NAME); } catch (e) {} }
    if (!raw) return null;
    try {
      var v = JSON.parse(raw);
      if (!v || v.version !== CONSENT_VERSION) return null;
      return v;
    } catch (e) { return null; }
  }

  /* ---------------- Consent Mode v2 ----------------
     Runs the moment this file is parsed, before any Google tag below it. */
  function gtagSafe() {
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== "function") {
      window.gtag = function () { window.dataLayer.push(arguments); };
    }
    return window.gtag;
  }

  function pushConsent(choices) {
    var g = gtagSafe(), payload = {};
    Object.keys(SIGNALS).forEach(function (cat) {
      SIGNALS[cat].forEach(function (sig) {
        payload[sig] = choices[cat] ? "granted" : "denied";
      });
    });
    payload.security_storage = "granted";
    g("consent", "update", payload);
    g("set", "ads_data_redaction", !choices.ads);
    window.dataLayer.push({
      event: "pk_consent_update",
      pk_consent_analytics:  !!choices.analytics,
      pk_consent_ads:        !!choices.ads,
      pk_consent_functional: !!choices.functional
    });
  }

  function save(choices) {
    var record = {
      version: CONSENT_VERSION,
      timestamp: new Date().toISOString(),
      choices: {
        necessary: true,
        analytics: !!choices.analytics,
        ads: !!choices.ads,
        functional: !!choices.functional
      }
    };
    writeStore(record);
    pushConsent(record.choices);
  }

  /* ---------------- styles ---------------- */
  var CSS = [
    '.pkc,.pkc *{box-sizing:border-box}',
    '.pkc{position:fixed;left:0;right:0;bottom:0;z-index:2147483000;',
      'font-family:var(--font-text,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif);',
      'background:var(--paper,#FAFAF8);border-top:1px solid var(--line-strong,#D5D3C8);',
      'box-shadow:0 -18px 40px -30px rgba(26,26,24,.45);padding:1.15rem 0}',
    '.pkc[hidden]{display:none}',
    '.pkc-in{width:100%;max-width:var(--maxw,1180px);margin:0 auto;padding:0 clamp(1.25rem,5vw,3rem);',
      'display:flex;gap:1.25rem 2rem;align-items:center;justify-content:space-between;flex-wrap:wrap}',
    '.pkc-txt{flex:1 1 26rem;min-width:0;margin:0;font-size:.92rem;line-height:1.55;color:var(--ink-soft,#54514A)}',
    '.pkc-txt b{color:var(--ink,#1A1A18);font-weight:600}',
    '.pkc-txt a{color:var(--ink,#1A1A18);text-decoration:underline;text-underline-offset:2px}',
    '.pkc-txt a:hover{color:var(--red,#c0392b)}',
    '.pkc-acts{display:flex;gap:.6rem;align-items:center;flex-wrap:wrap}',
    /* Accept and Reject are intentionally identical: equal prominence. */
    '.pkc-b{font:inherit;font-size:.9rem;font-weight:600;cursor:pointer;border-radius:var(--radius,3px);',
      'padding:.72rem 1.15rem;min-width:8.5rem;text-align:center;border:1px solid var(--ink,#1A1A18);',
      'background:var(--ink,#1A1A18);color:#fff;transition:background .18s}',
    '.pkc-b:hover{background:#000}',
    '.pkc-link{font:inherit;font-size:.9rem;font-weight:500;cursor:pointer;background:none;border:0;',
      'color:var(--ink,#1A1A18);text-decoration:underline;text-underline-offset:3px;padding:.72rem .35rem}',
    '.pkc-link:hover{color:var(--red,#c0392b)}',
    /* preference centre */
    '.pkc-ov{position:fixed;inset:0;z-index:2147483001;background:rgba(26,26,24,.5);',
      'display:flex;align-items:center;justify-content:center;padding:1rem}',
    '.pkc-ov[hidden]{display:none}',
    '.pkc-md{background:var(--paper,#FAFAF8);border-radius:var(--radius,3px);max-width:36rem;width:100%;',
      'max-height:88vh;overflow-y:auto;padding:clamp(1.25rem,4vw,2rem);',
      'font-family:var(--font-text,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif)}',
    '.pkc-md h2{margin:0 0 .5rem;font-family:var(--font-display,Georgia,serif);font-weight:700;',
      'font-size:1.5rem;line-height:1.15;color:var(--ink,#1A1A18)}',
    '.pkc-md .pkc-intro{margin:0 0 1.5rem;font-size:.92rem;line-height:1.55;color:var(--ink-soft,#54514A)}',
    '.pkc-cat{border-top:1px solid var(--line,#E5E4DC);padding:1rem 0;display:flex;gap:1rem;align-items:flex-start}',
    '.pkc-cat:last-of-type{border-bottom:1px solid var(--line,#E5E4DC)}',
    '.pkc-cat-t{margin:0;font-size:.97rem;font-weight:600;color:var(--ink,#1A1A18)}',
    '.pkc-cat-d{margin:.2rem 0 0;font-size:.86rem;line-height:1.5;color:var(--ink-soft,#54514A)}',
    '.pkc-always{font-size:.72rem;font-weight:600;letter-spacing:.12em;text-transform:uppercase;',
      'color:var(--muted,#6A665D);white-space:nowrap;padding-top:.2rem}',
    /* toggle */
    '.pkc-sw{position:relative;flex:none;width:46px;height:26px}',
    '.pkc-sw input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}',
    '.pkc-sw span{position:absolute;inset:0;border-radius:999px;background:#C9C6BC;transition:background .18s;pointer-events:none}',
    '.pkc-sw span::after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;',
      'background:#fff;transition:transform .18s;box-shadow:0 1px 3px rgba(0,0,0,.3)}',
    '.pkc-sw input:checked + span{background:var(--red,#c0392b)}',
    '.pkc-sw input:checked + span::after{transform:translateX(20px)}',
    '.pkc-sw input:focus-visible + span{outline:2px solid var(--ink,#1A1A18);outline-offset:2px}',
    '.pkc-md-acts{display:flex;gap:.6rem;flex-wrap:wrap;margin-top:1.5rem}',
    '@media (max-width:560px){',
      '.pkc-in{flex-direction:column;align-items:stretch}',
      '.pkc-acts{flex-direction:column;align-items:stretch}',
      '.pkc-b,.pkc-link{width:100%}',
      '.pkc-md-acts .pkc-b{width:100%}',
    '}',
    '@media (prefers-reduced-motion:reduce){.pkc-b,.pkc-sw span,.pkc-sw span::after{transition:none}}'
  ].join("");

  function injectCSS() {
    if (document.getElementById("pkc-css")) return;
    var s = document.createElement("style");
    s.id = "pkc-css";
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ---------------- DOM ---------------- */
  var banner, modal, lastFocus;

  function buildBanner() {
    banner = document.createElement("section");
    banner.className = "pkc";
    banner.setAttribute("role", "region");
    banner.setAttribute("aria-label", "Cookie choices");
    banner.hidden = true;
    banner.innerHTML =
      '<div class="pkc-in">' +
        '<p class="pkc-txt"><b>Cookies on this site.</b> We use strictly necessary cookies to make the ' +
        'site work. With your permission we would also like to use analytics cookies to understand how ' +
        'the site is used. Nothing optional is switched on until you choose. ' +
        '<a href="' + POLICY_URL + '">Cookie policy</a></p>' +
        '<div class="pkc-acts">' +
          '<button class="pkc-b" type="button" data-pkc="accept">Accept all</button>' +
          '<button class="pkc-b" type="button" data-pkc="reject">Reject all</button>' +
          '<button class="pkc-link" type="button" data-pkc="manage">Manage preferences</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(banner);
    banner.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-pkc]") : null;
      if (!b) return;
      var act = b.getAttribute("data-pkc");
      if (act === "accept") { save({ analytics:true,  ads:true,  functional:true  }); hideBanner(); }
      if (act === "reject") { save({ analytics:false, ads:false, functional:false }); hideBanner(); }
      if (act === "manage") openModal();
    });
  }

  function showBanner() { if (banner) banner.hidden = false; }
  function hideBanner() { if (banner) banner.hidden = true; }

  function buildModal() {
    modal = document.createElement("div");
    modal.className = "pkc-ov";
    modal.hidden = true;
    var rows = CATEGORIES.map(function (c) {
      var control = c.locked
        ? '<span class="pkc-always">Always on</span>'
        : '<label class="pkc-sw"><input type="checkbox" data-cat="' + c.id + '" ' +
          'aria-label="' + c.name + '"><span aria-hidden="true"></span></label>';
      return '<div class="pkc-cat"><div><p class="pkc-cat-t">' + c.name + '</p>' +
             '<p class="pkc-cat-d">' + c.desc + '</p></div>' + control + '</div>';
    }).join("");

    modal.innerHTML =
      '<div class="pkc-md" role="dialog" aria-modal="true" aria-labelledby="pkc-h">' +
        '<h2 id="pkc-h">Cookie preferences</h2>' +
        '<p class="pkc-intro">Choose what you are happy for us to use. You can change this at any ' +
        'time from the cookie settings link in the footer. Read the ' +
        '<a href="' + POLICY_URL + '">cookie policy</a> for the full detail.</p>' +
        rows +
        '<div class="pkc-md-acts">' +
          '<button class="pkc-b" type="button" data-pkc="save">Save preferences</button>' +
          '<button class="pkc-b" type="button" data-pkc="allow-all">Allow all</button>' +
          '<button class="pkc-link" type="button" data-pkc="close">Cancel</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);

    modal.addEventListener("click", function (e) {
      if (e.target === modal) { closeModal(); return; }
      var b = e.target.closest ? e.target.closest("[data-pkc]") : null;
      if (!b) return;
      var act = b.getAttribute("data-pkc");
      if (act === "close") { closeModal(); return; }
      if (act === "allow-all") {
        setToggles({ analytics:true, ads:true, functional:true });
        save({ analytics:true, ads:true, functional:true });
      } else if (act === "save") {
        save(readToggles());
      }
      closeModal(); hideBanner();
    });

    modal.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { closeModal(); return; }
      if (e.key !== "Tab") return;
      var f = modal.querySelectorAll('button, input, a[href]');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  function readToggles() {
    var out = {};
    modal.querySelectorAll("input[data-cat]").forEach(function (i) {
      out[i.getAttribute("data-cat")] = i.checked;
    });
    return out;
  }
  function setToggles(choices) {
    modal.querySelectorAll("input[data-cat]").forEach(function (i) {
      i.checked = !!choices[i.getAttribute("data-cat")];
    });
  }

  function openModal() {
    var stored = readStore();
    setToggles(stored ? stored.choices : {});   // never pre-ticked without prior consent
    lastFocus = document.activeElement;
    modal.hidden = false;
    var first = modal.querySelector("button, input");
    if (first) first.focus();
  }
  function closeModal() {
    modal.hidden = true;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  /* ---------------- init ---------------- */
  function init() {
    injectCSS();
    buildBanner();
    buildModal();

    if (!readStore() && !optedOutByBrowser()) showBanner();   // consent already replayed at parse time

    document.addEventListener("click", function (e) {
      var t = e.target.closest ? e.target.closest("[data-cookie-settings]") : null;
      if (t) { e.preventDefault(); openModal(); }
    });

    window.pkConsent = { open: openModal, get: readStore };
  }

  /* ---- parse-time: defaults first, then replay any stored choice ----
     Both must happen before the Google tag runs, so they cannot wait for
     DOMContentLoaded. A returning visitor's consent therefore applies to the
     very first pageview rather than the second. */
  (function primeConsentMode() {
    var g = gtagSafe();
    g("consent", "default", {
      ad_storage:              "denied",
      ad_user_data:            "denied",
      ad_personalization:      "denied",
      analytics_storage:       "denied",
      functionality_storage:   "denied",
      personalization_storage: "denied",
      security_storage:        "granted",
      wait_for_update:         500
    });
    g("set", "ads_data_redaction", true);
    g("set", "url_passthrough", true);

    var stored = readStore();
    if (stored) pushConsent(stored.choices);
  })();

  /* ---- browser-level opt-out signals ----
     Global Privacy Control is the successor to Do Not Track and is treated as a
     legally valid opt-out in a growing number of jurisdictions. The cookie
     policy states that these signals are respected, so they are: everything
     optional stays denied and the banner is not shown. The visitor can still
     override this deliberately via the cookie settings link. */
  function optedOutByBrowser() {
    try {
      if (navigator.globalPrivacyControl === true) return true;
      var dnt = navigator.doNotTrack || window.doNotTrack || navigator.msDoNotTrack;
      return dnt === "1" || dnt === 1 || dnt === "yes";
    } catch (e) { return false; }
  }

  /* ---- DOM ready: build the UI only if a choice has not been made ---- */
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else { init(); }
})();
