import { clamp } from './timeline.js';

// Set 0 = subject's right eye (screen-right when mirrored)
// Set 1 = subject's left eye (screen-left when mirrored)
const EYE_SETS = [
  { top: 159, bot: 145, a: 33, b: 133, iris: 468 },
  { top: 386, bot: 374, a: 362, b: 263, iris: 473 },
];

export function createTracker({ video, overlay, onPrompt }) {
  const state = {
    seen: 0,
    ratio: [0.25, 0.25],
    gaze: [
      [0, 0],
      [0, 0],
    ],
    roll: 0,
    nx: 0,
    ny: 0,
    base: [0.28, 0.28],
    morph: 0,
  };

  function drawOverlay(landmarks) {
    if (!overlay.width || !overlay.height) return;
    const ctx = overlay.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, overlay.width, overlay.height);
    const color = state.morph > 0.5 ? '#c070ff' : '#ff3a2a';
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;

    for (const E of EYE_SETS) {
      for (const idx of [E.a, E.b, E.top, E.bot]) {
        ctx.beginPath();
        ctx.arc(landmarks[idx].x * overlay.width, landmarks[idx].y * overlay.height, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(landmarks[E.iris].x * overlay.width, landmarks[E.iris].y * overlay.height, 7, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function onResults(results) {
    const landmarks = results.multiFaceLandmarks && results.multiFaceLandmarks[0];
    if (!landmarks) return;

    const vw = video.videoWidth || 640;
    const vh = video.videoHeight || 480;

    EYE_SETS.forEach((E, i) => {
      const dist = (a, b) =>
        Math.hypot((landmarks[a].x - landmarks[b].x) * vw, (landmarks[a].y - landmarks[b].y) * vh);
      const width = Math.max(dist(E.a, E.b), 1e-4);
      state.ratio[i] = dist(E.top, E.bot) / width;
      state.gaze[i] = [
        ((landmarks[E.iris].x - (landmarks[E.a].x + landmarks[E.b].x) / 2) * vw) / width,
        ((landmarks[E.iris].y - (landmarks[E.top].y + landmarks[E.bot].y) / 2) * vh) / width,
      ];
    });

    state.roll = Math.atan2(
      (landmarks[263].y - landmarks[33].y) * vh,
      (landmarks[263].x - landmarks[33].x) * vw
    );
    state.nx = 1 - landmarks[1].x - 0.5;
    state.ny = 0.5 - landmarks[1].y;
    state.seen = performance.now();
    drawOverlay(landmarks);
  }

  async function init() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      const msg = window.isSecureContext
        ? 'NO CAMERA — HOLD SPACE OR CLICK TO OPEN YOUR EYES'
        : 'CAMERA REQUIRES HTTPS OR LOCALHOST — HOLD SPACE OR CLICK TO OPEN YOUR EYES';
      onPrompt?.(msg);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
        audio: false,
      });
      video.srcObject = stream;
      await video.play();
      overlay.width = video.videoWidth;
      overlay.height = video.videoHeight;

      if (typeof window.FaceMesh !== 'function') {
        onPrompt?.('TRACKING UNAVAILABLE — HOLD SPACE OR CLICK TO OPEN YOUR EYES');
        return;
      }

      onPrompt?.('OPEN YOUR EYES');

      const faceMesh = new window.FaceMesh({
        locateFile: (file) =>
          `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh@0.4.1633559619/${file}`,
      });
      faceMesh.setOptions({
        maxNumFaces: 1,
        refineLandmarks: true,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
      faceMesh.onResults(onResults);

      let busy = false;
      function pump() {
        if (!busy && video.readyState >= 2) {
          busy = true;
          faceMesh
            .send({ image: video })
            .catch(() => {})
            .finally(() => {
              busy = false;
            });
        }
        requestAnimationFrame(pump);
      }
      requestAnimationFrame(pump);
    } catch {
      onPrompt?.('NO CAMERA — HOLD SPACE OR CLICK TO OPEN YOUR EYES');
    }
  }

  init();

  return {
    setMorph(morph) {
      state.morph = morph;
    },

    sample(nowMs, dt) {
      const tracking = state.seen > 0 && nowMs - state.seen < 600;
      const target = [0, 0];

      if (tracking) {
        EYE_SETS.forEach((_, i) => {
          state.base[i] = Math.max(state.base[i] - 0.004 * dt, state.ratio[i]);
          state.base[i] = clamp(state.base[i], 0.2, 0.4);
          target[i] = clamp((state.ratio[i] - 0.09) / (0.86 * state.base[i] - 0.09), 0, 1);
        });
      }

      return {
        tracking,
        // Set 1 (subject left) -> screen-left; Set 0 (subject right) -> screen-right
        targetL: target[1],
        targetR: target[0],
        gazeL: state.gaze[1],
        gazeR: state.gaze[0],
        nx: state.nx,
        ny: state.ny,
        roll: state.roll,
      };
    },
  };
}
