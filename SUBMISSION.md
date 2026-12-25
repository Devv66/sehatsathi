# ForgeHacks December 2026 - Submission: SehatSathi

Team: solo, Dev Notex.
Track: AI for Social Good (healthcare accessibility focus), overall eligible.
Deadline: 27 Dec 2026, 12:00 pm EST, which is 27 Dec 2026, 22:00 PKT.
Winners: 4 Jan 2027, 01:00 PKT.
Judging (official rules): five equally weighted criteria - Real-World
Impact, Technical Implementation & AI Use, Innovation & Creativity,
Execution & Completeness, Presentation & Communication.

Links (verified by fetch on 24 Dec 2026, except where noted):
- Live demo: https://devv66.github.io/sehatsathi/
- Public repository: https://github.com/Devv66/sehatsathi
- Devpost: https://devpost.com/software/sehatsathi-3q1l4i
- Video: https://youtu.be/vAuSxk6GMNU (rule: 3 minutes or less;
  local master sehatsathi-demo.mp4 is 170 s)

## Devpost text (paste-ready, replaces the current thin write-up)

### Inspiration

Many older adults take several medicines a day and miss doses because
reminder apps assume good eyesight, small text, accounts and passwords.
Family members then have no simple record of what was taken, which
appointments are coming, or how the person said they felt. SehatSathi was
built for older adults and people with low vision, in the language they
actually speak, including Roman Urdu.

### What it does

One page, very large buttons, no account. "Hear my day" speaks the next or
overdue medicine and the next appointment out loud. Medicines show Taken,
Due now, Overdue or Later today with one big Mark taken button, and a due
or overdue medicine is announced by voice while the page is open.
Appointments are listed in date order and included in the spoken day.
Symptom notes can be dictated or typed in English or Roman Urdu; a fixed
deterministic safety check detects emergency words such as "chest pain" or
"seene mein dard" and directs the user to emergency services or a doctor.
It never diagnoses. A one-tap Call family button and a plain-text summary
for family or a doctor complete the workflow. Bigger-text and
high-contrast modes stay saved on the device, and keyboard focus and
screen-reader labels are built in.

### How we built it

Plain HTML, CSS and JavaScript, no framework and no server. A pure,
deterministic core (logic.js) holds the safety check, validation, medicine
status and summaries, so it can be unit-tested directly in Node. Voice out
uses the device's built-in speech by default, free and offline-capable;
voice in uses browser speech recognition where available, with typing
always available. Everything is stored only in the browser on the user's
own device.

A real ElevenLabs text-to-speech integration is included and activates
when the user supplies their own API key in Voice settings, with automatic
fallback to the device voice. No key ships in the repository and the
ElevenLabs path was not live-tested with a real key, so this entry does
not claim sponsor-track usage it cannot prove; the demo uses the browser
voice fallback.

### Challenges

Making a safety check that helps without diagnosing: whole-word phrase
matching so "benefits" and "ultimately" do not false-alarm, plainly
negated symptoms ("no chest pain", "bukhar nahi hai") do not trigger,
while dangerous phrasing ("chest pain nahi ruk raha" - the pain is not
stopping) still warns. When in doubt, it tells the user to get human help.

### Testing

30 automated Node tests passing (safety check in English and Roman Urdu,
false-alarm and negation cases, validation including impossible dates,
status boundaries, spoken summary, doctor summary, clearing a safety
warning when its note is deleted, family phone validation, the WhatsApp
emergency link, and bleeding/palpitation variants). These are author-run
unit tests on synthetic inputs, not a clinical evaluation; no real
patients were involved, and no older or low-vision user has tested it yet.

### Honest limitations

Reminders speak only while the page is open; there are no background push
notifications in this static build. The safety word list can miss serious
problems and can warn when the situation is not an emergency. Taken marks
record taps, not proof a medicine was swallowed, and the summary says so.
Data lives in one browser on one device; the downloadable summary is the
backup.

### What is next

Testing with real older and low-vision users, background reminders, and a
family-care plan: one setup for a parent, a weekly summary for children,
and clinic partnerships for discharge medicine schedules. The free
on-device version stays useful without any subscription.

## 30-second demo script

1. Press "Load sample data for a demo" (bottom of page).
2. Press "Hear my day" - the app speaks the medicine and appointment.
3. Press "Mark taken" on the due medicine.
4. In "How do you feel?", type or dictate "seene mein dard ho raha hai",
   press "Save note" - the emergency warning appears and is spoken.
5. Show the summary for family or doctor, then the bigger-text toggle.

## Sponsor track statement (honest)

ElevenLabs integration code is present and real (text-to-speech endpoint,
xi-api-key header, multilingual model, automatic device-voice fallback),
but it needs a user-supplied API key to run live and was not live-tested
with a real key in this build. This entry stands on the AI for Social
Good track and overall eligibility and does not claim ElevenLabs
sponsor-track usage. No other sponsor technology is used or claimed.
