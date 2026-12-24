# SehatSathi - MRI audit, 6 passes

Date: 24 Dec 2026. ForgeHacks December 2026.
Deadline: 27 Dec 2026, 12:00 pm EST = 27 Dec 2026, 22:00 PKT.
Winners: 4 Jan 2027, 01:00 PKT.
Judging: Impact and Problem 30, Technical Execution 30, Innovation 20,
Presentation 20. Track: AI for Social Good, overall eligible.
Live: https://devv66.github.io/sehatsathi/
Repo: https://github.com/Devv66/sehatsathi
Devpost: https://devpost.com/software/sehatsathi-3q1l4i
Video: https://youtu.be/q66G9ED1hSs

Method: code read in full, tests run, adversarial probes run, app.js
executed end to end against a DOM stub, local HTTP serving checked,
public pages fetched with browser.open. No live browser was available in
this audit, so anything needing one is marked UNTESTED, never verified.
Fixes below were applied locally only. Nothing was pushed.

## Pass 1 - Rules compliance - 8.5/10

| Rule | Verdict | Evidence |
| --- | --- | --- |
| Deadline 27 Dec 2026 12:00 pm EST (22:00 PKT) | PASS, time corrected | Devpost page already published 24 Dec. Local SUBMISSION.md wrongly said 17:30 PKT; fixed to 22:00 PKT. Do not rely on the later time; submit edits well before. |
| Fresh build during the event | PASS | Public repo created 24 Dec 2026, 2 commits, new code in this folder. |
| Student, 13+ | UNTESTED here | Not verifiable from the project files or public pages. Parent to confirm eligibility as entered. |
| Working demo link | PASS by fetch, JS UNTESTED | Live page fetched 24 Dec: title, headings, limits and voice-settings text present. Fetch does not execute the app, so live clicking and voice are UNTESTED in this audit. |
| Public repository | PASS | GitHub fetch: public, MIT, main branch, all source files present. |
| Video 2-5 minutes | PASS on length, YouTube page UNTESTED | Local sehatsathi-demo.mp4 is 170 s (2 min 50 s). The video is embedded on the Devpost page. Direct YouTube fetch returned HTTP 429 and was not retried, so title, visibility and captions on YouTube are UNTESTED here. |
| Description | WEAK, fixed locally | Devpost write-up is thin (see Pass 6). Full paste-ready replacement written in SUBMISSION.md; parent must paste it. |
| Track AI for Social Good, overall eligible | UNTESTED on Devpost | Public Devpost text says Overall prize and healthcare accessibility focus; it does not show the selected track, and does not mention AI for Social Good. Local docs and page footer aligned to AI for Social Good. Parent must verify the track selection in the Devpost edit form. |
| Sponsor honesty (ElevenLabs) | PASS | README, SUBMISSION, page and Devpost all state: optional user key, not live-tested, browser voice fallback, no sponsor claim. No API key in the repo (searched). |
| No diagnosis claim | PASS | Advice and summaries state no diagnosis; unit test asserts no "you have" wording. |

## Pass 2 - Judging weights - estimated 74/100 today

Estimate only, based on the fetched submission as judges see it today.

| Criterion | Estimate | Why, and the wound |
| --- | --- | --- |
| Impact and Problem 30 | 24 | Real missed-dose problem, family record, emergency direction, Roman Urdu. Wound: no real older or low-vision user test, reminders only while the page is open. |
| Technical Execution 30 | 23 | Deterministic tested core (now 24 tests), voice in/out with fallbacks, on-device storage, delete-all. Wound: static build, no background push, ElevenLabs path untested with a real key, speech recognition browser-dependent. |
| Innovation 20 | 13 | Voice-first single page, no account, Roman Urdu emergency phrases with negation handling. Wound: medicine-reminder category is crowded; the difference must be told clearly. |
| Presentation 20 | 14 | Live demo, public repo, 2 min 50 s video embedded. Wound: Devpost text is thin, says 20/20 tests, no workflow, challenges, limitations or next steps. Pasting the new SUBMISSION.md text should lift this toward 16-17. |

