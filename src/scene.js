import * as THREE from 'three';
import eyeVert from './shaders/eye.vert.glsl?raw';
import eyeFrag from './shaders/eye.frag.glsl?raw';
import ambientFrag from './shaders/ambient.frag.glsl?raw';
import { clamp } from './timeline.js';

const EMBER_COUNT = 160;

export function createScene(container = document.body) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 1);
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 10);
  camera.position.z = 5;

  const additiveOpts = {
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  };

  function makeEye(flip) {
    const material = new THREE.ShaderMaterial({
      ...additiveOpts,
      uniforms: {
        uOpen: { value: 0 },
        uM: { value: 0 },
        uSpin: { value: 0 },
        uTime: { value: 0 },
        uFlip: { value: flip },
        uPx: { value: 0.01 },
        uGaze: { value: new THREE.Vector2() },
      },
      vertexShader: eyeVert,
      fragmentShader: eyeFrag,
    });
    return new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  }

  const eyeGroup = new THREE.Group();
  const eyeL = makeEye(1);
  const eyeR = makeEye(-1);
  eyeGroup.add(eyeL, eyeR);
  scene.add(eyeGroup);

  const ambMaterial = new THREE.ShaderMaterial({
    ...additiveOpts,
    uniforms: {
      uColor: { value: new THREE.Color() },
      uI: { value: 0 },
      uAsp: { value: 1 },
    },
    vertexShader: eyeVert,
    fragmentShader: ambientFrag,
  });
  const ambMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), ambMaterial);
  ambMesh.position.z = -1;
  scene.add(ambMesh);

  // Slow rising chakra embers
  const positions = new Float32Array(EMBER_COUNT * 3);
  const speeds = new Float32Array(EMBER_COUNT);
  for (let i = 0; i < EMBER_COUNT; i++) {
    positions[i * 3] = (Math.random() * 2 - 1) * 1.8;
    positions[i * 3 + 1] = Math.random() * 2 - 1;
    speeds[i] = 0.02 + Math.random() * 0.06;
  }
  const emberGeom = new THREE.BufferGeometry();
  emberGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const emberMat = new THREE.PointsMaterial({
    ...additiveOpts,
    size: 2.5,
    sizeAttenuation: false,
    opacity: 0,
    color: 0xff2200,
  });
  scene.add(new THREE.Points(emberGeom, emberMat));

  let poseX = 0;
  let poseY = 0;
  let poseZ = 0;
  let currentAspect = 1;
  let currentEyeW = 0.9;
  const smoothGaze = [
    [0, 0],
    [0, 0],
  ];

  function layout(width = window.innerWidth, height = window.innerHeight) {
    const safeH = Math.max(height, 1);
    const aspect = width / safeH;
    currentAspect = aspect;
    renderer.setSize(width, safeH);
    camera.left = -aspect;
    camera.right = aspect;
    camera.updateProjectionMatrix();

    const eyeW = Math.min(0.62 * aspect, 1.45);
    currentEyeW = eyeW;
    for (const [mesh, dir] of [
      [eyeL, -1],
      [eyeR, 1],
    ]) {
      mesh.position.set(dir * eyeW * 0.84, -0.08, 0);
      mesh.scale.set(eyeW * 2, eyeW * 1.2, 1);
      mesh.material.uniforms.uPx.value = 1.2 * (2 / safeH) * (2 / eyeW);
    }

    ambMesh.scale.set(2 * aspect, 2, 1);
    ambMaterial.uniforms.uAsp.value = aspect;
  }

  function update({
    dt,
    nowMs,
    lidL,
    lidR,
    morph,
    spin,
    auto,
    avgU,
    tracking,
    nx,
    ny,
    roll,
    gazeL,
    gazeR,
  }) {
    const maxShiftX = Math.max(0, currentAspect - 1.5 * currentEyeW);
    const maxShiftY = Math.max(0, 0.9 - 0.55 * currentEyeW);
    const tx = tracking ? clamp(nx * 0.5, -maxShiftX, maxShiftX) : 0;
    const ty = tracking ? clamp(ny * 0.4, -maxShiftY, maxShiftY) : 0;
    const tr = tracking ? roll : 0;
    poseX += (tx - poseX) * 0.15;
    poseY += (ty - poseY) * 0.15;
    poseZ += (tr - poseZ) * 0.15;
    eyeGroup.position.set(poseX, poseY, 0);
    eyeGroup.rotation.z = poseZ;

    const eyes = [eyeL, eyeR];
    const lids = [lidL, lidR];
    const gazes = [gazeL, gazeR];

    for (let i = 0; i < 2; i++) {
      const u = eyes[i].material.uniforms;
      const gx = tracking ? clamp(-gazes[i][0] * 3.5, -0.4, 0.4) : 0;
      const gy = tracking ? clamp(-gazes[i][1] * 3.0, -0.12, 0.12) : 0;
      smoothGaze[i][0] += (gx - smoothGaze[i][0]) * 0.25;
      smoothGaze[i][1] += (gy - smoothGaze[i][1]) * 0.25;

      u.uOpen.value = lids[i] * auto;
      u.uM.value = morph;
      u.uSpin.value = spin * (i === 1 ? -1 : 1);
      u.uTime.value = nowMs / 1000;
      u.uGaze.value.set(smoothGaze[i][0], smoothGaze[i][1]);
    }

    const r = 1.0 - 0.38 * morph;
    const g = 0.08 + 0.17 * morph;
    const b = 0.03 + 0.97 * morph;
    ambMaterial.uniforms.uColor.value.setRGB(r, g, b);

    const avg = avgU * auto;
    ambMaterial.uniforms.uI.value =
      (0.12 + 0.1 * morph) * avg * (0.85 + 0.15 * Math.sin(nowMs / 380));

    emberMat.color.setRGB(r, g, b, THREE.SRGBColorSpace);
    emberMat.opacity = 0.7 * avg;

    for (let i = 0; i < EMBER_COUNT; i++) {
      positions[i * 3 + 1] += speeds[i] * dt;
      if (positions[i * 3 + 1] > 1) positions[i * 3 + 1] = -1;
    }
    emberGeom.attributes.position.needsUpdate = true;

    renderer.render(scene, camera);

    return { gazeDisplay: smoothGaze[0] };
  }

  layout();

  return {
    layout,
    update,
  };
}
