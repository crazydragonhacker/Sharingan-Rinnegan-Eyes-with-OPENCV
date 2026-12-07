export const CYCLE_SECONDS = 10;

export function clamp(x, min, max) {
  return Math.max(min, Math.min(max, x));
}

export function ease(x) {
  return x * x * (3 - 2 * x);
}

export function smoothstep(edge0, edge1, x) {
  return ease(clamp((x - edge0) / (edge1 - edge0), 0, 1));
}

export function getPhaseName(cyc, avgOpen) {
  if (avgOpen <= 0.15 && cyc === 0) return 'WAITING FOR EYES';
  if (cyc < 1.4) return 'AWAKENING';
  if (cyc < 3.6) return 'SHARINGAN';
  if (cyc < 5.2) return 'TRANSFORMING';
  if (cyc < 8.5) return 'RINNEGAN';
  return 'SEALING';
}

export function createTimeline() {
  let cyc = 0;
  let spin = 0;
  let closedFor = 0;

  return {
    get cyc() {
      return cyc;
    },

    reset() {
      cyc = 0;
      closedFor = 0;
    },

    jumpTo(seconds) {
      cyc = clamp(seconds, 0, CYCLE_SECONDS - 0.001);
      closedFor = 0;
    },

    update(dt, avgOpen) {
      // Advance only while eyes are open (> 0.45); reset after sustained closure (> 0.7 s).
      if (avgOpen > 0.45) {
        cyc += dt;
        closedFor = 0;
        if (cyc >= CYCLE_SECONDS) cyc -= CYCLE_SECONDS;
      } else if (avgOpen < 0.15) {
        closedFor += dt;
        if (closedFor > 0.7) cyc = 0;
      } else {
        closedFor = 0;
      }

      // 0.0-1.4: open | 1.4-3.6: Sharingan | 3.6-5.2: morph | 5.2-8.5: Rinnegan | 8.5-9.4: close | 9.4-10: dark
      const auto = smoothstep(0, 1.4, cyc) * (1 - smoothstep(8.5, 9.4, cyc));
      const morph = smoothstep(3.6, 5.2, cyc);
      spin += (2.4 - 1.2 * morph + 10 * Math.sin(Math.PI * morph)) * dt;

      return {
        cyc,
        auto,
        morph,
        spin,
        phase: getPhaseName(cyc, avgOpen),
      };
    },
  };
}
