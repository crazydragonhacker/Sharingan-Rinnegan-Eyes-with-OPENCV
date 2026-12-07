precision highp float;

varying vec2 vUv;

uniform float uOpen;
uniform float uM;
uniform float uSpin;
uniform float uTime;
uniform float uFlip;
uniform float uPx;
uniform vec2 uGaze;

const float PI = 3.14159265;

float wrapA(float a) {
  return mod(a + PI, 2.0 * PI) - PI;
}

// ---- Tomoe counts: change these to add/remove tomoe (max 12 per ring) ----
#define SHARINGAN_TOMOE 6.0
#define RINNEGAN_RING1_TOMOE 6.0
#define RINNEGAN_RING2_TOMOE 6.0

// A set of n evenly spaced tomoe on a ring. Each head is centred exactly on the ring and its
// tail follows the same ring (concentric), tapering to a point, so everything stays aligned.
//   q: point in ring space, rad: its radius, ang: its angle, ringR: ring radius,
//   hr: head radius, tailLen: tail length as a fraction of the spacing between tomoe,
//   phase: extra angle offset, soft: edge softness
float tomoeSet(vec2 q, float rad, float ang, float ringR, float hr, float tailLen,
               float phase, float soft, float n) {
  float spacing = 6.2831853 / n;
  float tl = tailLen * spacing;
  float res = 0.0;
  for (int i = 0; i < 12; i++) {
    if (float(i) >= n) break;
    float th = float(i) * spacing + 1.5708 + phase;
    float head = 1.0 - smoothstep(hr - soft, hr, length(q - ringR * vec2(cos(th), sin(th))));
    float dd = -wrapA(ang - th);
    float ok = step(0.0, dd) * step(dd, tl);
    float w = hr * pow(max(1.0 - dd / tl, 0.0), 0.55);
    float tail = ok * (1.0 - smoothstep(w - soft, w, abs(rad - ringR)));
    res = max(res, max(head, tail));
  }
  return res;
}

// Eye outline traced from the reference art (t = 0 outer tip, t = 1 inner corner).
// Upper lid: flat across the outer third, then sweeping down to the pointed inner corner.
float lidHigh(float tc) {
  float tu = clamp((tc - 0.28) / 0.72, 0.0, 1.0);
  return 0.42 - 0.70 * pow(max(tu, 1e-5), 1.9);
}

// Lower lid: deep rounded bowl that sweeps up into the outer tip and back to the inner corner.
float lidLow(float tc) {
  if (tc >= 0.5) {
    return mix(-0.51, -0.28, pow(max((tc - 0.5) / 0.5, 1e-5), 1.8));
  }
  float u = (0.5 - tc) / 0.5;
  return -0.51 + 0.93 * (1.0 - sqrt(max(1.0 - pow(max(u, 1e-5), 1.6), 0.0)));
}

