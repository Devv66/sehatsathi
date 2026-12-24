# ForgeHacks December 2026 - Submission: SehatSathi

Team: solo, Dev Notex.
Theme: Healthcare Accessibility.
Deadline: 27 Dec 2026, 17:30 PKT. Winners: 4 Jan 2027.
Judging: Impact 30, Technical 30, Innovation 20, Presentation 20.

Links to fill in before submitting (parent task):
- Demo link: TO ADD (live deployment of this folder)
- Public repository: TO ADD
- Video (2-5 minutes): TO ADD

## Description (paste-ready)

SehatSathi is a voice-first medicine reminder, appointment reminder and
symptom note assistant built for older adults and people with low vision,
who are failed by small-text reminder apps that demand accounts and
passwords.

One page, very large buttons, no account. "Hear my day" speaks the next or
overdue medicine and the next appointment. Medicines show Taken, Due now,
Overdue or Later today with one big Mark taken button, and a due medicine
is announced by voice while the page is open. Symptom notes can be dictated
or typed in English or Roman Urdu; a fixed deterministic safety check
detects emergency words such as "chest pain" or "seene mein dard" and
directs the user to emergency services or a doctor. It never diagnoses.
A one-tap Call family button and a plain-text summary for family or a
doctor complete the workflow. Bigger-text and high-contrast modes, keyboard
focus and screen-reader labels are built in.

Everything runs on the user's device: no server, no account, data in local
storage only. Voice uses the device's built-in speech by default, free and
offline-capable. A real ElevenLabs text-to-speech integration is included
and activates when the user supplies their own API key in Voice settings,
with automatic fallback to the device voice; no key ships in the repo and
the ElevenLabs path was not live-tested with a real key, so without a key
this entry stands on the overall Healthcare Accessibility track rather than
claiming sponsor-track usage it cannot prove.

The deterministic core is covered by 20 Node unit tests (safety check,
validation, status boundaries, spoken summary, doctor summary). Honest
limits: reminders speak only while the page is open, the safety word list
can miss problems, and taken marks record taps, not proof of swallowing.

## 30-second demo script

1. Press "Load sample data for a demo" (bottom of page).
2. Press "Hear my day" - the app speaks the medicine and appointment.
3. Press "Mark taken" on the due medicine.
4. In "How do you feel?", type or dictate "seene mein dard ho raha hai",
   press "Save note" - the emergency warning appears and is spoken.
5. Show the summary for family or doctor, then the bigger-text toggle.

## 2-5 minute video outline

- 0:00 Problem: missed doses, small text, accounts, no family record.
- 0:30 Load sample data, Hear my day, mark a medicine taken.
- 1:15 Add a medicine and an appointment live.
- 1:45 Symptom note by voice or typing, emergency safety check fires,
  explain deterministic check and no-diagnosis rule.
- 2:30 Call family button, doctor summary copy/download.
- 3:00 Accessibility: bigger text, high contrast, keyboard focus.
- 3:30 Privacy and honest limits: on-device data, page-open reminders,
  ElevenLabs optional key with device-voice fallback.
- 4:00 Tests (npm test, 20 passed) and closing line.

## Sponsor track statement (honest)

ElevenLabs integration code is present and real (text-to-speech endpoint,
xi-api-key header, multilingual model, automatic device-voice fallback),
but it needs a user-supplied API key to run live and was not live-tested
with a real key in this build. If a key is added and verified before the
deadline, enter the ElevenLabs sponsor track; otherwise submit to the
overall Healthcare Accessibility track only and keep this statement as is.
No Pika or Orkes technology is used, and none is claimed.
