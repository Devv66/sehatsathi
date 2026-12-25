# SehatSathi

A voice-first medicine reminder, appointment reminder and symptom note
assistant for older adults and people with low vision.

Built solo by Dev Notex for ForgeHacks December 2026
(AI for Social Good track, healthcare accessibility focus),
fresh during the event.

## The problem

Many older adults take several medicines a day and miss doses because
reminder apps assume good eyesight, small text, accounts and passwords.
Family members then have no simple record of what was taken, what
appointments are coming, or how the person said they felt.

SehatSathi keeps the whole workflow on one page with very large buttons:

1. **Hear my day** speaks the next or overdue medicine and the next
   appointment out loud.
2. **Medicines** are added with a name, time and dose note. Each one shows
   Taken, Due now, Overdue or Later today, with one big Mark taken button.
   While the page is open, a due medicine is announced by voice once.
3. **Appointments** are listed in date order and included in the spoken day.
4. **Symptom notes** can be dictated by voice or typed, in English or
   Roman Urdu. A fixed, deterministic safety check looks for emergency
   words (for example "chest pain" or "seene mein dard") and tells the user
   to call emergency services or a doctor. It never diagnoses illness.
5. **Call family** is one big button that dials a saved, validated family number. When the safety check warns, it also offers a WhatsApp link to that number with the note prefilled; nothing is sent unless the user taps it and confirms in WhatsApp.
6. **Summary for family or doctor** produces a plain-text record of
   medicines, taken marks, appointments and notes that can be copied or
   downloaded.

The Today panel is a live care dashboard, built for this project alone:
a real-time clock with an animated pulse line, a next-dose countdown ring
that turns to an overdue alarm state, taken-today progress, next
appointment, feeling-note count and safety-check status tiles, an animated
timeline of today's doses, a speaking waveform while the voice talks, and
a last-7-days chart of recorded taken marks (labelled honestly as recorded
presses, not proof a medicine was swallowed). Motion respects
prefers-reduced-motion, and every dashboard number is computed on the
device from the same local data - nothing is sent anywhere.

Accessibility controls: bigger text and high contrast toggles that stay
saved on the device, very large type (21 px base, 27 px in bigger-text
mode), large touch targets (minimum 68 px, main actions 88 px, the
"Hear my day" button 104 px), a numbered five-step layout with big
section links, visible keyboard focus, screen-reader labels and live
status messages. Privacy and safety controls are visible on the page
itself: a trust bar states that data stays on the device, there is no
account, and the app never diagnoses, with a direct link to the privacy
panel and its delete-everything button.

## Motion design

Motion here is calm on purpose, because the users are older adults and people
with low vision, but the whole page still lives inside one slow day. A canvas
dawn behind every panel shifts from sunrise peach through midday cream to
evening plum as you scroll; the sun drifts toward the cursor and can be
dragged across the sky, pollen motes and soft pill shapes float at depth, and
a living pulse waveform along the bottom beats stronger as the cursor nears
it. Tapping sends a gentle ripple through the scene, panels rise in 3D as
warm glass, dose cards tilt softly, the big voice actions lean magnetically
and ripple when pressed, and a thread grows down the dose timeline. It lives
in a separate decorative layer (`motion.css` / `motion.js`) that never touches
app state. High-contrast mode turns it off entirely, large-text mode calms it,
and `prefers-reduced-motion` stills it completely.

## Privacy

There is no account and no server. All data is stored in the browser's
local storage on the user's own device and is never sent anywhere by the
app, except for the optional ElevenLabs voice described below. A
"Delete all my data" button removes everything, including any saved
family number, voice key and accessibility settings.

## Voice and the ElevenLabs sponsor track, stated honestly

By default the app speaks with the device's built-in voice
(Web Speech API `speechSynthesis`) and listens with the browser's speech
recognition where available, with typing always available as a fallback.
This needs no account, no key and no internet.

The code also contains a real ElevenLabs text-to-speech integration
(`POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}` with the
`xi-api-key` header and the `eleven_multilingual_v2` model). It activates
only if the user pastes their own ElevenLabs API key into Voice settings;
the key is stored only in that browser and any failure falls back to the
device voice automatically. No API key is included in this repository, and
the ElevenLabs path has not been live-tested with a real key in this build,
so the sponsor-track claim is: integration code present, live use requires
a key. Without a key the project stands on the AI for Social Good track
and overall eligibility, and does not claim sponsor-track usage.

## Honest limitations

- This is a reminder and note tool. It does not diagnose illness and does
  not replace a doctor. The safety check is a fixed word list; it can miss
  serious problems and can also warn when the situation is not an emergency.
  It always errs toward telling the user to get human help.
- Voice reminders speak only while the page is open in the browser. There
  are no background push notifications in this static build.
- "Taken" marks record what the user tapped; they do not prove a medicine
  was swallowed. The summary says so.
- Speech recognition depends on the browser (best in Chrome) and usually
  needs internet. Typing always works.
- Data lives in one browser on one device. Clearing browser data deletes
  it, so the downloadable summary is the backup.

## Run it

Open `index.html` in a browser, or serve the folder:

```sh
npm start
# then open http://localhost:8000
```

Press "Load sample data for a demo" at the bottom for an instant demo.

## Tests

The core logic (`logic.js`) is pure and deterministic, with no network and
no DOM, so it is tested directly in Node:

```sh
npm test
# 28 tests passed.
```

Tests cover the emergency/urgent safety check (English and Roman Urdu,
emergency beating urgent, whole-word matching so "benefits" and
"ultimately" do not false-alarm, plainly negated symptoms such as
"no chest pain" and "bukhar nahi hai", and no diagnosis wording),
input validation including impossible calendar dates,
medicine status boundaries, sorting, next-medicine selection, the spoken
day summary, the doctor summary including honest adherence wording, and
clearing a safety warning when its note is deleted, family phone validation, the WhatsApp emergency link, and bleeding/palpitation phrasing variants.
These are unit tests written by the author on synthetic inputs; they are
not a clinical evaluation and no real patients were involved.

## Tech

Plain HTML, CSS and JavaScript. No framework, no build step, no tracking.
`logic.js` holds the deterministic core, `app.js` wires the page, voice
and storage, `styles.css` holds the accessible layout.

## Money potential

The same core fits a paid family-care plan: one setup for a parent, a
weekly summary sent to children, and clinic partnerships for discharge
medicine schedules. The free on-device version stays useful without any
subscription, which matters for the users it is built for.

## License

MIT. See `LICENSE`.

## Links

- Live: https://devv66.github.io/sehatsathi/
- Repository: https://github.com/Devv66/sehatsathi
- Demo video: https://youtu.be/vAuSxk6GMNU
- Devpost: https://devpost.com/software/sehatsathi-3q1l4i
