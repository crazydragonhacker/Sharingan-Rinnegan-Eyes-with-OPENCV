import './style.css';
import { createScene } from './scene.js';
import { createTimeline } from './timeline.js';
import { createTracker } from './tracking.js';
import { createUI } from './ui.js';

const scene = createScene(document.body);
const timeline = createTimeline();

const ui = createUI({
  onRestart: () => timeline.reset(),
  onSharingan: () => timeline.jumpTo(1.6),
  onRinnegan: () => timeline.jumpTo(5.4),
});

const tracker = createTracker({
  video: document.getElementById('v'),
  overlay: document.getElementById('ov'),
  onPrompt: (text) => ui.setPrompt(text),
});

window.addEventListener('resize', () => scene.layout(window.innerWidth, window.innerHeight));

const lid = [0, 0];
let lastMs = performance.now();

function frame(nowMs) {
  const dt = Math.min(0.05, Math.max(0, (nowMs - lastMs) / 1000));
  lastMs = nowMs;

  const manual = ui.getManual();
  const sample = tracker.sample(nowMs, dt);

  const avgTarget = Math.max((sample.targetL + sample.targetR) / 2, manual);
  const k = 1 - Math.exp(-dt * 16);
  lid[0] += (Math.max(manual, sample.targetL * 0.6 + avgTarget * 0.4) - lid[0]) * k;
  lid[1] += (Math.max(manual, sample.targetR * 0.6 + avgTarget * 0.4) - lid[1]) * k;
  const avgU = (lid[0] + lid[1]) / 2;

  const { cyc, auto, morph, spin, phase } = timeline.update(dt, avgU);
  tracker.setMorph(morph);

  const { gazeDisplay } = scene.update({
    dt,
    nowMs,
    lidL: lid[0],
    lidR: lid[1],
    morph,
    spin,
    auto,
    avgU,
    tracking: sample.tracking,
    nx: sample.nx,
    ny: sample.ny,
    roll: sample.roll,
    gazeL: sample.gazeL,
    gazeR: sample.gazeR,
  });

  ui.update({
    tracking: sample.tracking,
    isManual: manual > 0,
    avgU,
    cyc,
    phase,
    lidL: lid[0],
    lidR: lid[1],
    gazeDisplay,
    morph,
  });

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
