# Guided request + walkthrough prep (built 2026-12-03)

Why it exists: the estimate should be finished at the end of the walkthrough, not days later. That only works if the
pricing inputs arrive before the visit. Two forms do it: a short request that captures the lead, then a job-specific
questionnaire with photos.

## What a visitor sees

1. **`contact.html`** — the request, four screens, one tap each: project type, town, timing, then name / phone / email.
   Sending it is the lead. Nothing else is asked first.
2. **`walkthrough-prep.html`** — opens by itself after the request with "Got it. Your request is in." and the first
   question for that project type. One question per screen, every one optional, "Not sure" where it helps, photos near
   the end, name and phone already filled in.
3. The seven ad landing pages keep their own forms. Their confirmation box now carries an "Answer a few quick
   questions" button to the same page, with the name carried over.

Short link for texts and emails: **`elkridgehomesco.com/prep`** (`prep.html` forwards to `walkthrough-prep.html`).
Add `?type=kitchen` (or any slug below) to skip the project picker.

Slugs: `new-home` `addition-remodel` `whole-home` `kitchen` `bathroom` `basement` `deck` `siding` `windows-doors`
`weatherproofing` `roofing` `cleaning` `other`.

## Where the answers land

Both pipes a lead already uses (see `script.js`):

| Pipe | What arrives | Subject |
|---|---|---|
| ERH-owned Apps Script | Email to info@ with the answers in the order asked, plus a row in the `leads` tab of ERH-Ads-Feed | `NEW WEBSITE LEAD (backup pipe) - <name> - WALKTHROUGH PREP - <type>` |
| FormSubmit | Email to info@, one row per answer, photos attached | `WALKTHROUGH PREP — <type> — <name>` |

- The `leads` tab gets a row per prep, marked `WALKTHROUGH PREP - <type>` in the project-type column, with no click
  IDs. Filter on that prefix when counting leads. A `prep` tab would be cleaner; that is a change to the Apps Script.
- **Photos travel through FormSubmit only.** They are shrunk to 1600 px in the browser (FormSubmit takes 10 MB of files
  in all), sent one file per field (`photo_1`, `photo_2` …) into a hidden frame, so the visitor never leaves the page.
  If FormSubmit does not accept them, the visitor is told to text the photos; the answers are already in by then.
- Each email also carries `prep_json` (v2): `{v, type, label, answers, pairs, open, contact, notes, plan, photos}`.
  `plan` is the walkthrough plan the visitor was shown (see below), so you know what the site told them.
  `answers` is keyed by the question ids in `intake.js` (the bathroom ids match
  `elk-ridge-intake/question-sets/bathroom.yaml` in the vault), `pairs` is what was answered in the order asked as
  `[id, label, answer]`, `open` is what was shown and left blank as `[id, label]`, `photos` is how many the visitor
  attached (not proof they arrived).
- **Order of the shared questions.** After the job's own questions come the ones every project gets, in the order the
  estimate needs them, because people drop off as they go: address, who else decides, budget, finish level, plans,
  year built, HOA, who is in the home, walkthrough availability, best time to call. Photos and the send step stay last,
  and "Send what I have" lands on the photo step, so every sender passes the photo ask once.
- **The walkthrough plan.** The done screen gives something back for answering: up to five lines of what we will look
  at first, each tied to an answer (built before 1980, toilet moving, fan venting, moisture, a high deck, rot, leaks,
  walls moving, living in the home, out of town), and up to four things to have ready (address, the other
  decision-maker, HOA rules, photos, plans). The rules are `planFor()` in `intake.js`. Each line states something we
  already do on a walkthrough. None is a price or a scope promise. Edit or delete any line there.
- **Button emphasis.** The solid button is the one we want pressed: "Next" once there is an answer, "Add photos" until
  there is a photo. "Skip" is the outline button.
- **From answers to a lead record.** In the vault, `elk-ridge-intake/intake/webprep.py` reads that one field and
  writes the lead record the estimating commands already read (`01 - Sales Revenue Engine/Lead Intake/{job_id}.md`),
  with the client's answers, the flags they raise, and a checklist of what is still open for the walkthrough. It needs
  nothing else from this site, so the questions can change here without touching the vault.

## After the first deploy — once

1. Send one prep from a phone with one photo attached.
2. If an email "Action Required: Activate FormSubmit" arrives at info@, press **Activate Form** in it. Until then
   FormSubmit holds what it receives (the Apps Script email still arrives).
3. Confirm both emails landed and the photo is attached.

## Analytics (GA4, same property)

`erh_form_sent` still marks a confirmed lead and now fires on `walkthrough-prep.html` when the request came from
`contact.html` (it is keyed on `?sent=1`, not on the page). New: `erh_prep_start` (first answer), `erh_prep` (send
pressed), `erh_prep_sent` (confirmed), `erh_prep_type` (type picked on the page).

## Changing it

- Questions live in `intake.js`: `SETS` (per project type), then `HOME`, `WRAP`, `VISIT` (asked of every type).
  `kind`: `one` (tap, moves on), `many`, `text`, `area`, `dims`. `skip` / `only` take slugs; `when` hides a question
  until an earlier answer calls for it. Keep `short` unique within a flow — it is the row label in the email.
- Booking link: a commented `BOOKING` line sits in the confirmation box of `walkthrough-prep.html`.
- Site rules still apply to every string: no exclamation points, no dollar figures, no "free estimate".

## Not verified

Tested in headless Chrome at 320–414 px with the network stubbed (no real submission was sent). Not yet tried on a
real iPhone, and FormSubmit's handling of several files in one post is taken from its documentation, not observed.
