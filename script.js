/* Elk Ridge Home — Site v8 shared behavior (matches the approved mockup) */
(function(){
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hdr = document.getElementById('hdr');
  if (hdr) {
    var onScroll = function(){ hdr.classList.toggle('solid', window.scrollY > 60); };
    onScroll(); addEventListener('scroll', onScroll, {passive:true});
  }
  var mb = document.getElementById('menuBtn'), dr = document.getElementById('drawer');
  if (mb && dr) {
    mb.addEventListener('click', function(){ var o = dr.classList.toggle('open'); mb.setAttribute('aria-expanded', o); });
    dr.querySelectorAll('a').forEach(function(a){ a.addEventListener('click', function(){ dr.classList.remove('open'); mb.setAttribute('aria-expanded', false); }); });
  }
  var obs = document.querySelectorAll('.reveal, .tl');
  if (reduce || !('IntersectionObserver' in window)) { obs.forEach(function(e){ e.classList.add('in'); }); }
  else {
    var io = new IntersectionObserver(function(en){ en.forEach(function(x){ if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }); }, {threshold:.12, rootMargin:'0px 0px -7% 0px'});
    obs.forEach(function(e){ io.observe(e); });
  }
  /* Conversion events: every tel/sms/mailto link carries data-evt="call|text|email".
     Pushes to GA4/GTM when present; harmless no-op otherwise. Wire-up: runbook §4.5. */
  document.addEventListener('click', function(e){
    var a = e.target.closest ? e.target.closest('[data-evt]') : null;
    if (!a) return;
    var evt = 'erh_' + a.getAttribute('data-evt');
    if (window.dataLayer) window.dataLayer.push({event: evt, page: location.pathname});
    if (window.gtag) window.gtag('event', evt, {page_path: location.pathname});
  });
})();
/* Attribution passthrough (site PR-1, 2026-09-08 — Google Ads plan §5.4). On every page load,
   read the Google click IDs (gclid / wbraid / gbraid) and utm_* from the URL, persist them in
   localStorage ('erh_attrib', 90-day TTL) so a visitor who lands on a service page and opens
   /contact later still carries the click, then fill the matching hidden form inputs —
   URL value first, stored value second. A new non-empty value overwrites the stored one; a
   param-less page view never erases a stored click. No external libraries. */
(function(){
  try {
    if (!('URLSearchParams' in window)) return;
    var KEYS = ['gclid','wbraid','gbraid','utm_source','utm_medium','utm_campaign','utm_content','utm_term','ref'];
    var STORE = 'erh_attrib', TTL = 90 * 864e5, now = Date.now();
    var q = new URLSearchParams(location.search), fromUrl = {}, any = false;
    KEYS.forEach(function(k){ var v = q.get(k); if (v) { fromUrl[k] = v; any = true; } });
    /* External referrer host (2026-10-28, AI-search tracking): chatgpt.com, perplexity.ai,
       copilot.microsoft.com, gemini.google.com etc. arrive with no utm, only a referrer. */
    try { var rh = document.referrer ? new URL(document.referrer).hostname : '';
      if (rh && rh.replace(/^www\./,'') !== location.hostname.replace(/^www\./,'')) { fromUrl.ref = rh; any = true; } } catch(e){}
    var stored = {};
    try {
      var o = JSON.parse(localStorage.getItem(STORE) || 'null');
      if (o && o.ts && now - Date.parse(o.ts) <= TTL) stored = o;
    } catch(e){}
    if (any) {
      var next = {};
      KEYS.forEach(function(k){ if (stored[k]) next[k] = stored[k]; });
      KEYS.forEach(function(k){ if (fromUrl[k]) next[k] = fromUrl[k]; });
      next.landing = location.pathname;
      next.ts = new Date(now).toISOString();
      stored = next;
      try { localStorage.setItem(STORE, JSON.stringify(next)); } catch(e){}
    }
    KEYS.concat('landing').forEach(function(k){
      var v = fromUrl[k] || stored[k] || '';
      if (!v) return;
      document.querySelectorAll('input[type="hidden"][name="' + k + '"]').forEach(function(el){ el.value = v; });
    });
    /* Carry the click to the form pages (A3, 2026-09-09). Internal hrefs are bare relative
       paths, so localStorage was the ONLY carrier across a navigation — and it is unavailable
       under Safari "Block All Cookies"/Lockdown Mode and is capped at 7 days of browser use by
       ITP. Decorating only the six form destinations keeps the rest of the site's URLs clean. */
    var FORM_PAGES = ['contact.html','custom-homes.html','whole-home-remodel-steamboat-springs.html',
                      'large-remodel-steamboat-springs.html','new-home-builder-steamboat-springs.html',
                      'carpentry-steamboat-springs.html',
                      'general-contractor-steamboat-springs.html','masonry-steamboat-springs.html'];
    var carry = {};
    KEYS.forEach(function(k){ var v = fromUrl[k] || stored[k]; if (v) carry[k] = v; });
    if (Object.keys(carry).length) {
      document.querySelectorAll('a[href]').forEach(function(a){
        var href = a.getAttribute('href') || '';
        if (!FORM_PAGES.some(function(p){ return href.indexOf(p) === 0 || href.indexOf('/' + p) === 0; })) return;
        try {
          var u = new URL(a.href, location.href);
          if (u.origin !== location.origin) return;
          Object.keys(carry).forEach(function(k){ if (!u.searchParams.get(k)) u.searchParams.set(k, carry[k]); });
          a.setAttribute('href', u.pathname + u.search + u.hash);
        } catch(e){}
      });
    }
  } catch(e){}
})();