## Pass 3 - Winners standard - 8/10

- Problem first: PASS. Missed doses, small text, no family record, stated
  before features in README and the new Devpost text.
- Complete workflow: PASS. Hear my day, add/mark medicines, appointments,
  symptom note with safety direction, Call family, copy/download summary.
- Deterministic safety check: PASS after fix. The smart part is a fixed
  phrase list in pure logic.js; voice is only input/output. MRI6 found and
  fixed substring false alarms ("benefits" fired emergency via "fits",
  "ultimately" fired urgent via "ulti", "choti" via "chot", "waterfall"
  via "fall") and plain negation ("no chest pain", "seene mein dard nahi
  hai", "bukhar nahi hai" all warned). Dangerous negation still warns
  ("chest pain nahi ruk raha", "not feeling well and chest pain hai",
  "sans nahi aa raha"). Historical mentions ("father had a heart attack
  last year") still warn; that is the documented safe side.
- Privacy local: PASS after fix. No account, no server, local storage
  only. Wound found: "Delete all my data" did not delete the saved family
  number or ElevenLabs key, so the README claim was false. Fixed: it now
  wipes data, family number, voice key and accessibility settings.
- Testing evidence: PASS, honest. 24/24 Node tests, synthetic inputs
  labelled synthetic, not a clinical evaluation. No real-patient or
  elderly-user testing; stated everywhere. Biggest remaining gap.
- Actionable UI for older / low-vision users: PASS after fix. Minimum
  56 px targets, 72 px main actions, 19 px base text, 24 px bigger-text
  mode. Wounds fixed: bigger-text/high-contrast settings were lost on
  reload (now saved on device, with aria-pressed), summary text was
  0.85 em (now 1 em), sample data silently replaced real data (now asks
  first), duplicate medicine at the same time was allowed (now blocked),
  deleting a medicine left its taken marks in the 7-day count (now
  purged), family number could not be verified (status now shows its
  last 3 digits), overdue medicines were never announced (now announced
  once, like due ones), partial/corrupt stored state could crash render
  (now sanitised), ElevenLabs failure message was overwritten by the
  device-voice status (now preserved), impossible appointment dates such
  as 2026-02-31 were accepted (now rejected), and Hear my day mentioned
  only the first of several waiting medicines (now counts them).
- Honest limitations, no diagnosis claim: PASS. Page-open reminders,
  word-list limits, taken marks are not proof, recognition limits.
- Demo story: PASS. One-click sample data, 30-second script in
  SUBMISSION.md, video inside the length rule.
- Money potential: PASS on paper. Family-care plan and clinic discharge
  schedules in README and the new Devpost text; free core stays free.
  No revenue or users claimed.

## Pass 4 - Code run, tests, sample flow - 9/10

Actually run in this audit:

1. `npm test` before fixes: 20/20. After fixes and 4 new regression
   tests: 24/24 passed.
2. `node --check app.js` and `node --check logic.js`: syntax OK.
3. Adversarial safety probes (listed in Pass 3): all now behave as
   intended, including the dangerous-negation cases.
4. Sample flow in Node: Hear my day (due Metformin plus appointment),
   mark taken (next medicine Amlodipine), Roman Urdu emergency note
   (emergency level, correct advice), doctor summary with honest
   taken-marks wording. Output correct and readable.
5. app.js executed end to end against a DOM stub: partial-state render,
   masked family status, sample-cancel keeps real data, sample load,
   duplicate guard, emergency note, preference persistence with
   aria-pressed, delete-all wipes key, family number and preferences.
   All passed. This is a stub, not a real browser.
6. Local HTTP serving: index.html, styles.css, app.js, logic.js all
   returned 200. No duplicate element ids. No emoji anywhere (scanned).
   No secrets in the folder (searched; only the xi-api-key header name).

UNTESTED in this pass: real browser voice output, speech recognition,
tel: call on a phone, ElevenLabs live call (no key), clipboard and
download in a real browser, and the deployed page's JavaScript.

## Pass 5 - UI and English, plain professional - 8.5/10

- No gradients, glow, illustration or emoji. System font, one restrained
  green, flat bordered panels. Buttons look like buttons.
- Contrast computed, not eyeballed: body text 17.07:1, muted text 7.5:1
  on white, white on primary green 9.11:1, danger text 10.38:1. All pass
  WCAG AA for normal text. High-contrast mode is black/white/yellow.
- Large text by default (19 px), bigger-text mode 24 px, visible focus
  outline, screen-reader labels and live status regions, aria-pressed on
  the accessibility toggles after the MRI6 fix.
- English read-through of UI, README and SUBMISSION: plain and correct.
  Wound: the live Devpost text mixes Roman Urdu parentheticals into the
  inspiration and is too thin; replacement text is ready in
  SUBMISSION.md. Page footer and docs now say AI for Social Good track
  consistently. Favicon and theme colour added so the tab and console
  look finished.
- UNTESTED: final visual check on a real phone/browser screenshot; the
  fetch and code checks cannot prove layout rendering.

## Pass 6 - Submission links and false-claim check - 7.5/10

Fetched 24 Dec 2026 with browser.open:

- Live demo: fetched OK, correct title and content. JavaScript behaviour
  on the deployed page UNTESTED by fetch.
- GitHub: public, MIT, created 24 Dec, README matches local README before
  MRI6 fixes. Wound: the public repo contains the stale SUBMISSION.md
  (links "TO ADD", wrong deadline time) and MRI.md (20 tests). Both fixed
  locally; they need the push below. The local sehatsathi-demo.mp4 is not
  in the repo, which is correct; the video lives on YouTube.
- Devpost: published, video embedded, live and GitHub links present,
  sponsor statement honest, no diagnosis claim. Wounds: write-up thin,
  tests stated as 20/20 (now 24/24 locally), no AI for Social Good
  mention, track selection not visible in the public fetch (UNTESTED).
- YouTube: direct fetch returned HTTP 429 and was not retried per
  instructions. Video presence is supported by the Devpost embed and the
  local 2 min 50 s file; YouTube title, visibility and duration are
  UNTESTED here. Parent should open it once and confirm it is public.

No false claim found in README, page or Devpost text after MRI6 fixes.
The one false claim that existed (delete-all removes everything) is
fixed in code. ElevenLabs is nowhere claimed as live-tested.

## Remaining wounds, honestly

1. No real older or low-vision user has tested it. Biggest gap.
2. Reminders speak only while the page is open; no background push.
3. ElevenLabs path is code-complete but not live-tested without a key.
4. Speech recognition is browser-dependent and set to en-US; Roman Urdu
   dictation quality is UNTESTED. Typing is the reliable path.
5. Safety check still warns on historical or third-person mentions, by
   design on the safe side, and can miss phrasing outside its word list.
6. Devpost track selection, student eligibility as entered, YouTube
   visibility, and live-page JavaScript/voice are UNTESTED in this audit.

## Push list (parent task, nothing pushed in this audit)

Push to https://github.com/Devv66/sehatsathi (this also updates the live
GitHub Pages demo):
- logic.js, app.js, index.html, styles.css, tests/test.js
- README.md, SUBMISSION.md, MRI.md, MRI6.md
- Do not push sehatsathi-demo.mp4 (already on YouTube).

Then on Devpost, before 27 Dec 2026, 22:00 PKT:
- Paste the new Devpost text from SUBMISSION.md (updates tests to 24/24).
- Verify the selected track is AI for Social Good, overall eligible.
- Open the YouTube video once and confirm it is public and 2-5 minutes.
- Open the live demo, load sample data, press Hear my day, and confirm
  voice actually speaks in a real browser.
