// script.js - Solar System Timetable Tracker (fixed 10% per task)
const API_BASE = ""; // same-origin if Flask serves index.html
const board = document.getElementById('board');
const dateEl = document.getElementById('date');
const resetBtn = document.getElementById('resetBtn');
const progressCircle = document.getElementById('progress-circle');
const progressText = document.querySelector('.progress-text');
const confettiCanvas = document.getElementById('confetti');
let confettiCtx = confettiCanvas.getContext('2d');

function fitCanvas() {
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

// tiny confetti system
let confettiParticles = [];
function spawnConfetti() {
  confettiParticles = [];
  for (let i = 0; i < 120; i++) {
    confettiParticles.push({
      x: Math.random() * confettiCanvas.width,
      y: Math.random() * -confettiCanvas.height,
      r: (Math.random() * 6) + 4,
      d: Math.random() * 40 + 10,
      color: `hsl(${Math.random() * 360},70%,60%)`,
      tilt: Math.random() * 10 - 5,
      tiltSpeed: Math.random() * 0.1 + 0.02
    });
  }
  requestAnimationFrame(confettiLoop);
}
function confettiLoop() {
  confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  confettiParticles.forEach((p) => {
    p.y += Math.cos(p.d) + p.r / 2;
    p.x += Math.sin(p.d);
    p.tilt += p.tiltSpeed;
    confettiCtx.fillStyle = p.color;
    confettiCtx.beginPath();
    confettiCtx.ellipse(p.x, p.y, p.r, p.r / 2, p.tilt, 0, Math.PI * 2);
    confettiCtx.fill();
  });
  if (confettiParticles.some(p => p.y < confettiCanvas.height + 100)) {
    requestAnimationFrame(confettiLoop);
  } else {
    confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  }
}

// fetch and render slots
async function loadSlots() {
  try {
    const res = await fetch(`${API_BASE}/api/slots`);
    const data = await res.json();
    dateEl.textContent = `Date: ${data.date}`;
    renderSlots(data.slots);
  } catch (e) {
    console.error("API error, falling back to demo:", e);
    const fallback = [
      { id: 1, time: "9:00–11:00", activity: "Python 🐍", completed: false },
      { id: 2, time: "11:00–1:00", activity: "Java ☕", completed: false },
      { id: 3, time: "1:00–2:00", activity: "Lunch 🍴", completed: false },
      { id: 4, time: "2:00–3:00", activity: "SQL 🗄️", completed: false },
      { id: 5, time: "3:00–5:00", activity: "DSA Concepts ⚡", completed: false },
      { id: 6, time: "5:00–5:30", activity: "Tea Break ☕", completed: false },
      { id: 7, time: "5:30–7:30", activity: "R Language 📊", completed: false },
      { id: 8, time: "7:30–9:30", activity: "DSA Problems ⚡", completed: false },
      { id: 9, time: "9:30–10:30", activity: "Revision & Notes 📒", completed: false },
      { id: 10, time: "10:30–11:00", activity: "Wind-down 🌙", completed: false }
    ];
    renderSlots(fallback);
  }
}

function iconFromActivity(act) {
  act = act.toLowerCase();
  if (act.includes('python')) return 'fa-python';
  if (act.includes('java')) return 'fa-java';
  if (act.includes('sql') || act.includes('database')) return 'fa-database';
  if (act.includes('dsa') || act.includes('alg')) return 'fa-bolt';
  if (act.includes('r ')) return 'fa-chart-line';
  if (act.includes('lunch') || act.includes('tea')) return 'fa-utensils';
  if (act.includes('revision')) return 'fa-book-open';
  if (act.includes('wind')) return 'fa-moon';
  return 'fa-star';
}

function renderSlots(slots) {
  board.innerHTML = '';
  slots.forEach(s => {
    const card = document.createElement('div');
    card.className = 'card' + (s.completed ? ' completed' : '');
    card.dataset.id = s.id;
    card.innerHTML = `
      <div class="left">
        <div class="icon"><i class="fa-solid ${iconFromActivity(s.activity)}"></i></div>
        <div class="meta">
          <div class="time">${s.time}</div>
          <div class="act">${s.activity}</div>
        </div>
      </div>
      <div class="badge">${s.completed ? 'DONE' : 'MARK'}</div>
    `;
    card.addEventListener('click', () => toggleSlot(card));
    board.appendChild(card);

    card.style.opacity = 0;
    card.style.transform = 'translateY(14px)';
    setTimeout(() => {
      card.style.transition = 'all 400ms cubic-bezier(.2,.9,.3,1)';
      card.style.opacity = 1;
      card.style.transform = 'translateY(0)';
    }, 40);
  });
  updateProgress(); // update after rendering
}

// toggle slot completion (10% per task)
function toggleSlot(card) {
  card.classList.toggle('completed');
  const badge = card.querySelector('.badge');
  badge.textContent = card.classList.contains('completed') ? 'DONE' : 'MARK';

  // compute progress: 10% per completed task
  const completedCards = document.querySelectorAll('.card.completed').length;
  const percent = completedCards * 10; // 10% per task
  setProgress(percent);
  if (percent === 100) spawnConfetti();
}

function resetDay() {
  if (!confirm("Reset today's completions?")) return;
  const cards = document.querySelectorAll('.card');
  cards.forEach(c => {
    c.classList.remove('completed');
    c.querySelector('.badge').textContent = 'MARK';
  });
  setProgress(0);
}

resetBtn.addEventListener('click', resetDay);

function setProgress(percent) {
  const dash = `${percent},100`;
  progressCircle.setAttribute('stroke-dasharray', dash);
  progressText.textContent = `${percent}%`;
}

// initial load
loadSlots();