/* Real form: FormSubmit posts to the monitored inbox. Analytics fire on submit;
   ?sent=1 (the _next redirect) shows the confirmation note. */
(function(){
  var f = document.getElementById('walkthrough-form');
  if (f) f.addEventListener('submit', function(ev){
    if (window.dataLayer) window.dataLayer.push({event: 'erh_form', page: location.pathname});
    if (window.gtag) window.gtag('event', 'erh_form', {page_path: location.pathname});
    /* Walkthrough prep (2026-12-03): remember who this is so walkthrough-prep.html does not ask again. contact.html's
       stepper (intake.js) has already stored it with the chosen type; this covers the other form pages. Same-origin
       sessionStorage only, cleared when the tab closes; nothing personal goes in a URL. */
    try { if (!f.querySelector('.istep')) {
      var gv = function(n){ var x = f.querySelector('[name="' + n + '"]'); return x ? x.value : ''; };
      sessionStorage.setItem('erh_lead', JSON.stringify({name: gv('name'), phone: gv('phone'), email: gv('email'), type: gv('project-type'), slug: ''}));
    } } catch (e) {}
    /* Lead pipe (2026-09-29): FormSubmit returned HTTP 500 on every browser POST that day and lost the
       lead, and its error page is what the visitor saw. Now: send the lead to the ERH-owned Apps Script
       backup (emails info@ + logs to the leads sheet) AND to FormSubmit's AJAX endpoint, then show our
       own confirmation (?sent=1). If anything in here throws, fall through to the plain POST. */
    try {
      var ERH_BACKUP_LEAD_URL = 'https://script.google.com/macros/s/AKfycbzArD3w9Tp8GOBgqGZmlhrdE6sEGQgE5Th6_7kOcyQPLB3yw1Y1tXkK4LHMyKBPT717FQ/exec';
      var fd = new FormData(f); fd.append('landing_url', location.href);
      var body = new URLSearchParams(fd);
      var nextEl = f.querySelector('input[name="_next"]');
      var next = nextEl ? nextEl.value : (location.pathname + '?sent=1');
      ev.preventDefault();
      var btn = f.querySelector('button[type="submit"],input[type="submit"]'); if (btn) btn.disabled = true;
      /* 2026-10-27 (audit item 4): ?sent=1 — and so erh_form_sent — only after a pipe CONFIRMS it has the
         lead (FormSubmit AJAX answers JSON success; the Apps Script answers 2xx). No confirmation within
         8 s → plain POST to FormSubmit, whose own redirect returns here only once it accepted the lead. */
      var done = false;
      function confirmed(){ if (!done) { done = true; location.href = next; } }
      function fallback(){ if (!done) { done = true; HTMLFormElement.prototype.submit.call(f); } }
      var fsAjax = f.getAttribute('action').replace('formsubmit.co/', 'formsubmit.co/ajax/');
      var a = fetch(fsAjax, {method: 'POST', body: body, headers: {'Accept': 'application/json'}})
        .then(function(r){ return r.json(); })
        .then(function(j){ if (j && String(j.success) === 'true') confirmed(); else throw 0; });
      var b = fetch(ERH_BACKUP_LEAD_URL, {method: 'POST', body: body})
        .then(function(r){ if (r.ok) confirmed(); else throw 0; });
      Promise.all([a.catch(function(){}), b.catch(function(){})]).then(fallback);
      setTimeout(fallback, 8000);
    } catch (e) { /* plain POST proceeds */ }
  });
  /* ?sent=1 return. Two problems fixed here (A3 failure simulation, 2026-09-09):
     (1) the note stated a promise no clock backs — the campaign now serves Mon–Sun 06:00–21:00
         while Ivan answers the phone Mon–Fri 07:00–17:00 (SOP-Ad-Lead-Response §1);
     (2) erh_form_sent fired on EVERY load carrying ?sent=1 — a refresh, a forward-nav or a
         shared link each booked another conversion. Guarded with sessionStorage, then the
         parameter is stripped from the address bar so a reload cannot repeat it. */
  var q = new URLSearchParams(location.search);
  if (q.get('sent') === '1') {
    var n = document.getElementById('form-note');
    if (n) { n.textContent = 'Got it — your request is in. Monday through Friday, I reply by the end of the same business day - most of the time much sooner. Messages after hours or on weekends get a reply by 5pm Mountain the next business day. Sooner: call or text 970-393-6239.'; }
    /* What happens next (2026-10-05). After the redirect the visitor lands at the top of the page and never
       saw the note down by the form, so the confirmation now sits above the form and is scrolled into view. */
    if (f && !document.getElementById('next-steps')) {
      var box = document.createElement('div');
      box.id = 'next-steps'; box.setAttribute('role', 'status');
      box.style.cssText = 'margin:18px 0 22px;padding:20px 22px;border:1px solid rgba(45,74,62,.25);border-left:4px solid #2D4A3E;border-radius:4px;background:#fff;max-width:62ch';
      box.innerHTML = '<p style="margin:0 0 10px;font-weight:600;font-size:1.1em">Got it. Your request is in.</p>' +
        '<p style="margin:0 0 8px">What happens next:</p>' +
        '<ol style="margin:0 0 12px 1.2em;padding:0;line-height:1.55">' +
        '<li style="margin-bottom:6px"><strong>Ivan, the owner, calls you.</strong> The same business day, Monday through Friday. After hours or on a weekend, by 5pm Mountain the next business day.</li>' +
        '<li style="margin-bottom:6px"><strong>A walkthrough.</strong> On site, or by photo and video if you are away.</li>' +
        '<li><strong>A written, line-item proposal</strong> within 48 hours of the walkthrough.</li></ol>' +
        /* Walkthrough prep (2026-12-03): optional questions and photos, so the pricing inputs are in hand before the visit. */
        '<p style="margin:0 0 6px"><a class="btn btn-primary" href="walkthrough-prep.html" style="width:100%">Answer a few quick questions</a></p>' +
        '<p style="margin:0 0 12px;font-size:.88em;opacity:.8">Optional, about three minutes. It helps us arrive ready and gets you a firmer number sooner.</p>' +
        '<p style="margin:0">Sooner: call or text <a href="tel:+19703936239" data-evt="call">970-393-6239</a>.</p>';
      f.parentNode.insertBefore(box, f);
      /* instant, not smooth: a smooth scroll never finishes in a background tab, and the visitor must see this */
      var showBox = function(){ try { var r = box.getBoundingClientRect(); window.scrollTo({top: Math.max(0, window.pageYOffset + r.top - 110), behavior: 'instant'}); } catch(e){ try { box.scrollIntoView(); } catch(e2){} } };
      showBox(); window.addEventListener('load', function(){ setTimeout(showBox, 80); });
    }
    var key = 'erh_form_sent:' + location.pathname, fired = false;
    try { fired = sessionStorage.getItem(key) === '1'; } catch(e){}
    if (!fired) {
      try { sessionStorage.setItem(key, '1'); } catch(e){}
      if (window.dataLayer) window.dataLayer.push({event: 'erh_form_sent'});
      if (window.gtag) window.gtag('event', 'erh_form_sent', {page_path: location.pathname});
    }
    try {
      q.delete('sent');
      var qs = q.toString();
      history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
    } catch(e){}
  }
})();
