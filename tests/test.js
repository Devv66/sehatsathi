"use strict";
var assert = require("assert");
var L = require("../logic.js");

var passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log("PASS " + name);
}

/* Safety check: emergency wins, no diagnosis wording */
test("emergency phrase detected", function () {
  var r = L.checkSymptomSafety("I have chest pain since one hour");
  assert.strictEqual(r.level, "emergency");
  assert.ok(r.advice.indexOf("emergency") !== -1);
});
test("roman urdu emergency phrase detected", function () {
  assert.strictEqual(L.checkSymptomSafety("seene mein dard ho raha hai").level, "emergency");
  assert.strictEqual(L.checkSymptomSafety("sans nahi aa raha").level, "emergency");
});
test("emergency beats urgent when both present", function () {
  var r = L.checkSymptomSafety("fever and chest pain");
  assert.strictEqual(r.level, "emergency");
});
test("urgent phrase detected", function () {
  assert.strictEqual(L.checkSymptomSafety("vomiting since morning").level, "urgent");
  assert.strictEqual(L.checkSymptomSafety("tez bukhar hai").level, "emergency"); // high fever phrase list
});
test("plain note stays note level", function () {
  assert.strictEqual(L.checkSymptomSafety("mild headache, rested at home").level, "note");
});
test("empty note handled", function () {
  assert.strictEqual(L.checkSymptomSafety("   ").level, "empty");
  assert.strictEqual(L.checkSymptomSafety(null).level, "empty");
});
test("advice never claims a diagnosis", function () {
  ["chest pain", "vomiting", "headache"].forEach(function (t) {
    var advice = L.checkSymptomSafety(t).advice.toLowerCase();
    assert.ok(advice.indexOf("does not diagnose") !== -1, t);
    assert.ok(advice.indexOf("you have") === -1, t);
  });
});
test("case and punctuation do not break matching", function () {
  assert.strictEqual(L.checkSymptomSafety("CHEST PAIN!!!").level, "emergency");
});

/* Validation */
test("medicine validation accepts good input", function () {
  var r = L.validateMedicine({ name: " Metformin ", time: "08:00", dose: "after food" });
  assert.ok(r.ok);
  assert.strictEqual(r.value.name, "Metformin");
});
test("medicine validation rejects bad input", function () {
  assert.ok(!L.validateMedicine({ name: "", time: "08:00" }).ok);
  assert.ok(!L.validateMedicine({ name: "X", time: "25:99" }).ok);
  assert.ok(!L.validateMedicine({ name: "Metformin", time: "" }).ok);
  assert.ok(!L.validateMedicine(null).ok);
});
test("appointment validation", function () {
  assert.ok(L.validateAppointment({ title: "Doctor visit", date: "2026-12-30", time: "11:00" }).ok);
  assert.ok(L.validateAppointment({ title: "Doctor visit", date: "2026-12-30", time: "" }).ok);
  assert.ok(!L.validateAppointment({ title: "", date: "2026-12-30" }).ok);
  assert.ok(!L.validateAppointment({ title: "Doctor", date: "30-12-2026" }).ok);
});

/* Medicine status boundaries */
test("medicine status boundaries", function () {
  var med = { id: "a", name: "A", time: "08:00" };
  assert.strictEqual(L.medicineStatus(med, "07:59", false), "upcoming");
  assert.strictEqual(L.medicineStatus(med, "08:00", false), "due");
  assert.strictEqual(L.medicineStatus(med, "09:00", false), "due");
  assert.strictEqual(L.medicineStatus(med, "09:01", false), "overdue");
  assert.strictEqual(L.medicineStatus(med, "09:01", true), "taken");
});

/* Sorting and next medicine */
test("medicines sort by time", function () {
  var sorted = L.sortMedicines([
    { id: "b", name: "B", time: "21:00" },
    { id: "a", name: "A", time: "08:00" }
  ]);
  assert.strictEqual(sorted[0].id, "a");
});
test("next medicine skips taken", function () {
  var meds = [
    { id: "a", name: "Morning", time: "08:00" },
    { id: "b", name: "Night", time: "21:00" }
  ];
  var next = L.nextMedicine(meds, "10:00", ["a"]);
  assert.strictEqual(next.medicine.id, "b");
  assert.strictEqual(next.status, "upcoming");
  assert.strictEqual(L.nextMedicine(meds, "22:00", ["a", "b"]), null);
});

