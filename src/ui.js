export function createUI({ onRestart, onSharingan, onRinnegan }) {
  const $ = (id) => document.getElementById(id);

  const dotEl = $('dot');
  const statusTextEl = $('stxt');
  const phaseEl = $('phase');
  const segsContainer = $('segs');
  const sLEl = $('sL');
  const sREl = $('sR');
  const sGEl = $('sG');
  const sTEl = $('sT');
  const sMEl = $('sM');
  const sIEl = $('sI');
  const camWrapEl = $('cam');
  const camBtnEl = $('bC');
  const fullBtnEl = $('bF');
  const msgEl = $('msg');

  for (let i = 0; i < 10; i++) {
    segsContainer.appendChild(document.createElement('i'));
  }
  const segs = segsContainer.children;

  let manual = 0;

  function toggleCam() {
    const isHidden = camWrapEl.style.display === 'none';
    camWrapEl.style.display = isHidden ? 'block' : 'none';
    camBtnEl.classList.toggle('on', isHidden);
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  }

  document.addEventListener('fullscreenchange', () => {
    fullBtnEl.classList.toggle('on', Boolean(document.fullscreenElement));
  });

  $('bR').addEventListener('click', (e) => {
    e.currentTarget.blur();
    onRestart();
  });
  $('bS').addEventListener('click', (e) => {
    e.currentTarget.blur();
    onSharingan();
  });
  $('bN').addEventListener('click', (e) => {
    e.currentTarget.blur();
    onRinnegan();
  });
  fullBtnEl.addEventListener('click', (e) => {
    e.currentTarget.blur();
    toggleFullscreen();
  });
  camBtnEl.addEventListener('click', (e) => {
    e.currentTarget.blur();
    toggleCam();
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      manual = 1;
      e.preventDefault();
    } else if (e.key === 'r' || e.key === 'R' || e.key === '1') {
      onRestart();
    } else if (e.key === '2') {
      onRinnegan();
    } else if (e.key === 'c' || e.key === 'C') {
      toggleCam();
    } else if (e.key === 'f' || e.key === 'F') {
      toggleFullscreen();
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') manual = 0;
  });

  window.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.btn')) manual = 1;
  });

  window.addEventListener('pointerup', () => {
    manual = 0;
  });

  window.addEventListener('pointercancel', () => {
    manual = 0;
  });

  window.addEventListener('blur', () => {
    manual = 0;
  });

  return {
    getManual() {
      return manual;
    },

    setPrompt(text) {
      msgEl.textContent = text;
    },

    update({ tracking, isManual, avgU, cyc, phase, lidL, lidR, gazeDisplay, morph }) {
      msgEl.style.opacity = avgU > 0.3 ? '0' : '1';

      const dotColor = tracking ? '#35b6ff' : isManual ? '#ffb020' : '#e33';
      dotEl.style.background = dotColor;
      dotEl.style.color = dotColor;

      statusTextEl.textContent = tracking
        ? 'EYES TRACKED'
        : isManual
          ? 'MANUAL'
          : 'LOOKING FOR EYES';

      phaseEl.textContent = phase;

      for (let i = 0; i < 10; i++) {
        segs[i].className = cyc > 0 && i <= Math.floor(cyc) ? 'on' : '';
      }

      sLEl.textContent = `${Math.round(lidL * 100)}%`;
      sREl.textContent = `${Math.round(lidR * 100)}%`;
      sGEl.textContent = `${(gazeDisplay[0] * 10).toFixed(1)}, ${(gazeDisplay[1] * 10).toFixed(1)}`;
      sTEl.textContent = `${cyc.toFixed(1)} s`;
      sMEl.textContent = `${Math.round(morph * 100)}%`;
      sIEl.textContent = tracking ? 'CAM' : isManual ? 'KEY' : '—';
    },
  };
}
