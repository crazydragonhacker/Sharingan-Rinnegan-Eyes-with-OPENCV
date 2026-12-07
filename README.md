# 👁️ Sharingan Awakening

A real-time **Sharingan → Rinnegan** awakening animation that runs in the browser. Every curve, ring and glow is hand-written in **GLSL fragment shaders** and rendered live with Three.js, with no images, video or pre-made assets. Webcam tracking can put the effect on your own eyes.

![Preview](docs/preview.png)

**Live demo:** https://YOUR-USERNAME.github.io/sharingan-awakening/

## Features

- 🔴 Eyes open and awaken into a glowing **Sharingan** with spinning tomoe
- 🟣 Morphs into a **Rinnegan** with concentric rings rippling out from the pupil
- 🎥 **Webcam eye tracking** (MediaPipe Face Mesh) so the eyes follow yours
- ⌨️ **Manual mode** to control the awakening yourself
- ✨ Ambient particle background and a pulsing glow that follows the eye shape
- 🧮 Eye outline modelled in math (flat upper lid, bowl-shaped lower lid, sharp inner corner), with gradient-aware anti-aliasing so even steep edges stay smooth

## Controls

| Input | Action |
| --- | --- |
| **Hold Space** | Open the eyes (manual mode) |
| **R** or **1** | Restart / jump to the Sharingan |
| **2** | Jump to the Rinnegan |
| **C** | Toggle the camera preview |
| **F** | Toggle fullscreen |

## Run locally

Requires [Node.js](https://nodejs.org) 18 or newer.

```bash
git clone https://github.com/YOUR-USERNAME/sharingan-awakening.git
cd sharingan-awakening
npm install
npm run dev
```

Then open http://localhost:5173. Allow camera access when asked for webcam tracking. The camera only works on `localhost` or over HTTPS.

Other commands:

```bash
npm run build     # production build into dist/
npm run preview   # serve the production build locally
```

## Customise

The look lives in `src/shaders/eye.frag.glsl`:

- **Tomoe count:** change the three `#define` lines at the top (`SHARINGAN_TOMOE`, `RINNEGAN_RING1_TOMOE`, `RINNEGAN_RING2_TOMOE`, 1 to 12 each).
- **Eye shape:** edit `lidHigh()` (upper lid) and `lidLow()` (lower lid).
- **Iris size and position:** `R` and the centre offset near the top of the iris block in `main()`.

## Project structure

```
src/
  main.js              App entry point
  scene.js             Three.js scene, eye planes, layout, render loop
  timeline.js          Awakening cycle and phase timing
  tracking.js          Webcam eye tracking (MediaPipe Face Mesh)
  ui.js                Buttons, keyboard controls, status HUD
  style.css            UI styling
  shaders/
    eye.vert.glsl      Eye vertex shader
    eye.frag.glsl      Eye shape, iris, tomoe, Rinnegan rings, glow
    ambient.frag.glsl  Background particles and haze
```
<img width="1917" height="811" alt="image" src="https://github.com/user-attachments/assets/3792a6c2-cc14-44b3-a07c-50e9e7ef2ecf" />
<img width="1917" height="830" alt="image" src="https://github.com/user-attachments/assets/7fb91d50-fbbe-44ea-b3da-ebc87e6baf13" />


## Tech stack

Three.js · GLSL · MediaPipe Face Mesh · Vite · JavaScript (ES modules)

## Privacy

Webcam video is processed **entirely in your browser**. Nothing is recorded or uploaded. MediaPipe's model files are loaded from the jsDelivr CDN.

## Disclaimer

Sharingan and Rinnegan are concepts from *Naruto* by Masashi Kishimoto. This is an unofficial fan project, is not affiliated with or endorsed by the rights holders, and is not for commercial use.

## License

[MIT](LICENSE)