void main() {
  vec2 p = (vUv - 0.5) * vec2(4.0, 2.4);
  p.x *= uFlip; // local x: -1 outer (blunt) corner, +1 inner (pointed) corner

  float t = (p.x + 1.0) * 0.5;
  float tc = clamp(t, 0.0, 1.0);

  float high = lidHigh(tc);
  float low = lidLow(tc);
  float up = low + (high - low) * uOpen; // upper lid rises as you open your eyes

  // Signed distance to each lid, normalised by that lid's own slope (analytic, central
  // difference) so steep parts of the outline (the outer tip) get a true distance: smooth AA
  // and an even edge shadow with no seams where the two lids meet
  float ps = max(length(vec2(dFdx(p.y), dFdy(p.y))), 1e-6);        // p-units per screen pixel
  float hT = 0.003;
  float tl = clamp(t, hT, 1.0 - hT);
  float dHigh = (lidHigh(tl + hT) - lidHigh(tl - hT)) / (4.0 * hT);   // d(lid)/d(p.x)
  float dLow = (lidLow(tl + hT) - lidLow(tl - hT)) / (4.0 * hT);
  float slopeU = dHigh * uOpen + dLow * (1.0 - uOpen);
  float sdU = (p.y - up) / sqrt(1.0 + slopeU * slopeU);
  float sdL = (low - p.y) / sqrt(1.0 + dLow * dLow);
  float sdD = max(max(sdU, sdL), max(-t, t - 1.0) * 1.5);
  float aa = ps * 0.9;
  float mask = 1.0 - smoothstep(-aa, aa, sdD);

  float O = smoothstep(0.0, 0.1, uOpen);
  float pulse = 0.85 + 0.15 * sin(uTime * 2.6);
  vec3 gcol = mix(vec3(1.0, 0.08, 0.03), vec3(0.62, 0.25, 1.0), uM);

  // Fade halo cleanly to zero before plane edges to prevent rectangular borders
  float fade = (1.0 - smoothstep(0.45, 1.0, abs(p.x) / 2.0)) *
               (1.0 - smoothstep(0.4, 1.0, abs(p.y) / 1.2));
  // Glow: vertical falloff from the lids, with the lid span evaluated slightly inside the tips
  // so the glow fades out smoothly past the outer/inner ends instead of ending in a hard band
  float xc = clamp(t, 0.1, 1.0);
  float hiG = lidLow(xc) + (lidHigh(xc) - lidLow(xc)) * uOpen;
  float loG = lidLow(xc);
  float dxo = max(0.1 - t, 0.0) * 2.0 + max(t - 1.0, 0.0) * 2.0;
  float dv = max(max(p.y - hiG, loG - p.y), 0.0);
  float gv = exp(-dv * 5.0) * (1.0 - exp(-6.0 * max(hiG - loG, 0.0)));
  float halo = gv * exp(-dxo * 5.0) * mix(0.28, 0.55, uM) * pulse * O * fade;

  vec3 col = vec3(0.0);

  if (mask > 0.0) {
    vec2 ip = p - vec2(0.0, 0.015) - vec2(uGaze.x * uFlip, uGaze.y);
    float R = 0.54;
    float rd = length(ip);
    float d = rd / R;
    float a0 = rd > 1e-5 ? atan(ip.y, ip.x) : 0.0;

    // Sclera: shadowed under the lid and toward the outer corner, red flush while transforming
    float sh = clamp((up - p.y) / 0.4, 0.0, 1.0);
    vec3 scl = vec3(0.93, 0.93, 0.95) * mix(0.42, 1.0, sh) * mix(0.62, 1.0, smoothstep(0.0, 0.45, t));
    float flush = smoothstep(0.05, 0.35, uM) * (1.0 - smoothstep(0.7, 1.0, uM)) * smoothstep(0.3, 0.9, rd);
    scl = mix(scl, vec3(1.0, 0.12, 0.04) * mix(0.5, 1.0, sh), 0.9 * flush);

    // Sharingan: red iris, ring, pupil, three spinning tomoe
    vec3 rc = mix(vec3(1.0, 0.22, 0.1), vec3(0.62, 0.02, 0.03), smoothstep(0.2, 1.0, d));
    float cs = cos(uSpin);
    float sn = sin(uSpin);
    vec2 ipr = vec2(ip.x * cs + ip.y * sn, -ip.x * sn + ip.y * cs) / R;
    float a = rd > 1e-5 ? atan(ipr.y, ipr.x) : 0.0;

    float blk = smoothstep(0.9, 0.96, d);
    blk = max(blk, 1.0 - smoothstep(0.018, 0.036, abs(d - 0.48)));
    blk = max(blk, 1.0 - smoothstep(0.13, 0.17, d));

    blk = max(blk, tomoeSet(ipr, d, a, 0.48, 0.125, 0.70, 0.0, 0.02, SHARINGAN_TOMOE));

    vec3 shar = mix(rc, vec3(0.02, 0.0, 0.0), blk);
    float irisMask = 1.0 - smoothstep(0.97, 1.0, d);
    shar = mix(scl, shar, irisMask);
    shar += vec3(1.0, 0.8, 0.8) * 0.3 * (1.0 - smoothstep(0.0, 0.07, length(ip - vec2(-0.12, 0.12)))) * irisMask;

    // Rinnegan: thin concentric rings with tomoe on the inner two rings
    float wob = 0.07 * sin(4.0 * a0 + 2.0 * uSpin) * smoothstep(0.1, 0.6, rd);
    float rcoord = rd / 0.15 + 0.35 + wob;
    float rdEff = rd + 0.15 * wob;
    float f = abs(fract(rcoord) - 0.5) * 2.0;
    float line = smoothstep(0.86, 0.94, f);
    vec3 rb = mix(vec3(0.98, 0.85, 1.0), vec3(0.72, 0.42, 0.95), smoothstep(0.1, 1.3, rd));
    rb *= 1.0 + 0.12 * sin(2.0 * a0 + uSpin + rd * 5.0);
    vec3 rin = mix(rb, vec3(0.1, 0.0, 0.2), line * 0.92);

    vec2 p1 = rd > 1e-5 ? (ipr * R) * (rdEff / rd) : vec2(0.0);
    // Tomoe on the 1st and 2nd concentric rings (r = 0.0975 and 0.2475), interleaved
    float rTomoe = tomoeSet(p1, rdEff, a, 0.0975, 0.026, 0.65, 0.0, 0.006, RINNEGAN_RING1_TOMOE);
    rTomoe = max(rTomoe, tomoeSet(p1, rdEff, a, 0.2475, 0.034, 0.65,
                 3.1415927 / RINNEGAN_RING2_TOMOE, 0.007, RINNEGAN_RING2_TOMOE));
    rin = mix(rin, vec3(0.05, 0.0, 0.1), rTomoe * 0.95);
    rin = mix(rin, vec3(0.05, 0.0, 0.1), 1.0 - smoothstep(0.03, 0.05, rd));
    rin *= 1.0 + 0.2 * pulse;

    // Transformation front expands from the pupil outward
    float rr = uM * 2.1 - 0.15;
    float rev = 1.0 - smoothstep(rr - 0.1, rr + 0.1, rd);
    vec3 eye = mix(shar, rin, rev);
    eye *= mix(0.08, 1.0, smoothstep(0.0, 0.075, -sdD));
    col = eye * mask;
  }

  col += gcol * halo * (1.0 - mask);
  gl_FragColor = vec4(col, 1.0);
}