/* Spoken summary */
test("spoken summary covers overdue and appointment", function () {
  var text = L.spokenSummary({
    medicines: [{ id: "a", name: "Metformin", time: "08:00", dose: "after breakfast" }],
    appointments: [{ id: "x", title: "Doctor visit", date: "2026-12-30", time: "11:00" }],
    takenIds: [],
    today: "2026-12-24"
  }, "10:30");
  assert.ok(text.indexOf("Overdue medicine: Metformin") !== -1);
  assert.ok(text.indexOf("Doctor visit") !== -1);
});
test("spoken summary empty state is honest", function () {
  var text = L.spokenSummary({ medicines: [], appointments: [], takenIds: [], today: "2026-12-24" }, "10:00");
  assert.ok(text.indexOf("no medicine reminders") !== -1);
  assert.ok(text.indexOf("no upcoming appointments") !== -1);
});
test("past appointments are not announced as next", function () {
  var text = L.spokenSummary({
    medicines: [],
    appointments: [{ id: "x", title: "Old visit", date: "2026-12-20", time: "11:00" }],
    takenIds: [],
    today: "2026-12-24"
  }, "10:00");
  assert.ok(text.indexOf("Old visit") === -1);
});

/* Doctor summary */
test("doctor summary contains all sections and no diagnosis claim", function () {
  var text = L.doctorSummary({
    medicines: [{ id: "a", name: "Metformin", time: "08:00", dose: "after breakfast" }],
    appointments: [{ id: "x", title: "Doctor visit", date: "2026-12-30", time: "11:00" }],
    notes: [{ date: "2026-12-24", text: "headache since morning", level: "note" }],
    takenIds: ["a"],
    today: "2026-12-24"
  });
  assert.ok(text.indexOf("Metformin") !== -1);
  assert.ok(text.indexOf("taken today") !== -1);
  assert.ok(text.indexOf("headache since morning") !== -1);
  assert.ok(text.indexOf("does not diagnose") !== -1);
});

test("taken marks counted for last 7 days only", function () {
  var takenByDate = {
    "2026-12-24": ["a", "b"],
    "2026-12-18": ["a"],
    "2026-12-17": ["a", "b", "c"]
  };
  assert.strictEqual(L.takenMarksLast7Days(takenByDate, "2026-12-24"), 3);
  assert.strictEqual(L.takenMarksLast7Days(null, "2026-12-24"), 0);
});
test("doctor summary words adherence as recorded marks", function () {
  var text = L.doctorSummary({
    medicines: [], appointments: [], notes: [], takenIds: [],
    takenByDate: { "2026-12-24": ["a"] }, today: "2026-12-24"
  });
  assert.ok(text.indexOf("not proof a medicine was swallowed") !== -1);
});

/* MRI6 regression tests: false alarms, negation, real dates, waiting count */
test("substring lookalikes do not trigger the safety check", function () {
  assert.strictEqual(L.checkSymptomSafety("the benefits of walking are good").level, "note");
  assert.strictEqual(L.checkSymptomSafety("ultimately I feel fine today").level, "note");
  assert.strictEqual(L.checkSymptomSafety("choti si thakan hai").level, "note");
  assert.strictEqual(L.checkSymptomSafety("waterfall dekhne gaya tha").level, "note");
});
test("plainly negated symptoms do not trigger, dangerous negation still does", function () {
  assert.strictEqual(L.checkSymptomSafety("no chest pain, feeling fine").level, "note");
  assert.strictEqual(L.checkSymptomSafety("seene mein dard nahi hai, theek hun").level, "note");
  assert.strictEqual(L.checkSymptomSafety("bukhar nahi hai").level, "note");
  assert.strictEqual(L.checkSymptomSafety("chest pain nahi ruk raha").level, "emergency");
  assert.strictEqual(L.checkSymptomSafety("not feeling well and chest pain hai").level, "emergency");
  assert.strictEqual(L.checkSymptomSafety("sans nahi aa raha").level, "emergency");
});
test("impossible appointment dates are rejected", function () {
  assert.ok(!L.validateAppointment({ title: "Doctor", date: "2026-02-31" }).ok);
  assert.ok(!L.validateAppointment({ title: "Doctor", date: "2026-13-01" }).ok);
  assert.ok(L.validateAppointment({ title: "Doctor", date: "2028-02-29" }).ok);
});
test("spoken summary counts all waiting medicines", function () {
  var text = L.spokenSummary({
    medicines: [
      { id: "a", name: "Metformin", time: "08:00", dose: "" },
      { id: "b", name: "Aspirin", time: "09:00", dose: "" }
    ],
    appointments: [], takenIds: [], today: "2026-12-24"
  }, "12:00");
  assert.ok(text.indexOf("2 medicines are waiting") !== -1);
});

