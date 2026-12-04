/* Elk Ridge Home — guided intake (2026-12-03)
   A) contact.html — the request form shown as four short steps. Field names are unchanged
      (project-type, service-area, timeline, name, phone, email, how-heard, message), so the lead
      pipe in script.js, the backup Apps Script and the ledger read it exactly as before.
   B) walkthrough-prep.html — one question per screen, every answer optional. The answers go to
      the inbox by the same two pipes as a lead (the ERH-owned Apps Script and FormSubmit), marked
      WALKTHROUGH PREP. The goal: arrive at the walkthrough with the pricing inputs in hand.
   No libraries. Must load BEFORE script.js on both pages: it reads ?sent=1 before script.js
   strips it, and its submit listener has to run first. */
(function(){
  'use strict';
  var QS = ('URLSearchParams' in window) ? new URLSearchParams(location.search) : null;
  function qp(k){ return QS ? QS.get(k) : null; }
  function track(evt, extra){
    try {
      var d = {event: evt, page: location.pathname}, k;
      if (extra) for (k in extra) d[k] = extra[k];
      if (window.dataLayer) window.dataLayer.push(d);
      if (window.gtag) window.gtag('event', evt, extra || {});
    } catch(e){}
  }
  function mem(k, v){
    try {
      if (v === undefined) return JSON.parse(sessionStorage.getItem(k) || 'null');
      if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, JSON.stringify(v));
    } catch(e){}
    return null;
  }
  function el(tag, attrs, text){
    var n = document.createElement(tag), k;
    if (attrs) for (k in attrs) { if (k === 'class') n.className = attrs[k]; else n.setAttribute(k, attrs[k]); }
    if (text != null) n.textContent = text;
    return n;
  }
  function toTop(node){            /* 96 clears the site's fixed header; the prep page has none */
    try { var r = node.getBoundingClientRect(); window.scrollTo(0, Math.max(0, window.pageYOffset + r.top - (document.getElementById('hdr') ? 96 : 16))); } catch(e){}
  }

  /* ---------- A) contact.html: the request, one decision per step ---------- */
  var req = document.getElementById('walkthrough-form');
  if (req && req.querySelector('.istep')) (function(){
    var steps = [].slice.call(req.querySelectorAll('.istep')), i = 0;
    var bar = document.getElementById('req-bar'), count = document.getElementById('req-count');
    var nextEl = req.querySelector('input[name="_next"]');
    var nextParts = nextEl ? nextEl.value.split('#') : [''];           /* [address, #fragment] */
    function show(n, scroll, focus){
      i = Math.max(0, Math.min(steps.length - 1, n));
      steps.forEach(function(s, k){ s.classList.toggle('on', k === i); });
      if (bar) bar.style.width = ((i + 1) / steps.length * 100) + '%';
      if (count) count.textContent = 'Step ' + (i + 1) + ' of ' + steps.length;
      if (scroll) toTop(count || req);
      /* Keyboard users: carry the focus into the new step, or it is left on a field that is now hidden.
         Not on taps: focusing a text field there would throw the phone keyboard up unasked. */
      if (focus) { var f = steps[i].querySelector('input:checked') || steps[i].querySelector('input,textarea,button'); if (f) { try { f.focus(); } catch(e){} } }
    }
    function valid(n){
      var bad = null;
      [].slice.call(steps[n].querySelectorAll('input,select,textarea')).some(function(f){ if (!f.checkValidity()) { bad = f; return true; } return false; });
      if (bad) { try { bad.reportValidity(); } catch(e){} return false; }
      return true;
    }
    function paint(name){
      [].slice.call(req.querySelectorAll('input[name="' + name + '"]')).forEach(function(r){
        var l = r.closest('.iopt'); if (l) l.classList.toggle('sel', r.checked);
      });
    }
    function setNext(){
      var pt = req.querySelector('input[name="project-type"]:checked');
      if (nextEl && pt) nextEl.value = nextParts[0].split('&type=')[0] + '&type=' + (pt.getAttribute('data-slug') || 'other') + (nextParts[1] ? '#' + nextParts[1] : '');
    }
    var timer = null;
    req.addEventListener('click', function(e){
      var t = e.target; if (!t.closest) return;
      if (t.closest('[data-next]')) { if (valid(i)) show(i + 1, true, e.detail === 0); return; }
      if (t.closest('[data-back]')) { show(i - 1, true, e.detail === 0); return; }
      /* A press on a tile moves on by itself. Only a real press counts: its target is the tile (the label), never
         the hidden radio. Arrow keys and Space "click" the radio itself, and a keyboard user has to be able to move
         through the options without the step changing. The radio is checked just after this event, hence the wait. */
      var tile = t.closest('label.iopt');
      if (tile && t.tagName !== 'INPUT' && i < steps.length - 1 && steps[i].contains(tile)) {
        var at = i; clearTimeout(timer);
        timer = setTimeout(function(){
          if (i !== at) return;
          var names = {}, missing = false;
          [].slice.call(steps[at].querySelectorAll('input[type="radio"]')).forEach(function(r){ names[r.name] = 1; });
          Object.keys(names).forEach(function(n){ if (!steps[at].querySelector('input[name="' + n + '"]:checked')) missing = true; });
          if (!missing) show(at + 1, true);          /* every question on this step is answered */
        }, 170);
      }
    });
    req.addEventListener('change', function(e){
      if (e.target && e.target.type === 'radio') { paint(e.target.name); setNext(); }
    });
    /* Enter on an early step = Next. (A native submit cannot do this: the browser refuses to submit
       while the required fields of the last step are still hidden.) */
    req.addEventListener('keydown', function(e){
      if (e.key !== 'Enter' || i >= steps.length - 1) return;
      var t = e.target; if (t && (t.tagName === 'BUTTON' || t.tagName === 'TEXTAREA' || t.tagName === 'A')) return;
      e.preventDefault(); if (valid(i)) show(i + 1, true, true);
    });
    req.addEventListener('submit', function(ev){
      if (i < steps.length - 1) {
        ev.preventDefault(); ev.stopImmediatePropagation();
        if (valid(i)) show(i + 1, true);
        return;
      }
      /* Remember who this is so the prep page does not ask again. Same-origin sessionStorage only;
         nothing personal goes in the URL. */
      var g = function(n){ var f = req.querySelector('[name="' + n + '"]'); return f ? f.value : ''; };
      var pt = req.querySelector('input[name="project-type"]:checked');
      mem('erh_lead', {name: g('name'), phone: g('phone'), email: g('email'),
                       type: pt ? pt.value : '', slug: pt ? (pt.getAttribute('data-slug') || 'other') : ''});
    }, true);
    ['project-type','service-area','timeline'].forEach(paint);
    setNext();
    show(0);
  })();

  /* ---------- B) walkthrough-prep.html ---------- */
  var prep = document.getElementById('prep-form');
  if (!prep) return;

  var PHONE = '970-393-6239', SMS = 'sms:+19703936239';
  /* Same ERH-owned Apps Script web app as the lead pipe in script.js (emails info@, logs to the leads sheet). */
  var BACKUP_URL = 'https://script.google.com/macros/s/AKfycbzArD3w9Tp8GOBgqGZmlhrdE6sEGQgE5Th6_7kOcyQPLB3yw1Y1tXkK4LHMyKBPT717FQ/exec';
  var NS = 'Not sure';
  var TYPES = [
    {slug:'new-home', label:'New home'},
    {slug:'addition-remodel', label:'Addition or major remodel'},
    {slug:'whole-home', label:'Whole-home interior'},
    {slug:'kitchen', label:'Kitchen'},
    {slug:'bathroom', label:'Bathroom'},
    {slug:'basement', label:'Basement'},
    {slug:'deck', label:'Deck'},
    {slug:'siding', label:'Siding'},
    {slug:'windows-doors', label:'Windows and doors'},
    {slug:'weatherproofing', label:'Weatherproofing'},
    {slug:'roofing', label:'Roofing'},
    {slug:'cleaning', label:'Cleaning'},
    {slug:'other', label:'Something else'}
  ];
  var TYPE_BY = {}; TYPES.forEach(function(t){ TYPE_BY[t.slug] = t; });
  /* The ad landing pages post a fixed project-type. Only the unambiguous ones map to a question set;
     the rest get the picker. */
  var FROM_VALUE = {'Custom Build / New Home':'new-home', 'Major Remodel / Addition':'addition-remodel', 'Whole-Home Remodel':'whole-home'};

  /* Question fields. kind: one (tap, moves on by itself) | many | text | area | dims.
     skip / only = project types; when = shown only if an earlier answer calls for it.
     ids match elk-ridge-intake/question-sets where a set already exists (bathroom). */
  var REMODEL = [
    {id:'remodel_areas', short:'Areas involved', kind:'many', q:'Which parts of the home are involved?', opts:['Kitchen','Bathrooms','Bedrooms','Living areas','Basement','Garage','Exterior','New square footage'], hint:'Tap all that apply.'},
    {id:'structural', short:'Structural change', kind:'one', q:'Are walls moving, or is the home getting bigger?', opts:['No walls moving','Moving interior walls','Adding on or going up',NS]},
    {id:'engineer', short:'Structural engineer', kind:'one', q:'Is a structural engineer involved yet?', opts:['Yes, we have one','No, we will need one',NS],
     when:function(a){ return a.structural === 'Moving interior walls' || a.structural === 'Adding on or going up'; }},
    {id:'remodel_size', short:'Square feet involved', kind:'text', im:'numeric', q:'About how many square feet are being remodeled or added?', ph:'For example 1200', hint:'A rough number is plenty. We measure on site.'}
  ];
  var OTHER = [
    {id:'other_describe', short:'Project description', kind:'area', q:'Tell us what you have in mind.', hint:'A few sentences is plenty. On a phone, the microphone on your keyboard lets you say it instead of typing.'},
    {id:'other_size', short:'Known sizes', kind:'text', q:'Any rough sizes you already know?', ph:'Square feet, length, number of rooms', hint:'Skip it if you do not have them.'}
  ];
  var SETS = {
    'kitchen': [
      {id:'kitchen_scope', short:'Kitchen scope', kind:'one', q:'How big a change is the kitchen?', opts:['Refresh: counters, backsplash, paint, hardware','New cabinets, same layout','New layout: moving the sink, range or walls','Full gut and rebuild',NS]},
      {id:'kitchen_size', short:'Kitchen size', kind:'one', q:'About how big is the kitchen?', opts:['Small or galley','Medium','Large, with an island',NS], hint:'A guess is fine. We measure at the walkthrough.'},
      {id:'cabinets', short:'Cabinets', kind:'one', q:'What about the cabinets?', opts:['Keep them','Paint or reface','New semi-custom','New custom',NS]},
      {id:'countertops', short:'Countertops', kind:'one', q:'And the countertops?', opts:['Keep them','Quartz','Granite or other stone','Something else',NS]},
      {id:'appliances', short:'Appliances', kind:'one', q:'Are the appliances changing?', opts:['Keeping what we have','Replacing some','Replacing all',NS]},
      {id:'kitchen_also', short:'Also included', kind:'many', q:'Anything else in the same project?', opts:['Flooring','Lighting and electrical','Backsplash tile','New or moved island','Plumbing fixtures','Painting'], hint:'Tap all that apply, or skip.'}
    ],
    'bathroom': [
      {id:'bathrooms_affected', short:'Bathrooms', kind:'one', q:'How many bathrooms are we working on?', opts:['One','Two','Three or more']},
      {id:'bath_scope', short:'Bathroom scope', kind:'one', q:'How big a change?', opts:['Refresh: fixtures, vanity, paint','Tub-to-shower conversion','Full gut and rebuild','A new bathroom where there is none',NS]},
      {id:'toilet_moving', short:'Toilet', kind:'one', q:'Is the toilet staying where it is?', opts:['Staying where it is','Moving',NS], hint:'Moving a toilet means new drain lines under the floor.'},
      {id:'shower_change', short:'Shower or tub', kind:'one', q:'What happens to the shower or tub?', opts:['Staying the same','Bigger shower','Tub becomes a shower','No shower or tub in this bath',NS]},
      {id:'shower_finish', short:'Shower finish', kind:'one', q:'Tile shower or solid panels?', opts:['Tile','Solid panels',NS],
       when:function(a){ return a.shower_change !== 'No shower or tub in this bath'; }},
      {id:'exhaust_fan', short:'Exhaust fan', kind:'one', q:'Is there a ceiling fan that vents the bathroom?', opts:['Yes, it vents outside','Yes, not sure where it vents','No fan',NS]},
      {id:'floor_level', short:'Floor level', kind:'one', q:'Which floor is the bathroom on?', opts:['Ground floor','Upper floor','Condo above ground level']},
      {id:'bath_extras', short:'Wish list', kind:'many', q:'Any of these on the wish list?', opts:['Heated floor','Glass enclosure','Double vanity','Curbless shower','New window'], hint:'Tap all that apply, or skip.'},
      {id:'room_dimensions', short:'Room size', kind:'dims', q:'Roughly how big is the bathroom?', hint:'Length and width in feet. A phone measure app is close enough. Skip it if you do not have it handy.'}
    ],
    'basement': [
      {id:'basement_state', short:'Basement today', kind:'one', q:'What shape is the basement in today?', opts:['Bare concrete and studs','Partly finished','Finished, needs redoing']},
      {id:'ceiling_height', short:'Ceiling height', kind:'one', q:'How high is the ceiling?', opts:['Under 7 feet','7 to 8 feet','Over 8 feet',NS]},
      {id:'egress', short:'Egress', kind:'one', q:'Is there an egress window or an outside door?', opts:['Yes','No',NS], hint:'It matters most if you want a bedroom down there.'},
      {id:'bath_roughin', short:'Bath rough-in', kind:'one', q:'Is plumbing already roughed in for a bathroom?', opts:['Yes','No',NS]},
      {id:'moisture', short:'Moisture', kind:'one', q:'Any moisture down there?', opts:['Always dry','Damp now and then','Known water problems']},
      {id:'rooms_wanted', short:'Rooms wanted', kind:'many', q:'What do you want down there?', opts:['Bedroom','Bathroom','Living area','Wet bar or kitchenette','Gym','Storage'], hint:'Tap all that apply.'},
      {id:'basement_size', short:'Basement square feet', kind:'text', im:'numeric', q:'About how many square feet?', ph:'For example 800', hint:'A rough number is plenty.'}
    ],
    'addition-remodel': REMODEL,
    'whole-home': REMODEL,
    'new-home': [
      {id:'lot', short:'Lot', kind:'one', q:'Do you have the lot?', opts:['We own the lot','Under contract','Still looking']},
      {id:'plans_stage', short:'Plans', kind:'one', q:'Where are the plans?', opts:['No plans yet','Concept or sketches','Architect drawings in progress','Permit-ready set']},
      {id:'build_role', short:'What they need', kind:'one', q:'What do you need from us?', opts:['Build the whole home','Framing package only',NS]},
      {id:'utilities', short:'Water and sewer', kind:'many', q:'Water and sewer on the lot?', opts:['Town water and sewer','Well','Septic',NS], hint:'Tap all that apply.'},
      {id:'home_size', short:'Home size', kind:'text', q:'About how big a home?', ph:'Square feet and stories', hint:'A rough number is plenty.'}
    ],
    'deck': [
      {id:'deck_kind', short:'Deck project', kind:'one', q:'New deck, or work on one you have?', opts:['New deck','Replace the one we have','Repair or resurface']},
      {id:'deck_height', short:'Height off the ground', kind:'one', q:'How high off the ground?', opts:['At ground level','About one story up','Second story or higher']},
      {id:'decking', short:'Decking', kind:'one', q:'Wood or composite decking?', opts:['Wood','Composite',NS]},
      {id:'railing', short:'Railing', kind:'one', q:'Does it need railing?', opts:['Yes','No',NS]},
      {id:'stairs', short:'Stairs', kind:'one', q:'How many sets of stairs?', opts:['None','One set','Two or more']},
      {id:'deck_extras', short:'Also', kind:'many', q:'Any of these?', opts:['Attached to the house','Hot tub on the deck','Roof or cover over it','Lighting'], hint:'Tap all that apply, or skip.'},
      {id:'deck_size', short:'Deck size', kind:'dims', q:'About how big?', hint:'Length and width in feet. A guess is fine.'}
    ],
    'siding': [
      {id:'siding_scope', short:'Siding scope', kind:'one', q:'How much of the house?', opts:['Whole house','One or two walls','Repairs only']},
      {id:'stories', short:'Stories', kind:'one', q:'How many stories?', opts:['One','Two','Three or more']},
      {id:'existing_siding', short:'Siding now', kind:'one', q:'What is on the house now?', opts:['Wood','Log','Fiber cement','Vinyl','Stucco',NS]},
      {id:'new_siding', short:'Siding wanted', kind:'one', q:'What would you like instead?', opts:['Fiber cement','Wood','Metal',NS]},
      {id:'siding_also', short:'Also included', kind:'many', q:'Anything else at the same time?', opts:['Trim','Soffit and fascia','Paint or stain','Windows','Known rot to fix'], hint:'Tap all that apply, or skip.'},
      {id:'house_size', short:'House square feet', kind:'text', im:'numeric', q:'About how many square feet is the house?', ph:'For example 2400', hint:'Living area is fine. We measure the walls on site.'}
    ],
    'windows-doors': [
      {id:'opening_change', short:'Openings', kind:'one', q:'Same sizes, or changing the openings?', opts:['Same size, swap in place','Changing sizes or adding openings',NS]},
      {id:'frame_pref', short:'Frame preference', kind:'one', q:'Any frame preference?', opts:['Wood','Fiberglass','Vinyl','Aluminum-clad',NS]},
      {id:'window_issues', short:'Current problems', kind:'many', q:'What is going on with the ones you have?', opts:['Drafts','Fogged glass','Rot around the frames','Hard to open','Just want an upgrade'], hint:'Tap all that apply.'},
      {id:'window_count', short:'Windows', kind:'text', im:'numeric', q:'How many windows?', ph:'A number'},
      {id:'door_count', short:'Exterior doors', kind:'text', im:'numeric', q:'How many exterior doors?', ph:'A number', hint:'Count sliding and patio doors too.'}
    ],
    'weatherproofing': [
      {id:'weather_problem', short:'Problems', kind:'many', q:'What are you seeing?', opts:['Drafts','Ice dams','Leaks','High heating bills','Condensation'], hint:'Tap all that apply.'},
      {id:'weather_where', short:'Where', kind:'text', q:'Where in the house?', ph:'For example the north bedrooms'}
    ],
    'roofing': OTHER,
    'other': OTHER,
    'cleaning': [
      {id:'clean_type', short:'Cleaning type', kind:'one', q:'What kind of cleaning?', opts:['Deep clean','Move-out clean','After construction','Regular visits']},
      {id:'clean_pets', short:'Pets', kind:'one', q:'Any pets in the home?', opts:['Yes','No']},
      {id:'clean_size', short:'Home size', kind:'text', q:'How big is the home?', ph:'Bedrooms and bathrooms, or square feet'},
      {id:'clean_date', short:'Date needed', kind:'text', q:'When do you need it?', ph:'A date or a week'}
    ]
  };
  /* Asked of every project, after its own questions. In the order the estimate needs them, because people drop off
     as they go: where it is, who decides, the number, the finish, then the house and the logistics. */
  var COMMON_Q = [
    {id:'address', short:'Project address', kind:'text', q:'What is the project address?', ac:'street-address', ph:'Street and town',
     hint:'So we can look up the property before we come out: year built, permit history, snow load and wildfire zone.'},
    {id:'decision_makers', short:'Others deciding', kind:'text', q:'Who else is part of the decision?', ph:'Name and best phone or email', skip:['cleaning'],
     hint:'Plan for them to join the walkthrough. It saves everyone a second trip.'},
    {id:'budget_set', short:'Budget', kind:'one', q:'Have you set a budget?', opts:['Yes, a firm number','Yes, a rough range','Not yet','I would rather talk it through'], skip:['cleaning'],
     hint:'It lets us fit the scope to your number instead of guessing.'},
    {id:'budget_range', short:'Budget range', kind:'text', q:'What number or range are you working with?', ph:'Type a number or a range', hint:'Optional. It stays between us.', skip:['cleaning'],
     when:function(a){ return a.budget_set === 'Yes, a firm number' || a.budget_set === 'Yes, a rough range'; }},
    {id:'finish_level', short:'Finish level', kind:'one', q:'What finish level fits you?', opts:['Simple and solid','Mid-range','High-end custom',NS],
     only:['kitchen','bathroom','basement','whole-home','addition-remodel','new-home'], hint:'This sets the allowances for materials and fixtures.'},
    {id:'plans', short:'Plans or drawings', kind:'one', q:'Do you have plans or drawings?', opts:['Architect or designer drawings','A sketch or inspiration photos','Nothing yet'],
     only:['addition-remodel','whole-home','basement','deck']},
    {id:'home_age', short:'Year built', kind:'one', q:'About when was the home built?', opts:['Before 1980','1980 to 1999','2000 or later',NS], skip:['new-home','cleaning'],
     hint:'A best guess is fine. We test homes from before 1980 for asbestos and lead before any demolition.'},
    {id:'hoa', short:'HOA or design review', kind:'one', q:'Is there an HOA or a design review board?', opts:['Yes','No',NS], skip:['cleaning']},
    {id:'occupancy', short:'Who is in the home', kind:'one', q:'Who is in the home during the work?', opts:['We live there','Second home, sometimes there','Rental with guests','It is empty'], skip:['new-home','cleaning']},
    {id:'walkthrough_mode', short:'Walkthrough', kind:'one', q:'Can you be there for the walkthrough?', opts:['Yes, in person','No, I am out of town','Someone else will let you in'], skip:['cleaning'],
     hint:'If you are out of town we do it by photo and video.'},
    {id:'best_time', short:'Best time to call', kind:'one', q:'When is the best time to call you?', opts:['Morning','Midday','Late afternoon','Anytime']}
  ];
  var PHOTO_TIP = {
    'kitchen':'Wide shots from each corner. If you can, one of the electrical panel with its door open.',
    'bathroom':'The whole room, the shower or tub, and under the sink. If you can, one of the electrical panel with its door open.',
    'basement':'Each wall, the ceiling, and any spot that has been damp.',
    'deck':'The whole deck, the underside, and where it meets the house.',
    'siding':'One photo of each side of the house, from far enough back to show the whole wall and the roofline. Then any damage up close.',
    'windows-doors':'Each window or door from the inside and the outside, plus one of each side of the house so we can count them.',
    'weatherproofing':'The spots where you see the problem, inside and outside, plus the whole side of the house they are on.',
    'roofing':'Each side of the roof from the ground, from far enough back to show the whole slope. Then any stains or damage, inside or out.',
    'addition-remodel':'Each room involved from its doorway, and the outside of the house where anything is being added.',
    'whole-home':'Each room involved from its doorway, and the outside of the house where anything is being added.',
    'new-home':'The lot from the road, and any plans or sketches you have.'
  };
  var PICK = {id:'_type', kind:'pick', q:'What are you planning?', hint:'Tap the closest fit.'};

  var stage = document.getElementById('prep-stage'), bar = document.getElementById('prep-bar'), count = document.getElementById('prep-count');
  var sPhotos = document.getElementById('prep-photos'), sContact = document.getElementById('prep-contact'), nav = document.getElementById('prep-nav');
  var bBack = document.getElementById('prep-back'), bSkip = document.getElementById('prep-skip'), bNext = document.getElementById('prep-next'), bJump = document.getElementById('prep-jump');
  var hidden = document.getElementById('prep-hidden'), doneBox = document.getElementById('prep-done'), banner = document.getElementById('prep-banner'), intro = document.getElementById('prep-intro');
  var photos = document.getElementById('prep-file'), fileNote = document.getElementById('prep-files'), photoTip = document.getElementById('prep-tip');
  var fName = document.getElementById('prep-name'), fPhone = document.getElementById('prep-phone'), fEmail = document.getElementById('prep-email'), fNotes = document.getElementById('prep-notes');
  var sendBtn = document.getElementById('prep-send');
  var lead = mem('erh_lead') || {}, saved = mem('erh_prep') || {};
  var arrived = qp('sent') === '1', finished = qp('done') === '1';
  /* Fresh from the request form (?sent=1): the type just chosen wins. Otherwise resume what was in progress. */
  var slug = (!arrived && saved.slug && TYPE_BY[saved.slug]) ? saved.slug
           : (qp('type') || lead.slug || FROM_VALUE[lead.type] || saved.slug || '');
  if (!TYPE_BY[slug]) slug = '';
  var prevSlug = '';
  var A = (saved.slug === slug && saved.answers) ? saved.answers : {};
  var idx = (saved.slug === slug && typeof saved.idx === 'number') ? saved.idx : 0;
  var flow = [], started = false, sending = false, moved = !arrived && idx > 0;

  function build(){
    flow = [];
    if (!slug) { flow.push(PICK); return; }
    (SETS[slug] || OTHER).concat(COMMON_Q).forEach(function(q){
      if (q.skip && q.skip.indexOf(slug) > -1) return;
      if (q.only && q.only.indexOf(slug) < 0) return;
      flow.push(q);
    });
  }
  function live(k){ return k >= flow.length || !flow[k].when || flow[k].when(A); }   /* is step k shown? */
  function last(){ return flow.length + 1; }                                          /* flow, then photos, then contact */
  function shown(upTo){ var n = 0, k; for (k = 0; k < Math.min(upTo, flow.length); k++) if (live(k)) n++; return n + Math.max(0, upTo - flow.length); }
  function save(){ mem('erh_prep', {slug: slug, answers: A, idx: idx}); }
  function go(n, dir){
    n = Math.max(0, Math.min(last(), n));
    while (n < flow.length && n > 0 && !live(n)) n += (dir < 0 ? -1 : 1);
    if (n < flow.length && !live(n)) n += 1;
    idx = Math.max(0, Math.min(last(), n)); moved = true; save(); render(true);
  }
  function setAns(q, v){ if (v === '' || v == null || (v.join && !v.length)) delete A[q.id]; else A[q.id] = v; save(); syncNext(); }
  /* Typed and pick-several screens: one button, reading Skip until there is something to keep. */
  var addBtn = document.querySelector('label[for="prep-file"]');
  function syncNext(){
    if (!bNext) return;
    var onPhotos = idx === flow.length;
    var has = idx < flow.length ? A[flow[idx].id] != null : (onPhotos && (photoBusy || hasPhotos()));
    bNext.textContent = has ? 'Next' : 'Skip';
    /* The solid button is the one we hope gets pressed: Next once there is an answer, Add photos until there is a photo. */
    bNext.className = 'btn ' + (has ? 'btn-primary' : 'btn-ghost');
    if (addBtn) addBtn.className = 'btn ifile-btn ' + (onPhotos && has ? 'btn-ghost' : 'btn-primary');
  }
  function typeLabel(){ return slug && TYPE_BY[slug] ? TYPE_BY[slug].label : 'Not chosen'; }

  function render(scroll){
    var onQ = idx < flow.length, q = onQ ? flow[idx] : null;
    var isPick = onQ && q.kind === 'pick', isOne = onQ && q.kind === 'one', atContact = idx === last();
    stage.innerHTML = '';
    stage.style.display = onQ ? '' : 'none';
    /* The welcome is for the first screen only; after that every screen is just its question. */
    if (banner) banner.style.display = (arrived && !moved) ? 'block' : 'none';
    if (intro) intro.style.display = (!arrived && !moved) ? '' : 'none';
    sPhotos.classList.toggle('on', idx === flow.length);
    sContact.classList.toggle('on', atContact);
    var at = shown(idx) + 1, tot = shown(last()) + 1;
    if (bar) bar.style.width = (isPick ? 4 : Math.round(at / tot * 100)) + '%';
    if (count) count.textContent = isPick ? 'Start here' : typeLabel() + ' · Question ' + at + ' of ' + tot;
    if (photoTip) photoTip.textContent = PHOTO_TIP[slug] || 'A few phone pictures of the space are plenty.';
    if (idx === flow.length) textLink(document.getElementById('prep-text'));
    bBack.style.display = isPick ? 'none' : '';                /* Back on the first question returns to the picker */
    bSkip.style.display = isOne ? '' : 'none';                 /* tap screens: an answer moves on, so the only button needed is Skip */
    bNext.style.display = (onQ && !isPick && !isOne) || idx === flow.length ? '' : 'none';
    syncNext();
    bJump.style.display = (onQ && !isPick && shown(idx) > 1) ? '' : 'none';
    nav.style.display = (atContact || isPick) ? 'none' : '';
    if (onQ) draw(q);
    if (scroll) toTop(count || prep);
  }
  function draw(q){
    var fs = el('fieldset'); fs.appendChild(el('legend', {class:'iq'}, q.q));
    if (q.hint) fs.appendChild(el('p', {class:'ihint'}, q.hint));
    var box;
    if (q.kind === 'pick') {
      box = el('div', {class:'iopts two'});
      TYPES.forEach(function(t){
        var b = el('button', {type:'button', class:'iopt' + (t.slug === prevSlug ? ' sel' : '')}, t.label.replace('Weatherproofing', 'Weather\u00ADproofing'));   /* soft hyphen: may break on a narrow phone */
        b.addEventListener('click', function(){
          if (t.slug !== prevSlug) A = {};
          slug = t.slug; build(); idx = 0; moved = true; save(); track('erh_prep_type', {project_type: slug}); render(true);
        });
        box.appendChild(b);
      });
    } else if (q.kind === 'one') {
      box = el('div', {class:'iopts one'});
      q.opts.forEach(function(o){
        var b = el('button', {type:'button', class:'iopt' + (A[q.id] === o ? ' sel' : ''), 'aria-pressed': A[q.id] === o ? 'true' : 'false'}, o);
        b.addEventListener('click', function(){
          setAns(q, o); begin();
          [].slice.call(box.children).forEach(function(c){ c.classList.toggle('sel', c === b); c.setAttribute('aria-pressed', c === b ? 'true' : 'false'); });
          setTimeout(function(){ if (flow[idx] === q) go(idx + 1, 1); }, 170);
        });
        box.appendChild(b);
      });
    } else if (q.kind === 'many') {
      box = el('div', {class:'iopts'});
      var cur = (A[q.id] || []).slice();
      q.opts.forEach(function(o){
        var b = el('button', {type:'button', class:'iopt', 'aria-pressed': cur.indexOf(o) > -1 ? 'true' : 'false'}, o);
        b.addEventListener('click', function(){
          var k = cur.indexOf(o); if (k > -1) cur.splice(k, 1); else cur.push(o);
          b.setAttribute('aria-pressed', k > -1 ? 'false' : 'true'); setAns(q, cur.slice()); begin();
        });
        box.appendChild(b);
      });
    } else if (q.kind === 'dims') {
      box = el('div', {class:'idims'});
      var parts = (A[q.id] || '').replace(/ ft$/, '').split(' x ');
      ['Length (ft)','Width (ft)'].forEach(function(lbl, k){
        var w = el('div', {class:'fld'}), id = 'prep-d' + k;
        w.appendChild(el('label', {for:id}, lbl));
        var inp = el('input', {id:id, type:'text', inputmode:'decimal', autocomplete:'off', class:'itext'});
        inp.value = (parts[k] && parts[k] !== '?') ? parts[k] : '';
        inp.addEventListener('input', function(){
          var a = document.getElementById('prep-d0').value.trim(), b = document.getElementById('prep-d1').value.trim();
          setAns(q, (a || b) ? (a || '?') + ' x ' + (b || '?') + ' ft' : ''); begin();
        });
        w.appendChild(inp); box.appendChild(w);
      });
    } else {
      var area = q.kind === 'area';
      box = el(area ? 'textarea' : 'input', {class:'itext', 'aria-label': q.q});
      if (!area) { box.type = 'text'; if (q.im) box.setAttribute('inputmode', q.im); box.setAttribute('enterkeyhint', 'next'); }
      if (q.ph) box.placeholder = q.ph;
      box.setAttribute('autocomplete', q.ac || 'off');
      box.value = A[q.id] || '';
      box.addEventListener('input', function(){ setAns(q, box.value.trim()); begin(); });
    }
    fs.appendChild(box); stage.appendChild(fs);
  }
  function begin(){ if (!started) { started = true; track('erh_prep_start', {project_type: slug}); } }

  bBack.addEventListener('click', function(){
    if (idx === 0) { prevSlug = slug; slug = ''; build(); render(true); return; }   /* back to "What are you planning?" */
    go(idx - 1, -1);
  });
  bNext.addEventListener('click', function(){ go(idx + 1, 1); });
  bSkip.addEventListener('click', function(){ go(idx + 1, 1); });
  bJump.addEventListener('click', function(){ idx = flow.length; moved = true; save(); render(true); });
  var cBack = document.getElementById('prep-cback');
  if (cBack) cBack.addEventListener('click', function(){ go(idx - 1, -1); });
  /* Enter in a typed answer = Next. (A native submit cannot do this while the required name and
     phone fields of the last step are hidden: the browser refuses and nothing happens.) */
  stage.addEventListener('keydown', function(e){
    if (e.key !== 'Enter' || !e.target || e.target.tagName !== 'INPUT') return;
    e.preventDefault();
    var d1 = document.getElementById('prep-d1');
    if (e.target.id === 'prep-d0' && d1) { d1.focus(); return; }
    go(idx + 1, 1);
  });

  /* Photos. Phone pictures run 3 to 12 MB each and FormSubmit takes 10 MB of files in all, so each one is redrawn
     at 1600 px in the browser first (through an <img>, which keeps the phone's rotation right). They are sent one
     file per field (photo_1, photo_2 …), the pattern FormSubmit documents. What does not fit is asked for by text. */
  var MAX_SIDE = 1600, MAX_TOTAL = 9 * 1024 * 1024, MAX_FILES = 8;
  var ready = [], photoWork = null, photoBusy = false;
  var canSwap = (function(){ try { return !!new DataTransfer(); } catch(e){ return false; } })();
  function shrink(file){
    return new Promise(function(res){
      if (!/^image\//.test(file.type) || file.size < 400 * 1024) return res(file);
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function(){
        try {
          var s = Math.min(1, MAX_SIDE / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(im.naturalWidth * s)); c.height = Math.max(1, Math.round(im.naturalHeight * s));
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          URL.revokeObjectURL(url);
          c.toBlob(function(blob){
            if (!blob || blob.size >= file.size) return res(file);
            try { res(new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', {type: 'image/jpeg'})); } catch(e){ res(file); }
          }, 'image/jpeg', 0.82);
        } catch(e){ URL.revokeObjectURL(url); res(file); }
      };
      im.onerror = function(){ URL.revokeObjectURL(url); res(file); };
      im.src = url;
    });
  }
  if (photos) photos.addEventListener('change', function(){
    var all = [].slice.call(photos.files || []), list = all.slice(0, MAX_FILES), out = [];
    ready = [];
    if (!list.length) { fileNote.textContent = ''; syncNext(); return; }
    fileNote.textContent = 'Preparing your photos…'; photoBusy = true; syncNext();
    /* one at a time: decoding eight 12-megapixel pictures at once is too much for an older phone */
    photoWork = list.reduce(function(chain, f){ return chain.then(function(){ return shrink(f); }).then(function(g){ out.push(g); }); }, Promise.resolve())
      .then(function(){
        var sum = 0, keep = [], n, left;
        if (canSwap) {
          out.forEach(function(f){ if (sum + f.size <= MAX_TOTAL) { keep.push(f); sum += f.size; } });
          ready = keep; n = keep.length; left = all.length - n;
        } else {                      /* this browser cannot hand the smaller copies to the form: the originals go only if they fit */
          all.forEach(function(f){ sum += f.size; });
          if (sum > MAX_TOTAL) { try { photos.value = ''; } catch(e){} n = 0; left = all.length; } else { n = all.length; left = 0; }
        }
        fileNote.textContent = n
          ? n + (n === 1 ? ' photo' : ' photos') + ' ready' + (left > 0 ? '. Text the other ' + left + ' to ' + PHONE + '.' : '.')
          : 'Those are too large to send from here. Text them to ' + PHONE + ' instead.';
        photoBusy = false; syncNext(); begin();
      }).catch(function(){ ready = []; photoBusy = false; fileNote.textContent = ''; syncNext(); });
  });
  function hasPhotos(){ return canSwap ? ready.length > 0 : !!(photos && photos.files && photos.files.length); }

  /* The answers, in the order they were asked. One readable block for the inbox and the leads sheet. */
  function answerPairs(){
    var out = [['Project type', typeLabel()]];
    flow.forEach(function(q, k){
      if (q.kind === 'pick' || !live(k) || A[q.id] == null) return;
      out.push([q.short, A[q.id].join ? A[q.id].join(', ') : String(A[q.id])]);
    });
    return out;
  }
  function answerText(){ return answerPairs().map(function(p){ return p[0] + ': ' + p[1]; }).join('\n'); }
  /* The same answers as data. The vault turns this one field into the lead record the estimate is built from
     (elk-ridge-intake/intake/webprep.py), so it carries everything that tool needs: what was answered, in the order
     asked, as [id, label, answer] (pairs), what was shown and left blank as [id, label] (open), and who sent it. */
  function prepJson(){
    var open = [], pairs = [];
    flow.forEach(function(q, k){
      if (q.kind === 'pick' || !live(k)) return;
      if (A[q.id] == null) open.push([q.id, q.short]);
      else pairs.push([q.id, q.short, A[q.id].join ? A[q.id].join(', ') : String(A[q.id])]);
    });
    return JSON.stringify({v: 2, type: slug, label: typeLabel(), answers: A, pairs: pairs, open: open,
      contact: {name: fName ? fName.value.trim() : '', phone: fPhone ? fPhone.value.trim() : '', email: fEmail ? fEmail.value.trim() : ''},
      notes: fNotes ? fNotes.value.trim() : '', plan: planFor(),
      photos: canSwap ? ready.length : ((photos && photos.files && photos.files.length) || 0)});
  }
  function fill(){
    hidden.innerHTML = '';
    var add = function(n, v){ var h = el('input', {type:'hidden', name:n}); h.value = v; hidden.appendChild(h); };
    answerPairs().forEach(function(p){ add(p[0], p[1]); });
    add('prep_json', prepJson());
    if (photos && canSwap) {
      photos.removeAttribute('name');
      ready.forEach(function(f, i){
        try {
          var inp = el('input', {type:'file', name:'photo_' + (i + 1), hidden:'', tabindex:'-1'}), dt = new DataTransfer();
          dt.items.add(f); inp.files = dt.files; hidden.appendChild(inp);
        } catch(e){}
      });
    }
    if (fEmail) { if (fEmail.value) fEmail.setAttribute('name', 'email'); else fEmail.removeAttribute('name'); }   /* never post an empty email */
    var subj = prep.querySelector('input[name="_subject"]');
    if (subj) subj.value = 'WALKTHROUGH PREP — ' + typeLabel() + ' — ' + (fName.value.trim() || 'no name');
  }
  function textLink(a){
    if (!a) return;
    var who = fName && fName.value.trim() ? ' - ' + fName.value.trim() : '';
    a.setAttribute('href', SMS + '?&body=' + encodeURIComponent('Photos for my ' + (slug && slug !== 'other' ? typeLabel().toLowerCase() + ' ' : '') + 'project' + who));
  }
  /* The walkthrough plan: what the visitor gets back for answering. Each line restates something they told us and names
     what we will look at because of it. Things we already do on every walkthrough. Never a price, never a scope promise. */
  function planFor(){
    var a = A, c = [], r = [], has = function(id, v){ return !!(a[id] && a[id].indexOf && a[id].indexOf(v) > -1); };
    if (a.home_age === 'Before 1980') c.push('Your home was built before 1980, so we test for asbestos and lead before any demolition.');
    if (a.toilet_moving === 'Moving') c.push('The toilet is moving, so we look at the drain lines under the floor.');
    if (a.exhaust_fan === 'No fan' || a.exhaust_fan === 'Yes, not sure where it vents') c.push('We check where the bathroom fan vents, or where a new one can go.');
    if (a.moisture === 'Damp now and then' || a.moisture === 'Known water problems') c.push('You mentioned moisture, so we find where the water comes from before anything gets finished.');
    if (a.egress === 'No' || a.egress === NS) c.push('We look at the windows and exits for any bedroom you want downstairs.');
    if (a.ceiling_height === 'Under 7 feet') c.push('We measure the ceiling height, because it decides what the space can become.');
    if (a.structural === 'Moving interior walls' || a.structural === 'Adding on or going up') c.push('Walls are changing, so we look at what carries the house before anything is drawn.');
    if (a.deck_height === 'About one story up' || a.deck_height === 'Second story or higher') c.push('The deck sits high, so we look closely at the posts, the footings and how it attaches to the house.');
    if (has('deck_extras', 'Hot tub on the deck')) c.push('A hot tub is heavy, so we check what the deck needs to carry it.');
    if (has('siding_also', 'Known rot to fix') || has('window_issues', 'Rot around the frames')) c.push('You mentioned rot, so we probe around it to see how far it goes.');
    if (has('weather_problem', 'Leaks') || has('weather_problem', 'Ice dams')) c.push('We trace the leak or ice dam back to where it starts.');
    if (a.opening_change === 'Changing sizes or adding openings') c.push('Openings are changing size, so we look at the framing around them.');
    if (a.occupancy === 'We live there') c.push('You will be living there during the work, so we talk through dust, noise and what stays usable.');
    else if (a.occupancy === 'Rental with guests') c.push('The home is rented, so we talk through your booking calendar.');
    if (a.walkthrough_mode === 'No, I am out of town') c.push('You are away, so we walk the space with you by photo and video.');
    if (!a.address) r.push('Your street address, so we can look up the property before we come out.');
    if (slug !== 'cleaning' && !a.decision_makers) r.push('Anyone else who helps decide. Plan for them to join.');
    if (a.hoa === 'Yes') r.push('Your HOA or design review rules, if you have a copy.');
    if (!hasPhotos()) r.push('A few photos. You can text them to 970-393-6239.');
    if (slug && slug !== 'cleaning') r.push('Any plans, sketches or pictures of what you like.');
    return {checks: c.slice(0, 5), ready: r.slice(0, 4)};
  }
  function listInto(id, items){
    var ul = document.getElementById(id); if (!ul) return;
    ul.innerHTML = ''; items.forEach(function(t){ ul.appendChild(el('li', null, t)); });
    ul.parentNode.hidden = !items.length;
  }
  function showDone(note){
    var pl = planFor(), planBox = document.getElementById('prep-plan');
    if (planBox && (pl.checks.length || pl.ready.length)) { listInto('prep-plan-checks', pl.checks); listInto('prep-plan-ready', pl.ready); planBox.hidden = false; }
    prep.style.display = 'none'; if (banner) banner.style.display = 'none'; if (intro) intro.style.display = 'none';
    var lost = document.getElementById('prep-done-lost'), more = document.getElementById('prep-done-more');
    if (lost) lost.hidden = note !== 'photos';
    if (more) more.hidden = note === 'photos';
    doneBox.hidden = false;
    textLink(document.getElementById('prep-done-text')); textLink(document.getElementById('prep-done-text2'));
    mem('erh_prep', null); mem('erh_lead', null); toTop(doneBox);
  }
  var failNote = document.getElementById('prep-fail');
  function showFail(){
    sending = false;
    if (sendBtn) { sendBtn.disabled = false; sendBtn.textContent = 'Send my answers'; }
    if (failNote) failNote.hidden = false;
  }

  /* A normal multipart POST to FormSubmit, aimed at a hidden frame so the visitor stays on this page whatever
     FormSubmit answers. cb(true): FormSubmit accepted it and came back to our ?done=1 page. cb(false): it showed a
     page of its own (an error, or a request to activate the form). cb(null): nothing came back in time. */
  function framePost(cb, wait){
    var old = document.getElementById('prep-frame'), called = false, posted = false;
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var fr = el('iframe', {id:'prep-frame', name:'prep-frame', title:'Sending', 'aria-hidden':'true', tabindex:'-1'});
    fr.style.display = 'none';
    function end(v){ if (!called) { called = true; cb(v); } }
    fr.addEventListener('load', function(){
      if (!posted) return;
      var href; try { href = fr.contentWindow.location.href; } catch(e){ href = null; }   /* null: still on formsubmit.co */
      if (href === 'about:blank') return;
      end(href !== null && /[?&]done=1/.test(href));
    });
    document.body.appendChild(fr);
    /* Inside the frame FormSubmit returns to a bare page (prep-received.html), not to this one with all its scripts. */
    var nx = prep.querySelector('input[name="_next"]'), keep = nx ? nx.value : '';
    if (nx) nx.value = location.origin + '/prep-received.html?done=1';
    prep.setAttribute('target', 'prep-frame'); posted = true;
    HTMLFormElement.prototype.submit.call(prep);
    if (nx) nx.value = keep;                 /* the POST above already took its copy of the fields */
    setTimeout(function(){ end(null); }, wait);
  }

  prep.addEventListener('submit', function(ev){
    if (idx !== last()) { ev.preventDefault(); go(idx + 1, 1); return; }
    if (!fName.value.trim() || !fPhone.value.trim()) return;                 /* native required message shows */
    if (sending) { ev.preventDefault(); return; }
    fill(); track('erh_prep', {project_type: slug});
    if (!window.fetch || !window.Promise || !QS) return;                     /* very old browser: plain POST, FormSubmit returns to ?done=1 */
    ev.preventDefault(); sending = true;
    if (failNote) failNote.hidden = true;
    if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = 'Sending…'; }
    /* Two pipes, same as a lead (script.js). FormSubmit has gone down before and lost leads (2026-09-29), so the
       answers always go to the ERH-owned Apps Script as well. Photos can only travel by a normal multipart POST to
       FormSubmit; that goes last, after the answers are already safe. */
    var fs = new URLSearchParams(), bk = new URLSearchParams();
    new FormData(prep).forEach(function(v, k){ if (typeof v === 'string') fs.append(k, v); });
    bk.append('name', fName.value.trim()); bk.append('phone', fPhone.value.trim());
    if (fEmail && fEmail.value) bk.append('email', fEmail.value);
    bk.append('project-type', 'WALKTHROUGH PREP - ' + typeLabel());
    bk.append('message', answerText() + (fNotes && fNotes.value.trim() ? '\nNotes: ' + fNotes.value.trim() : ''));
    bk.append('prep_json', prepJson());
    bk.append('landing_url', location.href.split('?')[0]);
    var ended = false, backupOK = false, noop = function(){};
    function good(note){ if (ended) return; ended = true; track('erh_prep_sent', {project_type: slug}); showDone(note); }
    function bad(){ if (!ended) showFail(); }
    var backup = fetch(BACKUP_URL, {method: 'POST', body: bk}).then(function(r){ if (!r.ok) throw 0; backupOK = true; });
    (photoWork || Promise.resolve()).then(function(){
      if (hasPhotos()) {
        fill();                                                               /* now that the photos are ready */
        if (sendBtn) sendBtn.textContent = 'Sending your photos…';
        var started = false;
        var photosGo = function(){
          if (started) return; started = true;
          framePost(function(ok){
            if (ok) good();
            else if (backupOK) good('photos');                                /* answers are in; the photos are not confirmed */
            else backup.then(function(){ good('photos'); }, bad);
          }, 60000);
        };
        backup.then(photosGo, photosGo); setTimeout(photosGo, 8000);
        return;
      }
      var ajax = fetch(prep.getAttribute('action').replace('formsubmit.co/', 'formsubmit.co/ajax/'), {method: 'POST', body: fs, headers: {'Accept': 'application/json'}})
        .then(function(r){ return r.json(); })
        .then(function(j){ if (!j || String(j.success) !== 'true') throw 0; });
      backup.then(function(){ good(); }, noop);
      ajax.then(function(){ good(); }, noop);
      var tried = false;
      var lastTry = function(){                                               /* neither pipe confirmed: once more, the plain way */
        if (tried || ended) return; tried = true;
        framePost(function(ok){ if (ok) good(); else bad(); }, 20000);
      };
      Promise.all([backup.catch(noop), ajax.catch(noop)]).then(lastTry);
      setTimeout(lastTry, 8000);
    });
  });

  /* Boot */
  if (fName && lead.name) fName.value = lead.name;
  if (fPhone && lead.phone) fPhone.value = lead.phone;
  if (fEmail && lead.email) fEmail.value = lead.email;
  build();
  if (idx > last()) idx = 0;
  if (finished) showDone(); else render(false);
})();
