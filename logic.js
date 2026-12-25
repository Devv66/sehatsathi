"use strict";
/*
 * SehatSathi core logic.
 * Pure, deterministic functions only. No network, no diagnosis.
 * Works in the browser (window.SehatLogic) and in Node for tests.
 */

var EMERGENCY_PHRASES = [
  "chest pain", "chest pressure", "heart attack",
  "cannot breathe", "can't breathe", "cant breathe", "difficulty breathing",
  "shortness of breath", "breathless",
  "unconscious", "fainted", "fainting", "passed out",
  "seizure", "fits", "convulsion",
  "severe bleeding", "bleeding heavily", "bleeding", "blood vomiting", "vomiting blood",
  "face drooping", "slurred speech", "one side weakness", "arm weakness",
  "suicidal", "kill myself", "want to die",
  "severe allergic", "throat swelling", "lips swelling",
  "high fever", "stiff neck",
  // Roman Urdu / common local phrasing, typed or spoken
  "seene mein dard", "seena dard", "sans nahi aa raha", "saans nahi",
  "behosh", "mirgi", "khoon beh raha", "khoon aa raha", "khoon nikal raha", "khoon ki ulti",
  "tez bukhar", "gardan akri",
  // Stroke, poisoning and self-harm wording, English and Roman Urdu.
  // "suicidal" alone missed the plain word "suicide"; "zeher kha liya"
  // (took poison) and stroke signs in Roman Urdu were missed entirely.
  "stroke", "suicide", "khudkushi", "zeher", "overdose", "zyada goliyan",
  "sans ruk", "saans ruk", "saans phool", "sans phool",
  "bol nahi pa", "munh terha", "ek taraf kamzori",
  "gala sooj", "hont neele"
];

var URGENT_PHRASES = [
  "vomiting", "ulti", "dizzy", "dizziness", "chakkar",
  "severe pain", "tez dard", "swelling", "sujan",
  "fever", "bukhar", "diarrhea", "dast",
  "not eating", "khana nahi kha", "very weak", "bohat kamzori",
  "fall", "gir gaya", "gir gayi", "injury", "chot",
  "seene mein jalan", "dil ghabra", "ghabrahat", "palpitations",
  "haddi toot", "aankhon ke samne andhera"
];