test("deleting the warning note clears its emergency warning without reload", function () {
  var fs = require("fs");
  var path = require("path");
  var remaining = [{ id: "other", level: "note" }];
  assert.strictEqual(L.shouldClearSafetyWarning(remaining, "emergency-note"), true);
  assert.strictEqual(L.shouldClearSafetyWarning(
    remaining.concat([{ id: "emergency-note", level: "emergency" }]), "emergency-note"), false);
  assert.strictEqual(L.shouldClearSafetyWarning(remaining, null), false);
  var app = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  assert.ok(app.indexOf("shouldClearSafetyWarning(state.notes, safetyWarningNoteId)") !== -1);
  assert.ok(app.indexOf("clearSafetyWarning();") !== -1);
});

test("family phone validation accepts local and international, rejects junk", function () {
  assert.strictEqual(L.normalizePhone("0300 1234567").whatsapp, "923001234567");
  assert.strictEqual(L.normalizePhone("+92 300 1234567").tel, "+923001234567");
  assert.strictEqual(L.normalizePhone("12345"), null);
  assert.strictEqual(L.normalizePhone("call me maybe"), null);
  assert.strictEqual(L.normalizePhone(""), null);
});
test("whatsapp emergency link targets the saved family number", function () {
  var link = L.whatsappLink("0300 1234567", "I need help");
  assert.strictEqual(link, "https://wa.me/923001234567?text=I%20need%20help");
  assert.strictEqual(L.whatsappLink("123", "help"), null);
});
test("bleeding and palpitation variants are not missed", function () {
  assert.strictEqual(L.checkSymptomSafety("khoon aa raha hai").level, "emergency");
  assert.strictEqual(L.checkSymptomSafety("bleeding from the cut").level, "emergency");
  assert.strictEqual(L.checkSymptomSafety("dil ghabra raha hai").level, "urgent");
  assert.strictEqual(L.checkSymptomSafety("seene mein jalan hai").level, "urgent");
});

test("stroke, poisoning and self-harm wording is emergency, not a plain note", function () {
  assert.strictEqual(L.checkSymptomSafety("stroke ho gaya hai").level, "emergency");
  assert.strictEqual(L.checkSymptomSafety("zeher kha liya hai").level, "emergency");
  assert.strictEqual(L.checkSymptomSafety("suicide ka khayal aa raha hai").level, "emergency");
  assert.strictEqual(L.checkSymptomSafety("khudkushi karne ko dil kar raha hai").level, "emergency");
  assert.strictEqual(L.checkSymptomSafety("zyada goliyan kha li hain").level, "emergency");
  assert.strictEqual(L.checkSymptomSafety("munh terha ho gaya hai").level, "emergency");
  assert.strictEqual(L.checkSymptomSafety("bol nahi pa raha").level, "emergency");
  assert.strictEqual(L.checkSymptomSafety("saans phool raha hai").level, "emergency");
  assert.strictEqual(L.checkSymptomSafety("gala sooj gaya hai").level, "emergency");
});
test("broken bone and darkening vision are urgent", function () {
  assert.strictEqual(L.checkSymptomSafety("gir gaya haddi toot gayi").level, "urgent");
  assert.strictEqual(L.checkSymptomSafety("aankhon ke samne andhera aa raha hai").level, "urgent");
  assert.strictEqual(L.checkSymptomSafety("aaj theek feel ho raha hai").level, "note");
});

console.log("\n" + passed + " tests passed.");
