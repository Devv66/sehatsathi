"use strict";
(function () {
  var L = window.SehatLogic;
  var STORE_KEY = "sehatsathi-v1";
  var KEY_STORE = "sehatsathi-elevenlabs-key";
  // Default ElevenLabs voice id (a public preset voice). Only used if the
  // user supplies their own API key in Voice settings.
  var ELEVEN_VOICE_ID = "21m00Tcm4TlvDq8ikWAM";
  var ELEVEN_MODEL = "eleven_multilingual_v2";

  function todayString() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + day;
  }
  function nowTimeString() {
    var d = new Date();
    return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  }
  function uid() {
    return "id-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  var state = { medicines: [], appointments: [], notes: [], takenByDate: {} };
  try {
    var raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        state = {
          medicines: Array.isArray(parsed.medicines) ? parsed.medicines : [],
          appointments: Array.isArray(parsed.appointments) ? parsed.appointments : [],
          notes: Array.isArray(parsed.notes) ? parsed.notes : [],
          takenByDate: (parsed.takenByDate && typeof parsed.takenByDate === "object")
            ? parsed.takenByDate : {}
        };
      }
    }
  } catch (e) { /* corrupted storage: start empty rather than crash */ }

  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* storage full or blocked */ }
  }
  function takenIds() {
    return state.takenByDate[todayString()] || [];
  }
  function logicState() {
    return {
      medicines: state.medicines,
      appointments: state.appointments,
      notes: state.notes,
      takenIds: takenIds(),
      takenByDate: state.takenByDate,
      today: todayString()
    };
  }

  var els = {};
  ["todayLine", "voiceStatus", "medicineList", "appointmentList", "noteList",
   "medicineError", "appointmentError", "safetyBox", "summaryPreview",
   "summaryStatus", "keyStatus", "noteText", "dictateBtn",
   "dashClock", "dashDate", "ringFg", "ringBig", "ringSmall", "ringText",
   "statTaken", "statTakenBar", "statNextAppt", "statNotes", "statSafety",
   "doseTimeline", "voiceWave"].forEach(function (id) {
    els[id] = document.getElementById(id);
  });

  function esc(text) {
    return String(text).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function setWave(on) {
    if (els.voiceWave) els.voiceWave.className = "voice-wave" + (on ? " on" : "");
  }

  /* ---------- Voice out: ElevenLabs if the user gave a key, else device voice ---------- */
  var currentAudio = null;

  function speakWithDevice(text, statusText) {
    if (!("speechSynthesis" in window)) {
      els.voiceStatus.textContent = "This browser has no built-in voice. The text is shown on screen instead.";
      return;
    }
    window.speechSynthesis.cancel();
    var utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.92;
    utterance.onstart = function () { setWave(true); };
    utterance.onend = function () { setWave(false); };
    utterance.onerror = function () { setWave(false); };
    setWave(true);
    window.speechSynthesis.speak(utterance);
    els.voiceStatus.textContent = statusText || "Speaking with the device voice.";
  }

  function speak(text) {
    var key = "";
    try { key = localStorage.getItem(KEY_STORE) || ""; } catch (e) { key = ""; }
    if (!key) { speakWithDevice(text); return; }
    els.voiceStatus.textContent = "Speaking with ElevenLabs voice.";
    fetch("https://api.elevenlabs.io/v1/text-to-speech/" + ELEVEN_VOICE_ID, {
      method: "POST",
      headers: { "Content-Type": "application/json", "xi-api-key": key },
      body: JSON.stringify({ text: text, model_id: ELEVEN_MODEL })
    }).then(function (res) {
      if (!res.ok) throw new Error("ElevenLabs returned " + res.status);
      return res.blob();
    }).then(function (blob) {
      if (currentAudio) { currentAudio.pause(); }
      currentAudio = new Audio(URL.createObjectURL(blob));
      currentAudio.onended = function () { setWave(false); };
      setWave(true);
      currentAudio.play();
    }).catch(function () {
      speakWithDevice(text,
        "ElevenLabs voice failed. Using the device voice instead. Check the key in Voice settings.");
    });
  }

  function stopSpeaking() {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    if (currentAudio) { currentAudio.pause(); currentAudio = null; }
    setWave(false);
    els.voiceStatus.textContent = "Speaking stopped.";
  }

  /* ---------- Rendering ---------- */
  function render() {
    var ls = logicState();
    var summary = L.spokenSummary(ls, nowTimeString());
    els.todayLine.textContent = summary;

    var now = nowTimeString();
    var taken = takenIds();
    if (!state.medicines.length) {
      els.medicineList.innerHTML = '<li class="empty">No medicines yet. Add your first medicine above.</li>';
    } else {
      els.medicineList.innerHTML = L.sortMedicines(state.medicines).map(function (m) {
        var status = L.medicineStatus(m, now, taken.indexOf(m.id) !== -1);
        var label = { taken: "Taken", due: "Due now", overdue: "Overdue", upcoming: "Later today" }[status];
        var action = status === "taken"
          ? '<button type="button" data-untake="' + m.id + '">Undo taken</button>'
          : '<button type="button" class="primary" data-take="' + m.id + '">Mark taken</button>';
        return "<li><div class=\"item-main\"><span class=\"time-chip\">" + esc(m.time) + "</span>" +
          "<span class=\"item-title\">" + esc(m.name) +
          "</span><span class=\"badge " + status + "\">" + label + "</span>" +
          (m.dose ? '<div class="item-sub">' + esc(m.dose) + "</div>" : "") +
          '</div><div class="item-actions">' + action +
          '<button type="button" data-del-med="' + m.id + '">Delete</button></div></li>';
      }).join("");
    }

    if (!state.appointments.length) {
      els.appointmentList.innerHTML = '<li class="empty">No appointments yet.</li>';
    } else {
      els.appointmentList.innerHTML = L.sortAppointments(state.appointments).map(function (a) {
        var past = a.date < ls.today;
        return "<li><div class=\"item-main\"><span class=\"item-title\">" + esc(a.title) + "</span>" +
          (past ? '<span class="badge">Past</span>' : "") +
          '<div class="item-sub">' + esc(a.date) + (a.time ? " at " + esc(a.time) : "") + "</div></div>" +
          '<div class="item-actions"><button type="button" data-del-appt="' + a.id + '">Delete</button></div></li>';
      }).join("");
    }

    if (!state.notes.length) {
      els.noteList.innerHTML = '<li class="empty">No symptom notes yet.</li>';
    } else {
      els.noteList.innerHTML = state.notes.slice().reverse().map(function (n) {
        return "<li><div class=\"item-main\"><span class=\"item-title\">" + esc(n.date) + "</span>" +
          '<span class="badge ' + (n.level === "emergency" || n.level === "urgent" ? "overdue" : "") + '">' + esc(n.level) + "</span>" +
          '<div class="item-sub">' + esc(n.text) + "</div></div>" +
          '<div class="item-actions"><button type="button" data-del-note="' + n.id + '">Delete</button></div></li>';
      }).join("");
    }

    els.summaryPreview.textContent = L.doctorSummary(ls);
    renderDayBoard();
    renderDashboard();
  }


  /* ---------- Day board: live clock, progress and 7-day marks ---------- */
  var weekSignature = "";
  function minutesOf(time) {
    var parts = String(time || "0:0").split(":");
    return Number(parts[0]) * 60 + Number(parts[1] || 0);
  }
  function renderDayBoard() {
    if (!document.getElementById("weekChart")) return;
    var now = new Date();
    var days = [];
    for (var i = 6; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      var key = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") +
        "-" + String(d.getDate()).padStart(2, "0");
      days.push({
        label: d.toLocaleDateString("en-GB", { weekday: "short" }),
        count: (state.takenByDate[key] || []).length,
        today: i === 0
      });
    }
    var signature = days.map(function (d) { return d.count; }).join(",");
    if (signature !== weekSignature) {
      weekSignature = signature;
      var max = Math.max.apply(null, days.map(function (d) { return d.count; }).concat([1]));
      document.getElementById("weekChart").innerHTML = days.map(function (d) {
        return '<div class="week-col' + (d.today ? " is-today" : "") + '">' +
          '<span class="week-count">' + d.count + "</span>" +
          '<span class="week-bar-wrap"><span class="week-bar" style="height:' +
          Math.max(6, Math.round(d.count / max * 100)) + '%"></span></span>' +
          '<span class="week-day">' + (d.today ? "Today" : d.label) + "</span></div>";
      }).join("");
    }
  }


  /* ---------- Care dashboard: live clock, next-dose ring, stats, timeline ---------- */
  var RING_C = 364.4;
  function renderDashboard() {
    if (!els.dashClock) return;
    var nowDate = new Date();
    els.dashClock.textContent =
      String(nowDate.getHours()).padStart(2, "0") + ":" +
      String(nowDate.getMinutes()).padStart(2, "0");
    els.dashDate.textContent = nowDate.toLocaleDateString(undefined,
      { weekday: "long", day: "numeric", month: "long", year: "numeric" });

    var now = nowTimeString();
    var taken = takenIds();
    var meds = L.sortMedicines(state.medicines);
    var takenCount = meds.filter(function (m) { return taken.indexOf(m.id) !== -1; }).length;
    els.statTaken.textContent = takenCount + " of " + meds.length;
    els.statTakenBar.style.width = meds.length
      ? Math.round((takenCount / meds.length) * 100) + "%" : "0%";
    els.statNotes.textContent = String(state.notes.length);
    els.statSafety.textContent = state.notes.some(function (n) { return n.level === "emergency"; })
      ? "Emergency note saved. Get human help."
      : "On, on this device";

    var upcoming = L.sortAppointments(state.appointments).filter(function (x) {
      return x.date >= todayString();
    });
    els.statNextAppt.textContent = upcoming.length
      ? upcoming[0].title + " - " + upcoming[0].date +
        (upcoming[0].time ? " at " + upcoming[0].time : "")
      : "None coming up";

    var waiting = meds.filter(function (m) { return taken.indexOf(m.id) === -1; });
    if (!meds.length) {
      els.ringBig.textContent = "--";
      els.ringSmall.textContent = "next dose";
      els.ringText.textContent = "No medicines yet. Add one in Step 2.";
      els.ringFg.style.strokeDashoffset = String(RING_C);
      els.ringFg.setAttribute("class", "ring-fg");
    } else if (!waiting.length) {
      els.ringBig.textContent = "Done";
      els.ringSmall.textContent = "all doses taken";
      els.ringText.textContent = "Every medicine for today is marked taken. Well done.";
      els.ringFg.style.strokeDashoffset = "0";
      els.ringFg.setAttribute("class", "ring-fg done");
    } else {
      var next = waiting[0];
      var diff = minutesOf(next.time) - minutesOf(now);
      var status = L.medicineStatus(next, now, false);
      if (diff < 0 || status === "overdue") {
        els.ringBig.textContent = Math.abs(diff) + " min";
        els.ringSmall.textContent = "overdue";
        els.ringText.textContent = next.name + " was due at " + next.time +
          (next.dose ? ", " + next.dose : "") + ".";
        els.ringFg.style.strokeDashoffset = "0";
        els.ringFg.setAttribute("class", "ring-fg overdue");
      } else if (diff === 0 || status === "due") {
        els.ringBig.textContent = "Now";
        els.ringSmall.textContent = "dose time";
        els.ringText.textContent = next.name + " is due now" +
          (next.dose ? ", " + next.dose : "") + ".";
        els.ringFg.style.strokeDashoffset = "0";
        els.ringFg.setAttribute("class", "ring-fg overdue");
      } else {
        els.ringBig.textContent = diff >= 60
          ? Math.floor(diff / 60) + "h " + (diff % 60) + "m"
          : diff + " min";
        els.ringSmall.textContent = "until next dose";
        els.ringText.textContent = next.name + " at " + next.time +
          (next.dose ? ", " + next.dose : "") + ".";
        var fraction = Math.max(0, Math.min(1, 1 - diff / 720));
        els.ringFg.style.strokeDashoffset = String(RING_C * (1 - fraction));
        els.ringFg.setAttribute("class", "ring-fg");
      }
    }

    if (!meds.length) {
      els.doseTimeline.innerHTML =
        '<li class="dose-empty">No doses today yet. Your medicines will appear here as a timeline.</li>';
    } else {
      els.doseTimeline.innerHTML = meds.map(function (m) {
        var st = L.medicineStatus(m, now, taken.indexOf(m.id) !== -1);
        var word = { taken: "Taken", due: "Due now", overdue: "Overdue", upcoming: "Later" }[st];
        return '<li class="dose-' + st + '"><span class="dose-dot" aria-hidden="true"></span>' +
          '<span class="dose-time">' + esc(m.time) + "</span>" +
          '<span class="dose-name">' + esc(m.name) +
          (m.dose ? " - " + esc(m.dose) : "") + "</span>" +
          '<span class="dose-state">' + word + "</span></li>";
      }).join("");
    }
  }
  // One-second tick updates only dashboard text, never focus or inputs.
  setInterval(renderDashboard, 1000);

  /* ---------- Forms ---------- */
  document.getElementById("medicineForm").addEventListener("submit", function (event) {
    event.preventDefault();
    var result = L.validateMedicine({
      name: document.getElementById("medName").value,
      time: document.getElementById("medTime").value,
      dose: document.getElementById("medDose").value
    });
    if (!result.ok) { els.medicineError.textContent = result.errors.join(" "); return; }
    var duplicate = state.medicines.some(function (m) {
      return m.time === result.value.time &&
        m.name.toLowerCase() === result.value.name.toLowerCase();
    });
    if (duplicate) {
      els.medicineError.textContent = "That medicine is already saved at that time.";
      return;
    }
    els.medicineError.textContent = "";
    state.medicines.push({ id: uid(), name: result.value.name, time: result.value.time, dose: result.value.dose });
    save(); render();
    document.getElementById("medName").value = "";
    document.getElementById("medDose").value = "";
    speak("Medicine added: " + result.value.name + " at " + result.value.time + ".");
  });

  document.getElementById("appointmentForm").addEventListener("submit", function (event) {
    event.preventDefault();
    var result = L.validateAppointment({
      title: document.getElementById("apptTitle").value,
      date: document.getElementById("apptDate").value,
      time: document.getElementById("apptTime").value
    });
    if (!result.ok) { els.appointmentError.textContent = result.errors.join(" "); return; }
    els.appointmentError.textContent = "";
    state.appointments.push({ id: uid(), title: result.value.title, date: result.value.date, time: result.value.time });
    save(); render();
    document.getElementById("apptTitle").value = "";
    speak("Appointment added: " + result.value.title + " on " + result.value.date + ".");
  });

  /* ---------- Symptom note + deterministic safety check ---------- */
  var safetyWarningNoteId = null;
  function clearSafetyWarning() {
    safetyWarningNoteId = null;
    els.safetyBox.hidden = true;
    els.safetyBox.className = "safety";
    els.safetyBox.textContent = "";
  }
  function saveNote() {
    var text = els.noteText.value.trim();
    var check = L.checkSymptomSafety(text);
    var note = check.level === "empty" ? null
      : { id: uid(), date: todayString(), text: text, level: check.level };
    safetyWarningNoteId = note ? note.id : null;
    els.safetyBox.hidden = false;
    els.safetyBox.className = "safety" + (check.level === "emergency" ? " emergency" : "");
    els.safetyBox.textContent = check.advice;
    if (check.level === "emergency" || check.level === "urgent") {
      var family = "";
      try { family = localStorage.getItem("sehatsathi-family-number") || ""; } catch (e) { family = ""; }
      var wa = L.whatsappLink(family,
        "I need help. My note in SehatSathi: " + text);
      if (wa) {
        var link = document.createElement("a");
        link.href = wa;
        link.target = "_blank";
        link.rel = "noopener";
        link.className = "safety-wa";
        link.textContent = "Message family on WhatsApp";
        els.safetyBox.appendChild(document.createElement("br"));
        els.safetyBox.appendChild(link);
      }
    }
    if (!note) return;
    state.notes.push(note);
    save(); render();
    els.noteText.value = "";
    speak(check.advice);
  }
  document.getElementById("saveNoteBtn").addEventListener("click", saveNote);

  /* ---------- Voice in: browser speech recognition, typing always works ---------- */
  var Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    els.dictateBtn.textContent = "Speak note (not supported in this browser, please type)";
    els.dictateBtn.disabled = true;
  } else {
    els.dictateBtn.addEventListener("click", function () {
      var rec = new Recognition();
      rec.lang = "en-US";
      rec.interimResults = false;
      els.voiceStatus.textContent = "Listening. Please speak now.";
      rec.onresult = function (event) {
        var transcript = event.results[0][0].transcript;
        els.noteText.value = (els.noteText.value + " " + transcript).trim();
        els.voiceStatus.textContent = "Heard: " + transcript + ". Press Save note when ready.";
      };
      rec.onerror = function () {
        els.voiceStatus.textContent = "Could not hear clearly. Please type the note, or try speaking again.";
      };
      rec.start();
    });
  }

  /* ---------- List actions (event delegation) ---------- */
  document.addEventListener("click", function (event) {
    var t = event.target;
    if (!(t instanceof HTMLElement)) return;
    var today = todayString();
    if (t.dataset.take) {
      if (!state.takenByDate[today]) state.takenByDate[today] = [];
      if (state.takenByDate[today].indexOf(t.dataset.take) === -1) state.takenByDate[today].push(t.dataset.take);
      save(); render(); speak("Marked as taken. Well done.");
    } else if (t.dataset.untake) {
      state.takenByDate[today] = takenIds().filter(function (id) { return id !== t.dataset.untake; });
      save(); render();
    } else if (t.dataset.delMed) {
      state.medicines = state.medicines.filter(function (m) { return m.id !== t.dataset.delMed; });
      Object.keys(state.takenByDate).forEach(function (day) {
        state.takenByDate[day] = (state.takenByDate[day] || []).filter(function (id) {
          return id !== t.dataset.delMed;
        });
      });
      save(); render();
    } else if (t.dataset.delAppt) {
      state.appointments = state.appointments.filter(function (a) { return a.id !== t.dataset.delAppt; });
      save(); render();
    } else if (t.dataset.delNote) {
      state.notes = state.notes.filter(function (n) { return n.id !== t.dataset.delNote; });
      if (L.shouldClearSafetyWarning(state.notes, safetyWarningNoteId)) clearSafetyWarning();
      save(); render();
    }
  });

  /* ---------- Top actions ---------- */
  document.getElementById("speakDayBtn").addEventListener("click", function () {
    speak(L.spokenSummary(logicState(), nowTimeString()));
  });
  document.getElementById("stopSpeakBtn").addEventListener("click", stopSpeaking);
  var PREFS_STORE = "sehatsathi-prefs";
  function applyPrefs() {
    var prefs = {};
    try { prefs = JSON.parse(localStorage.getItem(PREFS_STORE) || "{}"); } catch (e) { prefs = {}; }
    document.body.classList.toggle("large-text", Boolean(prefs.largeText));
    document.body.classList.toggle("high-contrast", Boolean(prefs.highContrast));
    var textBtn = document.getElementById("textSizeBtn");
    var contrastBtn = document.getElementById("contrastBtn");
    textBtn.textContent = prefs.largeText ? "Normal text" : "Bigger text";
    textBtn.setAttribute("aria-pressed", prefs.largeText ? "true" : "false");
    contrastBtn.textContent = prefs.highContrast ? "Normal contrast" : "High contrast";
    contrastBtn.setAttribute("aria-pressed", prefs.highContrast ? "true" : "false");
    return prefs;
  }
  function savePrefs(prefs) {
    try { localStorage.setItem(PREFS_STORE, JSON.stringify(prefs)); } catch (e) { /* ignore */ }
    applyPrefs();
  }
  document.getElementById("textSizeBtn").addEventListener("click", function () {
    var prefs = applyPrefs();
    prefs.largeText = !prefs.largeText;
    savePrefs(prefs);
  });
  document.getElementById("contrastBtn").addEventListener("click", function () {
    var prefs = applyPrefs();
    prefs.highContrast = !prefs.highContrast;
    savePrefs(prefs);
  });

  /* ---------- Summary export ---------- */
  document.getElementById("copySummaryBtn").addEventListener("click", function () {
    var text = L.doctorSummary(logicState());
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        els.summaryStatus.textContent = "Summary copied. You can paste it into a message for family or your doctor.";
      }, function () {
        els.summaryStatus.textContent = "Copy failed in this browser. Select the summary text below and copy it manually.";
      });
    } else {
      els.summaryStatus.textContent = "Copy is not supported in this browser. Select the summary text below and copy it manually.";
    }
  });
  document.getElementById("downloadSummaryBtn").addEventListener("click", function () {
    var blob = new Blob([L.doctorSummary(logicState())], { type: "text/plain" });
    var link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "sehatsathi-summary-" + todayString() + ".txt";
    link.click();
    URL.revokeObjectURL(link.href);
    els.summaryStatus.textContent = "Summary downloaded.";
  });

  /* ---------- ElevenLabs key (optional, device-only) ---------- */
  function refreshKeyStatus() {
    var has = false;
    try { has = Boolean(localStorage.getItem(KEY_STORE)); } catch (e) { has = false; }
    els.keyStatus.textContent = has
      ? "An ElevenLabs key is saved on this device. Voice will use ElevenLabs, with device voice as fallback."
      : "No ElevenLabs key saved. Voice uses the device voice, free and offline-capable.";
  }
  document.getElementById("saveKeyBtn").addEventListener("click", function () {
    var value = document.getElementById("elevenKey").value.trim();
    if (!value) { els.keyStatus.textContent = "Paste a key first, or leave it empty to use the device voice."; return; }
    try { localStorage.setItem(KEY_STORE, value); } catch (e) { /* ignore */ }
    document.getElementById("elevenKey").value = "";
    refreshKeyStatus();
  });
  document.getElementById("clearKeyBtn").addEventListener("click", function () {
    try { localStorage.removeItem(KEY_STORE); } catch (e) { /* ignore */ }
    refreshKeyStatus();
  });
  document.getElementById("testVoiceBtn").addEventListener("click", function () {
    speak("Hello. This is SehatSathi. I will remind you about your medicines and appointments.");
  });

  /* ---------- Sample data and reset ---------- */
  document.getElementById("loadSampleBtn").addEventListener("click", function () {
    var hasData = state.medicines.length || state.appointments.length || state.notes.length;
    if (hasData && !window.confirm(
      "Load sample data? This replaces the medicines, appointments and notes saved on this device.")) return;
    var soon = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
    var apptDate = soon.getFullYear() + "-" + String(soon.getMonth() + 1).padStart(2, "0") + "-" + String(soon.getDate()).padStart(2, "0");
    state = {
      medicines: [
        { id: uid(), name: "Metformin", time: "08:00", dose: "one tablet after breakfast" },
        { id: uid(), name: "Amlodipine", time: "21:00", dose: "one tablet at night" }
      ],
      appointments: [{ id: uid(), title: "Doctor visit, City Clinic", date: apptDate, time: "11:00" }],
      notes: [{ id: uid(), date: todayString(), text: "Mild headache since morning, rested at home.", level: "note" }],
      takenByDate: {}
    };
    clearSafetyWarning();
    save(); render();
    speak("Sample data loaded. Press Hear my day.");
  });
  document.getElementById("clearAllBtn").addEventListener("click", function () {
    if (!window.confirm(
      "Delete all medicines, appointments, notes, the saved family number and any saved voice key from this device?")) return;
    state = { medicines: [], appointments: [], notes: [], takenByDate: {} };
    save();
    try {
      localStorage.removeItem(KEY_STORE);
      localStorage.removeItem("sehatsathi-family-number");
      localStorage.removeItem(PREFS_STORE);
    } catch (e) { /* ignore */ }
    document.getElementById("familyNumber").value = "";
    document.getElementById("elevenKey").value = "";
    els.noteText.value = "";
    announced = {};
    applyPrefs();
    refreshKeyStatus();
    refreshFamily();
    render();
    clearSafetyWarning();
  });

  /* ---------- Family call button (number stays on this device) ---------- */
  var FAMILY_STORE = "sehatsathi-family-number";
  function refreshFamily() {
    var number = "";
    try { number = localStorage.getItem(FAMILY_STORE) || ""; } catch (e) { number = ""; }
    document.getElementById("familyStatus").textContent = number
      ? "Family number ending in " + number.slice(-3) +
        " is saved on this device. The Call family button will dial it."
      : "No family number saved yet. Save one so help is one big button away.";
    return number;
  }
  document.getElementById("saveFamilyBtn").addEventListener("click", function () {
    var phone = L.normalizePhone(document.getElementById("familyNumber").value);
    if (!phone) {
      document.getElementById("familyStatus").textContent = "That does not look like a complete phone number. Please check it and save again, for example 0300 1234567.";
      return;
    }
    var value = phone.tel;
    try { localStorage.setItem(FAMILY_STORE, value); } catch (e) { /* ignore */ }
    document.getElementById("familyNumber").value = "";
    refreshFamily();
    speak("Family number saved.");
  });
  document.getElementById("callFamilyBtn").addEventListener("click", function () {
    var number = refreshFamily();
    if (!number) {
      speak("No family number saved yet. Type the number above and press Save family number.");
      document.getElementById("familyNumber").focus();
      return;
    }
    window.location.href = "tel:" + number;
  });

  /* ---------- Due-medicine voice check while the page is open ---------- */
  var announced = {};
  function checkDue() {
    var now = nowTimeString();
    var taken = takenIds();
    state.medicines.forEach(function (m) {
      var status = L.medicineStatus(m, now, taken.indexOf(m.id) !== -1);
      var key = todayString() + "|" + m.id;
      if ((status === "due" || status === "overdue") && !announced[key]) {
        announced[key] = true;
        speak((status === "overdue" ? "Overdue medicine. " : "Medicine time. ") +
          m.name + (m.dose ? ", " + m.dose : "") + ". Press Mark taken after you take it.");
      }
    });
    // Re-render only when the day summary actually changed, so the
    // one-minute tick never steals focus from a button or input.
    if (L.spokenSummary(logicState(), now) !== els.todayLine.textContent) render();
  }
  setInterval(checkDue, 60000);
  setInterval(renderDayBoard, 20000);

  if ("IntersectionObserver" in window) {
    var revealer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("reveal");
          revealer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    document.querySelectorAll(".panel").forEach(function (panel) {
      revealer.observe(panel);
    });
  }

  document.getElementById("apptDate").value = todayString();
  applyPrefs();
  refreshKeyStatus();
  refreshFamily();
  render();
})();

