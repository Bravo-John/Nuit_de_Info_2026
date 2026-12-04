// src/title-sky.js — ciel animé de l'écran titre.
// Mêmes particules et anneaux que le vortex (bleu → or sur fond #02030e) : au
// clic sur « Remonter le temps », les étoiles s'étirent en traînées et l'écran se
// fond dans le tunnel, sans passer par le noir. Un simple canvas 2D, très léger.

const BLUE = [126, 178, 255];
const GOLD = [233, 197, 119];
const N = 520;

export function startTitleSky(canvas) {
  const ctx = canvas.getContext('2d');
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w = 0, h = 0, f = 1, raf = 0, running = true;
  let speed = 0.12, warpFrom = 0, warpDur = 0, warpDone = null;

  const spawn = (anyZ) => {
    const a = Math.random() * Math.PI * 2;
    const r = 0.08 + Math.pow(Math.random(), 0.7) * 1.3;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r, z: anyZ ? 0.05 + Math.random() : 1.05, c: Math.random(), px: null, py: null };
  };
  const stars = Array.from({ length: N }, () => spawn(true));
  const rings = [0.25, 0.5, 0.75, 1].map((z) => ({ z, tilt: Math.random() * Math.PI }));

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = canvas.clientWidth || window.innerWidth;
    h = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    f = Math.min(w, h) * 0.55;
  }
  resize();
  window.addEventListener('resize', resize);

  let last = performance.now();
  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;

    // Accélération pendant le passage dans le tunnel
    let streak = false;
    if (warpDur) {
      const k = Math.min(1, (now - warpFrom) / warpDur);
      speed = 0.12 + k * k * 3.2;
      streak = true;
      if (k >= 1 && warpDone) { const d = warpDone; warpDone = null; d(); }
    }

    // Fond : même nuit que le vortex, avec une lueur dorée au loin
    const cx = w / 2, cy = h / 2;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.75);
    g.addColorStop(0, '#111a3e'); g.addColorStop(0.45, '#070a1f'); g.addColorStop(1, '#02030e');
    ctx.globalAlpha = streak ? 0.45 : 1;
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, f * 0.5);
    glow.addColorStop(0, `rgba(233, 197, 119, ${0.10 + speed * 0.05})`); glow.addColorStop(1, 'rgba(233, 197, 119, 0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);

    // Anneaux du tunnel (même bleu que ceux du vortex)
    for (const r of rings) {
      r.z -= dt * speed * 0.18;
      if (r.z < 0.08) r.z += 1;
      const rad = (1.15 / r.z) * f * 0.5;
      ctx.strokeStyle = `rgba(79, 116, 216, ${Math.min(0.28, (1 - r.z) * 0.3)})`;
      ctx.lineWidth = 1 + (1 - r.z) * 1.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rad, rad * 0.96, r.tilt, 0, Math.PI * 2);
      ctx.stroke();
      r.tilt += dt * 0.05;
    }

    // Étoiles : elles viennent vers nous ; en accélérant, elles deviennent des traînées
    for (const s of stars) {
      s.z -= dt * speed * 0.25;
      const sx = cx + (s.x / s.z) * f, sy = cy + (s.y / s.z) * f;
      if (s.z < 0.03 || sx < -50 || sx > w + 50 || sy < -50 || sy > h + 50) { Object.assign(s, spawn(false)); continue; }
      const near = 1 - Math.min(1, s.z);
      const col = BLUE.map((v, i) => Math.round(v + (GOLD[i] - v) * s.c));
      const a = Math.min(1, near * 1.6 + 0.08);
      if (streak && s.px !== null) {
        ctx.strokeStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${a})`;
        ctx.lineWidth = 0.6 + near * 2.2;
        ctx.beginPath(); ctx.moveTo(s.px, s.py); ctx.lineTo(sx, sy); ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${a})`;
        const size = 0.5 + near * 2.4;
        ctx.beginPath(); ctx.arc(sx, sy, size, 0, Math.PI * 2); ctx.fill();
      }
      s.px = sx; s.py = sy;
    }
    if (!reduced) raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  return {
    /** Accélère jusqu'à l'entrée dans le tunnel. Résout à la fin. */
    warp(ms = 900) {
      if (reduced) return Promise.resolve();
      warpFrom = performance.now(); warpDur = ms;
      return new Promise((res) => { warpDone = res; });
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    },
  };
}