function normalizeText(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9\s']/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/*
 * Whole-word phrase matching. A plain substring search fired on
 * "benefits" (contains "fits"), "ultimately" (contains "ulti") and
 * "choti" (contains "chot"), which would frighten a user for nothing.
 * A match is also ignored when it is plainly negated, for example
 * "no chest pain", "seene mein dard nahi hai" or "bukhar nahi hai".
 * Negation is deliberately narrow: "chest pain nahi ruk raha"
 * (the pain is not stopping) still counts as an emergency, and
 * phrases that contain "nahi" themselves, such as
 * "sans nahi aa raha", still count. When in doubt it warns.
 */
var NEGATED_AFTER = [
  "nahi hai", "nahi hua", "nahi hui", "nahi ho raha", "nahi ho rahi",
  "not present", "is not there"
];

function isNegated(normalized, start, end) {
  var before = normalized.slice(0, start).trim().split(" ").slice(-1);
  for (var i = 0; i < before.length; i++) {
    if (before[i] === "no" || before[i] === "not" || before[i] === "never") return true;
  }
  var after = normalized.slice(end).trim();
  for (var j = 0; j < NEGATED_AFTER.length; j++) {
    if (after === NEGATED_AFTER[j] || after.indexOf(NEGATED_AFTER[j] + " ") === 0) return true;
  }
  return false;
}

function findPhrases(normalized, phrases) {
  var found = [];
  var padded = " " + normalized + " ";
  for (var i = 0; i < phrases.length; i++) {
    var needle = " " + phrases[i] + " ";
    var at = padded.indexOf(needle);
    while (at !== -1) {
      if (!isNegated(normalized, at, at + phrases[i].length)) {
        found.push(phrases[i]);
        break;
      }
      at = padded.indexOf(needle, at + 1);
    }
  }
  return found;
}

/*
 * Deterministic safety check on a symptom note.
 * Returns a level and plain advice. It never names a disease and
 * never replaces a doctor. Emergency wording always wins over urgent.
 */
function checkSymptomSafety(text) {
  var normalized = normalizeText(text);
  if (!normalized) {
    return {
      level: "empty",
      matched: [],
      advice: "No symptom note yet. Say or type how you feel, then save the note."
    };
  }
  var emergency = findPhrases(normalized, EMERGENCY_PHRASES);
  if (emergency.length > 0) {
    return {
      level: "emergency",
      matched: emergency,
      advice:
        "This note contains words that can mean an emergency. " +
        "Call your local emergency number now, or ask a family member or neighbour to take you to the nearest hospital. " +
        "Do not wait for this app. This app does not diagnose illness."
    };
  }
  var urgent = findPhrases(normalized, URGENT_PHRASES);
  if (urgent.length > 0) {
    return {
      level: "urgent",
      matched: urgent,
      advice:
        "This note contains words that should be checked by a doctor soon, today if possible. " +
        "Show this note to your doctor. This app does not diagnose illness."
    };
  }
  return {
    level: "note",
    matched: [],
    advice:
      "Note saved. No emergency words were found by the safety check, " +
      "but this check cannot rule out a serious problem. " +
      "If you feel worse, contact a doctor. This app does not diagnose illness."
  };
}

/*
 * The visible safety warning belongs to the note that produced it.
 * Once that note is deleted, the warning is stale and must clear
 * immediately instead of waiting for a page reload. Deleting a
 * different note leaves the warning in place.
 */
function shouldClearSafetyWarning(notes, warningNoteId) {
  if (!warningNoteId) return false;
  return !(notes || []).some(function (note) { return note.id === warningNoteId; });
}

function isValidTime(value) {
  return /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(String(value || ""));
}

function validateMedicine(input) {
  var errors = [];
  var name = String((input && input.name) || "").trim();
  var time = String((input && input.time) || "").trim();
  var dose = String((input && input.dose) || "").trim();
  if (name.length < 2) errors.push("Medicine name is required.");
  if (name.length > 80) errors.push("Medicine name is too long.");
  if (!isValidTime(time)) errors.push("A valid time is required, for example 08:00.");
  if (dose.length > 120) errors.push("Dose note is too long.");
  return { ok: errors.length === 0, errors: errors, value: { name: name, time: time, dose: dose } };
}

function isRealDate(date) {
  var parts = date.split("-");
  var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return d.getFullYear() === Number(parts[0]) &&
    d.getMonth() === Number(parts[1]) - 1 &&
    d.getDate() === Number(parts[2]);
}

function validateAppointment(input) {
  var errors = [];
  var title = String((input && input.title) || "").trim();
  var date = String((input && input.date) || "").trim();
  var time = String((input && input.time) || "").trim();
  if (title.length < 2) errors.push("Appointment name is required, for example Doctor visit.");
  if (title.length > 120) errors.push("Appointment name is too long.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !isRealDate(date)) {
    errors.push("A valid date is required.");
  }
  if (time && !isValidTime(time)) errors.push("Appointment time is not valid.");
  return { ok: errors.length === 0, errors: errors, value: { title: title, date: date, time: time } };
}

function minutesOfDay(time) {
  var parts = String(time).split(":");
  return Number(parts[0]) * 60 + Number(parts[1]);
}

/*
 * Medicine status for "today" at a given clock time.
 * taken: already marked taken today.
 * due: within the last 60 minutes and not taken.
 * overdue: more than 60 minutes past and not taken.
 * upcoming: still ahead today.
 */
function medicineStatus(medicine, nowTime, takenToday) {
  if (takenToday) return "taken";
  var diff = minutesOfDay(nowTime) - minutesOfDay(medicine.time);
  if (diff < 0) return "upcoming";
  if (diff <= 60) return "due";
  return "overdue";
}

function sortMedicines(list) {
  return list.slice().sort(function (a, b) {
    return minutesOfDay(a.time) - minutesOfDay(b.time) || a.name.localeCompare(b.name);
  });
}

function sortAppointments(list) {
  return list.slice().sort(function (a, b) {
    var ka = a.date + " " + (a.time || "23:59");
    var kb = b.date + " " + (b.time || "23:59");
    return ka < kb ? -1 : ka > kb ? 1 : a.title.localeCompare(b.title);
  });
}

function nextMedicine(list, nowTime, takenIds) {
  var sorted = sortMedicines(list);
  for (var i = 0; i < sorted.length; i++) {
    var status = medicineStatus(sorted[i], nowTime, takenIds.indexOf(sorted[i].id) !== -1);
    if (status === "due" || status === "overdue" || status === "upcoming") {
      return { medicine: sorted[i], status: status };
    }
  }
  return null;
}

function spokenSummary(state, nowTime) {
  var lines = [];
  var next = nextMedicine(state.medicines, nowTime, state.takenIds);
  if (!state.medicines.length) {
    lines.push("You have no medicine reminders yet.");
  } else if (!next) {
    lines.push("All of today's medicines are marked as taken. Well done.");
  } else if (next.status === "overdue") {
    lines.push("Overdue medicine: " + next.medicine.name + ", due at " + next.medicine.time + ".");
  } else if (next.status === "due") {
    lines.push("Medicine due now: " + next.medicine.name + " at " + next.medicine.time + ".");
  } else {
    lines.push("Next medicine: " + next.medicine.name + " at " + next.medicine.time + ".");
  }
  if (next && next.medicine.dose) lines.push("Dose note: " + next.medicine.dose + ".");
  if (next && (next.status === "overdue" || next.status === "due")) {
    var waiting = state.medicines.filter(function (m) {
      var st = medicineStatus(m, nowTime, state.takenIds.indexOf(m.id) !== -1);
      return st === "overdue" || st === "due";
    }).length;
    if (waiting > 1) {
      lines.push(waiting + " medicines are waiting to be marked taken in total.");
    }
  }
  var upcoming = sortAppointments(state.appointments).filter(function (a) {
    return a.date >= state.today;
  });
  if (upcoming.length) {
    var first = upcoming[0];
    lines.push("Next appointment: " + first.title + " on " + first.date + (first.time ? " at " + first.time : "") + ".");
  } else {
    lines.push("You have no upcoming appointments saved.");
  }
  return lines.join(" ");
}

/*
 * Count of "taken" marks recorded in the last 7 days including today.
 * This counts marks the user made in the app. It does not prove a
 * medicine was swallowed, and medicines added recently lower the
 * possible total, so the summary words it as recorded marks only.
 */
function takenMarksLast7Days(takenByDate, today) {
  var total = 0;
  var base = new Date(today + "T12:00:00");
  for (var i = 0; i < 7; i++) {
    var d = new Date(base.getTime() - i * 24 * 60 * 60 * 1000);
    var key = d.getFullYear() + "-" +
      String(d.getMonth() + 1).padStart(2, "0") + "-" +
      String(d.getDate()).padStart(2, "0");
    var marks = (takenByDate && takenByDate[key]) || [];
    total += marks.length;
  }
  return total;
}

/* Plain-text summary a family member or doctor can read. No diagnosis. */
function doctorSummary(state) {
  var out = [];
  out.push("SehatSathi summary");
  out.push("Date: " + state.today);
  out.push("");
  out.push("Medicines:");
  if (!state.medicines.length) out.push("- None saved.");
  sortMedicines(state.medicines).forEach(function (m) {
    var taken = state.takenIds.indexOf(m.id) !== -1 ? "taken today" : "not marked taken today";
    out.push("- " + m.time + "  " + m.name + (m.dose ? "  (" + m.dose + ")" : "") + "  - " + taken);
  });
  out.push("");
  out.push("Appointments:");
  if (!state.appointments.length) out.push("- None saved.");
  sortAppointments(state.appointments).forEach(function (a) {
    out.push("- " + a.date + (a.time ? " " + a.time : "") + "  " + a.title);
  });
  out.push("");
  out.push("Symptom notes (user's own words, not a diagnosis):");
  if (!state.notes.length) out.push("- None saved.");
  state.notes.forEach(function (n) {
    out.push("- " + n.date + "  [" + n.level + "]  " + n.text);
  });
  if (state.takenByDate) {
    out.push("");
    out.push("Taken marks recorded in this app, last 7 days: " +
      takenMarksLast7Days(state.takenByDate, state.today) +
      " (marks made by the user; not proof a medicine was swallowed).");
  }
  out.push("");
  out.push("Generated on the user's own device. This summary does not diagnose illness.");
  return out.join("\n");
}


/*
 * Family phone number, validated deterministically before it is saved.
 * Accepts local Pakistani mobile format (03xx xxxxxxx) and international
 * format (+92... or any +country number). Returns the cleaned number for
 * tel: links and the digits-only international form WhatsApp needs, or
 * null when the input cannot be a real phone number.
 */
function normalizePhone(input) {
  var raw = String(input || "").replace(/[\s\-()]/g, "");
  if (!/^\+?\d+$/.test(raw)) return null;
  var digits = raw.replace("+", "");
  if (digits.length < 10 || digits.length > 15) return null;
  var intl = digits;
  if (raw.charAt(0) !== "+" && digits.charAt(0) === "0") intl = "92" + digits.slice(1);
  if (intl.length < 10 || intl.length > 15) return null;
  return { tel: raw.charAt(0) === "+" ? "+" + digits : digits, whatsapp: intl };
}

/* WhatsApp deep link to the saved family number, or null if invalid.
 * The message is only sent if the user taps the link and confirms in
 * WhatsApp; the app itself sends nothing. */
function whatsappLink(input, message) {
  var phone = normalizePhone(input);
  if (!phone) return null;
  return "https://wa.me/" + phone.whatsapp +
    "?text=" + encodeURIComponent(String(message || ""));
}

var api = {
  EMERGENCY_PHRASES: EMERGENCY_PHRASES,
  URGENT_PHRASES: URGENT_PHRASES,
  normalizeText: normalizeText,
  checkSymptomSafety: checkSymptomSafety,
  shouldClearSafetyWarning: shouldClearSafetyWarning,
  isValidTime: isValidTime,
  validateMedicine: validateMedicine,
  validateAppointment: validateAppointment,
  medicineStatus: medicineStatus,
  sortMedicines: sortMedicines,
  sortAppointments: sortAppointments,
  nextMedicine: nextMedicine,
  spokenSummary: spokenSummary,
  takenMarksLast7Days: takenMarksLast7Days,
  doctorSummary: doctorSummary,
  normalizePhone: normalizePhone,
  whatsappLink: whatsappLink
};

if (typeof module !== "undefined" && module.exports) module.exports = api;
if (typeof window !== "undefined") window.SehatLogic = api;
