# SehatSathi - Devpost browser pack (parent ke liye)

Deadline: 2026-12-27 22:00 PKT, ForgeHacks. Devpost: https://devpost.com/software/sehatsathi-3q1l4i
Live: https://devv66.github.io/sehatsathi/ | Repo: https://github.com/Devv66/sehatsathi
Video (embed field mein yehi link): https://youtu.be/vAuSxk6GMNU

## Track confirm note
Track: **AI for Social Good** (healthcare accessibility focus), overall eligible. ElevenLabs sponsor track claim NAHI karna - integration code hai lekin real key se live-test nahi hua (neeche sach likha hai). Agar Devpost par sponsor track selected dikhe to hata kar sirf AI for Social Good + overall rakhna.

## Project name
SehatSathi - a voice-first medicine and symptom companion for older adults

## Tagline / one-line pitch
One page, very large buttons, no account: hear your medicines and appointments spoken aloud, mark doses taken, dictate how you feel in English or Roman Urdu, and get a plain-text summary for family or doctor.

## Full description (exact, paste-ready)

### Inspiration
Many older adults take several medicines a day and miss doses because reminder apps assume good eyesight, small text, accounts and passwords. Family members then have no simple record of what was taken, which appointments are coming, or how the person said they felt. SehatSathi was built for older adults and people with low vision, in the language they actually speak, including Roman Urdu.

### What it does
One page, very large buttons, no account. "Hear my day" speaks the next or overdue medicine and the next appointment out loud. Medicines show Taken, Due now, Overdue or Later today with one big Mark taken button, and a due or overdue medicine is announced by voice while the page is open. Appointments are listed in date order and included in the spoken day. Symptom notes can be dictated or typed in English or Roman Urdu; a fixed deterministic safety check detects emergency words such as "chest pain", "seene mein dard", "zeher kha liya" or "munh terha ho gaya" and directs the user to emergency services or a doctor, with a WhatsApp link to a saved family number offered (nothing sent unless the user taps and confirms). It never diagnoses. A one-tap Call family button and a plain-text summary for family or a doctor complete the workflow. Bigger-text and high-contrast modes stay saved on the device, and keyboard focus and screen-reader labels are built in. All data stays in the browser on the user's own device.

### How we built it
Plain HTML, CSS and JavaScript, no framework and no server. A pure, deterministic core (logic.js) holds the safety check, validation, medicine status and summaries, so it can be unit-tested directly in Node - 30 automated tests pass. Voice out uses the device's built-in speech by default, free and offline-capable; voice in uses browser speech recognition where available, with typing always available.

AI use, stated honestly: the safety check and reminders are deterministic rules, not a language model - for a health-adjacent tool aimed at older adults, predictable behaviour that always errs toward telling the user to get human help was the deliberate choice. A real ElevenLabs text-to-speech integration is included and activates when the user supplies their own API key in Voice settings, with automatic fallback to the device voice. No key ships in the repository and the ElevenLabs path was not live-tested with a real key, so this entry does not claim sponsor-track usage it cannot prove; the demo uses the browser voice fallback.

### Challenges
Making a safety check that helps without diagnosing: whole-word phrase matching so "benefits" and "ultimately" do not false-alarm, plainly negated symptoms ("no chest pain", "bukhar nahi hai") do not trigger, while dangerous phrasing ("chest pain nahi ruk raha" - the pain is not stopping) still warns. When in doubt, it tells the user to get human help.

### Testing
30 automated Node tests passing (safety check in English and Roman Urdu including stroke, poisoning and self-harm wording, false-alarm and negation cases, validation including impossible dates, status boundaries, spoken summary, doctor summary, clearing a safety warning when its note is deleted, family phone validation, and the WhatsApp emergency link). These are author-run unit tests on synthetic inputs, not a clinical evaluation; no real patients were involved, and no older or low-vision user has tested it yet.

### Honest limitations
Reminders speak only while the page is open; there are no background push notifications in this static build. The safety word list can miss serious problems and can warn when the situation is not an emergency. Taken marks record taps, not proof a medicine was swallowed, and the summary says so. Data lives in one browser on one device; the downloadable summary is the backup. Speech recognition depends on the browser and usually needs internet; typing always works.

### What is next
Testing with real older and low-vision users, background reminders, and a family-care plan: one setup for a parent, a weekly summary for children, and clinic partnerships for discharge medicine schedules. The free on-device version stays useful without any subscription.

## Built with (tags, exact)
html, css, javascript, web-speech-api, speech-synthesis, localstorage, elevenlabs (integration code, user-supplied key, not live-tested)

Note: agar Devpost built-with mein parenthetical na chale to sirf "elevenlabs" tag rakho aur description wala honest paragraph lazmi rakho - wahi asal claim hai.

## Screenshots (is order mein upload, sample-loaded state)
1. ~/workspace/forgehacks/screenshots/sehatsathi-demo-today.png - sample data loaded, Today dashboard
2. ~/workspace/forgehacks/screenshots/sehatsathi-demo-medicines.png - medicines list with status
3. ~/workspace/forgehacks/screenshots/sehatsathi-demo-safety.png - emergency safety warning on a Roman Urdu note
Caption sach rakho: sample/demo data hai, real patient nahi.

## Browser checklist (parent)
- [ ] Video embed field: https://youtu.be/vAuSxk6GMNU (rule 3 min ya kam), title/description/thumbnail/duration confirm
- [ ] Full description upar wala exact paste, AI-use honest paragraph + limitations samet; purane aage-badhe claims hatao
- [ ] Built-with tags upar wale
- [ ] 3 demo screenshots upload (purane empty-state wale hata kar)
- [ ] AI for Social Good track confirm, ElevenLabs sponsor claim NAHI, live + repo links, entered status confirm
- [ ] Save ke baad public page dobara khol kar verify