/* ---------- Butter polish: count-up, step tracking, transform bar ----------
   Decorative only. Reads the numbers the app already rendered and counts
   up to them once on load; never writes app state. Skipped entirely for
   reduced motion and high contrast, so the real values simply stand. */
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var calm = reduced || document.body.classList.contains("high-contrast");

  /* Taken bar: the app sets a width percentage; render it as scaleX so
     the fill animates on the compositor, not through layout. */
  var bar = document.getElementById("statTakenBar");
  if (bar) {
    var convert = function () {
      var w = bar.style.width;
      if (!w || w === "100%") return;
      var pct = parseFloat(w);
      if (isNaN(pct)) return;
      bar.style.width = "100%";
      bar.style.transform = "scaleX(" + Math.min(1, Math.max(0, pct / 100)) + ")";
    };
    convert();
    new MutationObserver(convert).observe(bar, {
      attributes: true, attributeFilter: ["style"]
    });
  }

  /* Step nav marks the section on screen. */
  var links = {};
  document.querySelectorAll(".step-nav a").forEach(function (a) {
    links[a.getAttribute("href").slice(1)] = a;
  });
  if ("IntersectionObserver" in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting || !links[en.target.id]) return;
        Object.keys(links).forEach(function (k) {
          links[k].classList.toggle("ss-active", k === en.target.id);
        });
      });
    }, { rootMargin: "-25% 0px -60% 0px" });
    Object.keys(links).forEach(function (id) {
      var n = document.getElementById(id);
      if (n) spy.observe(n);
    });
  }

  if (calm) return;

  /* Count-up with the same butter curve, via requestAnimationFrame.
     Aborts if the app re-renders the value mid-count. */
  function countUp(node, format, targets, delay) {
    if (!node || !targets.some(function (t) { return t > 0; })) return;
    var last = null, start = null, DUR = 950;
    function frame(now) {
      if (start === null) start = now;
      var t = Math.min(1, (now - start) / DUR);
      var eased = 1 - Math.pow(1 - t, 4);
      if (last !== null && node.textContent !== last) return;
      last = format(targets.map(function (v) { return Math.round(v * eased); }));
      node.textContent = last;
      if (t < 1) requestAnimationFrame(frame);
      else node.textContent = format(targets);
    }
    setTimeout(function () { requestAnimationFrame(frame); }, delay);
  }

  var taken = document.getElementById("statTaken");
  if (taken) {
    var m = taken.textContent.match(/(\d+)\s+of\s+(\d+)/);
    if (m) countUp(taken, function (v) { return v[0] + " of " + v[1]; },
      [parseInt(m[1], 10), parseInt(m[2], 10)], 480);
  }
  var notes = document.getElementById("statNotes");
  if (notes) {
    countUp(notes, function (v) { return String(v[0]); },
      [parseInt(notes.textContent, 10) || 0], 620);
  }
  document.querySelectorAll(".week-count").forEach(function (node, i) {
    countUp(node, function (v) { return String(v[0]); },
      [parseInt(node.textContent, 10) || 0], 900 + i * 70);
  });
})();
