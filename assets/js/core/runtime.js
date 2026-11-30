const shut = {};
// State hydrated and verified on load
let curStreak = 0,
  popTok = null;
function rerun(el, c) {
  el.classList.remove(c);
  el.getBoundingClientRect();
  el.classList.add(c);
}
const CONF = ["#ff8a1f", "#f0c14b", "#e5509a", "#3b6fd4", "#3f9d63", "#8a56c9"];
let visualEffects = [];
let visualEffectId = 0;
function renderVisualEffects() {
  DailyWalkReact.renderVisualEffects({ effects: visualEffects, icon: icoSvg, iconTextParts });
}
function addVisualEffect(effect, duration) {
  const id = ++visualEffectId;
  visualEffects.push({ ...effect, id });
  renderVisualEffects();
  setTimeout(() => {
    visualEffects = visualEffects.filter((item) => item.id !== id);
    renderVisualEffects();
  }, duration);
}
function burst(x, y, n, cols) {
  const particles = [];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28,
      r = 40 + Math.random() * 80;
    particles.push({
      color: cols[i % cols.length],
      dx: Math.cos(a) * r,
      dy: Math.sin(a) * r - 30,
      rotation: Math.round(Math.random() * 540),
    });
  }
  if (particles.length) addVisualEffect({ type: "confetti", x, y, particles }, 900);
}
function react() {
  const vs = [...document.querySelectorAll(".pv")].filter(
    (e) => e.getBoundingClientRect().width,
  );
  vs.forEach((e) => rerun(e, "wig"));
  const v = vs[0];
  if (v) {
    const ph = v.parentElement;
    for (let i = 0; i < 6; i++) {
      const sp = document.createElement("span");
      sp.className = "spk";
      sp.textContent = "✦";
      const a = Math.random() * 6.28;
      sp.style.cssText =
        "left:50%;top:50%;color:#f0c14b;--dx:" +
        Math.cos(a) * 55 +
        "px;--dy:" +
        Math.sin(a) * 55 +
        "px";
      ph.appendChild(sp);
      setTimeout(() => sp.remove(), 700);
    }
  }
}
const lbl = (t) => (S.p.buddy || "Buddy") + ":\n" + t;
