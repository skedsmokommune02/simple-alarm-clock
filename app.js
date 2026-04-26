const currentTimeEl = document.getElementById("current-time");
const alarmTimeInput = document.getElementById("alarm-time-input");
const alarmLabelInput = document.getElementById("alarm-label-input");
const addAlarmBtn = document.getElementById("add-alarm-btn");
const alarmList = document.getElementById("alarm-list");
const alarmModal = document.getElementById("alarm-modal");
const modalLabel = document.getElementById("modal-label");
const modalTime = document.getElementById("modal-time");
const modalStopBtn = document.getElementById("modal-stop-btn");

let alarms = JSON.parse(localStorage.getItem("alarms") || "[]");
let audioCtx = null;
let beepNodes = [];
let ringingAlarmId = null;

function pad(n) {
  return String(n).padStart(2, "0");
}

function nowHHMM() {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function updateClock() {
  const d = new Date();
  currentTimeEl.textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function saveAlarms() {
  localStorage.setItem("alarms", JSON.stringify(alarms));
}

function startBeep() {
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();

  function beepOnce() {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.type = "sine";
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.4);
    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + 0.4);
    beepNodes.push(osc);
  }

  beepOnce();
  const interval = setInterval(() => {
    if (!audioCtx) { clearInterval(interval); return; }
    beepOnce();
  }, 600);
  beepNodes._interval = interval;
}

function stopBeep() {
  if (beepNodes._interval) clearInterval(beepNodes._interval);
  beepNodes = [];
  if (audioCtx) {
    audioCtx.close();
    audioCtx = null;
  }
}

function triggerAlarm(alarm) {
  ringingAlarmId = alarm.id;
  modalLabel.textContent = alarm.label || "アラーム！";
  modalTime.textContent = alarm.time;
  alarmModal.classList.remove("hidden");
  startBeep();

  const li = document.getElementById(`alarm-${alarm.id}`);
  if (li) li.classList.add("ringing");
}

function stopAlarm() {
  alarmModal.classList.add("hidden");
  stopBeep();

  if (ringingAlarmId !== null) {
    const li = document.getElementById(`alarm-${ringingAlarmId}`);
    if (li) li.classList.remove("ringing");

    const alarm = alarms.find((a) => a.id === ringingAlarmId);
    if (alarm) {
      alarm.enabled = false;
      saveAlarms();
      renderAlarms();
    }
    ringingAlarmId = null;
  }
}

modalStopBtn.addEventListener("click", stopAlarm);

function checkAlarms() {
  if (ringingAlarmId !== null) return;
  const hhmm = nowHHMM();
  const secs = new Date().getSeconds();
  if (secs !== 0) return;

  for (const alarm of alarms) {
    if (alarm.enabled && alarm.time === hhmm) {
      triggerAlarm(alarm);
      break;
    }
  }
}

function renderAlarms() {
  if (alarms.length === 0) {
    alarmList.innerHTML = '<li class="empty-state">アラームがまだないで</li>';
    return;
  }

  alarmList.innerHTML = "";
  const sorted = [...alarms].sort((a, b) => a.time.localeCompare(b.time));

  for (const alarm of sorted) {
    const li = document.createElement("li");
    li.className = "alarm-item" + (alarm.enabled ? "" : " disabled");
    li.id = `alarm-${alarm.id}`;

    li.innerHTML = `
      <label class="alarm-toggle" title="オン/オフ">
        <input type="checkbox" ${alarm.enabled ? "checked" : ""} data-id="${alarm.id}" />
        <span class="toggle-slider"></span>
      </label>
      <div class="alarm-info">
        <div class="alarm-time-text">${alarm.time}</div>
        ${alarm.label ? `<div class="alarm-label-text">${escapeHtml(alarm.label)}</div>` : ""}
      </div>
      <button class="alarm-delete-btn" data-id="${alarm.id}" title="削除">✕</button>
    `;

    alarmList.appendChild(li);
  }
}

function escapeHtml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

alarmList.addEventListener("change", (e) => {
  if (e.target.type !== "checkbox") return;
  const id = Number(e.target.dataset.id);
  const alarm = alarms.find((a) => a.id === id);
  if (alarm) {
    alarm.enabled = e.target.checked;
    saveAlarms();
    const li = document.getElementById(`alarm-${id}`);
    if (li) li.classList.toggle("disabled", !alarm.enabled);
  }
});

alarmList.addEventListener("click", (e) => {
  const btn = e.target.closest(".alarm-delete-btn");
  if (!btn) return;
  const id = Number(btn.dataset.id);
  alarms = alarms.filter((a) => a.id !== id);
  saveAlarms();
  renderAlarms();
});

addAlarmBtn.addEventListener("click", () => {
  const time = alarmTimeInput.value;
  if (!time) {
    alarmTimeInput.focus();
    return;
  }
  const label = alarmLabelInput.value.trim();
  alarms.push({ id: Date.now(), time, label, enabled: true });
  saveAlarms();
  renderAlarms();
  alarmTimeInput.value = "";
  alarmLabelInput.value = "";
});

alarmTimeInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") addAlarmBtn.click();
});
alarmLabelInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") addAlarmBtn.click();
});

renderAlarms();
updateClock();
setInterval(updateClock, 1000);
setInterval(checkAlarms, 1000);
