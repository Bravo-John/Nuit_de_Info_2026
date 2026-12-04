// src/artwork-visuals.js — compositions picturales par œuvre.
// Chaque œuvre reçoit sa propre scène, dessinée en canvas 2D. L'objectif
// n'est pas le photoréalisme mais une illustration *crédible* et unique,
// qui raconte l'invention sans recourir à un emoji.
//
// Palette : fond sépia-musée, sujets stylisés, grain photo, cadres gravés.

const W = 640, H = 820;

/** Grain photo subtil : évite l'aspect « rendu plat » du vecteur pur. */
function addGrain(ctx, amount = 12) {
  const img = ctx.getImageData(0, 0, W, H);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * amount;
    d[i] = Math.max(0, Math.min(255, d[i] + n));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);
}

/** Vignette : assombrissement radial des bords, cliché cinéma. */
function addVignette(ctx) {
  const g = ctx.createRadialGradient(W / 2, H / 2, W * 0.3, W / 2, H / 2, W * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

/** Enveloppe toute œuvre : passe-partout sépia + marque fiction + cartel vide. */
function frame(ctx, salleColor) {
  // Passe-partout crème
  ctx.fillStyle = '#efe4c3';
  ctx.fillRect(0, 0, W, H);
  // Reliure intérieure sombre
  ctx.fillStyle = '#0f1328';
  ctx.fillRect(30, 30, W - 60, H - 60);
  // Liseré doré
  ctx.strokeStyle = salleColor;
  ctx.lineWidth = 3;
  ctx.strokeRect(34, 34, W - 68, H - 68);
}

/** Cartel bas : titre, année, inventeur, mention FICTION. */
function cartouche(ctx, o, salleColor) {
  // Bande crème en bas pour le cartel
  const Y = H - 170;
  ctx.fillStyle = '#efe4c3';
  ctx.fillRect(30, Y, W - 60, 110);
  ctx.strokeStyle = salleColor;
  ctx.lineWidth = 2;
  ctx.strokeRect(30, Y, W - 60, 110);

  ctx.fillStyle = '#1a1a2e';
  ctx.textAlign = 'center';
  ctx.font = 'bold 32px Georgia, serif';
  wrap(ctx, o.titre, W / 2, Y + 36, W - 80, 36);

  ctx.fillStyle = salleColor;
  ctx.font = 'bold italic 26px Georgia, serif';
  ctx.fillText(String(o.annee), W / 2, Y + 86);

  ctx.fillStyle = '#5a4c20';
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillText(o.inventeur, W / 2, Y + 115);

  // Tampon FICTION, en haut à droite
  ctx.save();
  ctx.translate(W - 90, 86);
  ctx.rotate(-0.28);
  ctx.strokeStyle = '#8a1a1a';
  ctx.lineWidth = 2.5;
  ctx.fillStyle = 'rgba(138, 26, 26, 0.9)';
  ctx.font = 'bold 14px sans-serif';
  ctx.strokeRect(-36, -14, 72, 28);
  ctx.textAlign = 'center';
  ctx.fillText('FICTION', 0, 6);
  ctx.restore();
}

function wrap(ctx, text, x, y, maxW, lh) {
  const words = String(text).split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; }
    else line = test;
  }
  if (line) lines.push(line);
  const top = y - ((lines.length - 1) * lh) / 2;
  lines.forEach((l, i) => ctx.fillText(l, x, top + i * lh));
}

/* ================================================================== */
/*  Compositions par visuel                                            */
/* ================================================================== */

const SCENES = {
  /* ---------- Climat ---------- */

  corail(ctx) {
    // Océan turquoise, surface au loin
    const sky = ctx.createLinearGradient(0, 40, 0, 650);
    sky.addColorStop(0, '#1a4f7a'); sky.addColorStop(0.5, '#0e6f8a'); sky.addColorStop(1, '#063a52');
    ctx.fillStyle = sky; ctx.fillRect(40, 40, W - 80, 610);
    // Rayons de lumière
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = `rgba(230, 240, 255, ${0.08 - i * 0.008})`;
      ctx.beginPath();
      ctx.moveTo(180 + i * 40, 40);
      ctx.lineTo(220 + i * 40, 40);
      ctx.lineTo(80 + i * 60, 400);
      ctx.lineTo(60 + i * 60, 400);
      ctx.fill();
    }
    // Sol sableux
    ctx.fillStyle = '#5a4a28';
    ctx.beginPath(); ctx.moveTo(40, 560); ctx.quadraticCurveTo(W/2, 540, W-40, 575); ctx.lineTo(W-40, 650); ctx.lineTo(40, 650); ctx.fill();
    // Coraux branchus (3 touffes)
    [{x: 170, c: '#ff6a9a'}, {x: 340, c: '#ff9a4a'}, {x: 480, c: '#c470ff'}].forEach(({x, c}) => {
      ctx.strokeStyle = c; ctx.lineWidth = 6; ctx.lineCap = 'round';
      for (let b = 0; b < 7; b++) {
        ctx.beginPath();
        const dx = (Math.random() - 0.5) * 40;
        ctx.moveTo(x, 560);
        ctx.quadraticCurveTo(x + dx, 480 + Math.random() * 40, x + dx * 2 + (Math.random()-0.5)*30, 400 + Math.random() * 60);
        ctx.stroke();
      }
      // Petits polypes
      ctx.fillStyle = c;
      for (let p = 0; p < 10; p++) {
        ctx.beginPath(); ctx.arc(x + (Math.random()-0.5)*60, 420 + Math.random()*120, 4, 0, Math.PI*2); ctx.fill();
      }
    });
    // Poissons
    ctx.fillStyle = '#f4d35e';
    [[220, 220], [430, 300], [150, 350]].forEach(([x, y]) => {
      ctx.beginPath(); ctx.ellipse(x, y, 14, 7, 0, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - 14, y); ctx.lineTo(x - 22, y - 6); ctx.lineTo(x - 22, y + 6); ctx.fill();
    });
  },

  ville(ctx) {
    // Ciel orageux
    const sky = ctx.createLinearGradient(0, 40, 0, 400);
    sky.addColorStop(0, '#4a5a7a'); sky.addColorStop(1, '#8a9ab2');
    ctx.fillStyle = sky; ctx.fillRect(40, 40, W - 80, 360);
    // Pluie
    ctx.strokeStyle = 'rgba(200, 220, 255, 0.5)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 90; i++) {
      const x = 40 + Math.random() * (W - 80);
      const y = 40 + Math.random() * 360;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 16); ctx.stroke();
    }
    // Silhouettes de buildings
    const bld = [
      {x: 60, w: 70, h: 180}, {x: 140, w: 50, h: 230}, {x: 200, w: 90, h: 160},
      {x: 300, w: 60, h: 260}, {x: 370, w: 80, h: 200}, {x: 460, w: 50, h: 240}, {x: 520, w: 70, h: 190},
    ];
    bld.forEach(b => {
      ctx.fillStyle = '#1e2545';
      ctx.fillRect(b.x, 400 - b.h, b.w, b.h);
      // Toits végétalisés
      ctx.fillStyle = '#4ea36b';
      ctx.fillRect(b.x, 400 - b.h - 10, b.w, 12);
      // Fenêtres allumées
      ctx.fillStyle = 'rgba(255, 220, 140, 0.65)';
      for (let fy = 400 - b.h + 20; fy < 395; fy += 22) {
        for (let fx = b.x + 8; fx < b.x + b.w - 8; fx += 16) {
          if (Math.random() > 0.35) ctx.fillRect(fx, fy, 6, 10);
        }
      }
    });
    // Sol avec bassin absorbant au centre
    ctx.fillStyle = '#334466'; ctx.fillRect(40, 400, W - 80, 250);
    // Chaussée perméable (motif pointillé)
    ctx.fillStyle = '#4a5c7a';
    for (let y = 410; y < 640; y += 14) {
      for (let x = 50; x < W - 50; x += 14) ctx.fillRect(x, y, 6, 6);
    }
    // Grand bassin bleu
    const bassin = ctx.createRadialGradient(W/2, 540, 30, W/2, 540, 180);
    bassin.addColorStop(0, '#4ab0d8'); bassin.addColorStop(1, 'rgba(74, 176, 216, 0)');
    ctx.fillStyle = bassin;
    ctx.beginPath(); ctx.ellipse(W/2, 540, 180, 85, 0, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#6ac8e8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(W/2, 540, 180, 85, 0, 0, Math.PI*2); ctx.stroke();
  },

  voile(ctx) {
    // Espace profond
    ctx.fillStyle = '#01030e'; ctx.fillRect(40, 40, W - 80, 610);
    // Étoiles
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 160; i++) {
      const x = 40 + Math.random() * (W - 80);
      const y = 40 + Math.random() * 610;
      const r = Math.random() * 1.6;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI*2); ctx.fill();
    }
    // Soleil éclatant en bas à gauche
    const sunGrd = ctx.createRadialGradient(130, 560, 10, 130, 560, 220);
    sunGrd.addColorStop(0, '#ffffff'); sunGrd.addColorStop(0.2, '#ffecb0');
    sunGrd.addColorStop(0.6, 'rgba(255, 180, 70, 0.35)'); sunGrd.addColorStop(1, 'rgba(255, 180, 70, 0)');
    ctx.fillStyle = sunGrd; ctx.fillRect(40, 40, W - 80, 610);
    // Voile hexagonale au centre
    ctx.save();
    ctx.translate(W/2, H/2 - 30);
    ctx.rotate(0.15);
    // Film réfléchissant : dégradé argenté
    const voile = ctx.createLinearGradient(-150, 0, 150, 0);
    voile.addColorStop(0, '#9ac0e0'); voile.addColorStop(0.5, '#ffffff'); voile.addColorStop(1, '#8ab0d0');
    ctx.fillStyle = voile;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const x = Math.cos(a) * 150, y = Math.sin(a) * 90;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fill();
    // Nervures
    ctx.strokeStyle = 'rgba(80, 100, 130, 0.5)'; ctx.lineWidth = 1;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 150, Math.sin(a) * 90); ctx.stroke();
    }
    ctx.restore();
    // Petite Terre en haut à droite
    const earth = ctx.createRadialGradient(500, 170, 15, 510, 180, 55);
    earth.addColorStop(0, '#4a9bc7'); earth.addColorStop(0.6, '#2a6a9a'); earth.addColorStop(1, '#0a2a4a');
    ctx.fillStyle = earth; ctx.beginPath(); ctx.arc(510, 180, 50, 0, Math.PI*2); ctx.fill();
    // Continents simplifiés
    ctx.fillStyle = '#3a7a4a';
    [[495, 170, 12], [515, 190, 8], [525, 165, 6]].forEach(([x,y,r]) => { ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill(); });
  },

  /* ---------- Corps ---------- */

  implant(ctx) {
    // Fond médical très sombre, grille subtile
    ctx.fillStyle = '#0a0f1a'; ctx.fillRect(40, 40, W - 80, 610);
    ctx.strokeStyle = 'rgba(80, 160, 220, 0.08)'; ctx.lineWidth = 1;
    for (let x = 40; x < W - 40; x += 20) { ctx.beginPath(); ctx.moveTo(x, 40); ctx.lineTo(x, 650); ctx.stroke(); }
    for (let y = 40; y < 650; y += 20) { ctx.beginPath(); ctx.moveTo(40, y); ctx.lineTo(W - 40, y); ctx.stroke(); }
    // Silhouette de profil (tête)
    ctx.fillStyle = '#1a2545';
    ctx.beginPath();
    // Un visage de profil simplifié
    ctx.moveTo(140, 180);
    ctx.bezierCurveTo(140, 100, 380, 60, 440, 200);
    ctx.bezierCurveTo(470, 260, 460, 320, 430, 360);
    ctx.lineTo(440, 400);
    ctx.lineTo(380, 420); // menton
    ctx.bezierCurveTo(360, 440, 350, 460, 370, 490);
    ctx.lineTo(300, 490);
    ctx.bezierCurveTo(260, 480, 230, 470, 200, 440);
    ctx.bezierCurveTo(140, 410, 110, 340, 130, 260);
    ctx.closePath();
    ctx.fill();
    // Œil
    ctx.fillStyle = '#efe4c3';
    ctx.beginPath(); ctx.ellipse(320, 230, 18, 10, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#4a8ac0';
    ctx.beginPath(); ctx.arc(325, 232, 7, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#0a0a15'; ctx.beginPath(); ctx.arc(327, 232, 3, 0, Math.PI*2); ctx.fill();
    // Implant lumineux à l'arrière du crâne
    ctx.fillStyle = 'rgba(80, 180, 240, 0.9)';
    ctx.fillRect(180, 170, 50, 30);
    ctx.fillStyle = '#80d8ff';
    for (let i = 0; i < 6; i++) ctx.fillRect(186 + i * 7, 176, 3, 3);
    for (let i = 0; i < 6; i++) ctx.fillRect(186 + i * 7, 186, 3, 3);
    // Rayons signalant l'activité
    ctx.strokeStyle = 'rgba(80, 180, 240, 0.7)'; ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(205, 185);
      ctx.lineTo(205 + Math.cos(a) * 55, 185 + Math.sin(a) * 55);
      ctx.stroke();
    }
    // Fils d'électrodes partant de l'implant
    ctx.strokeStyle = '#80d8ff'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 25; i++) {
      ctx.beginPath();
      ctx.moveTo(220, 190);
      ctx.bezierCurveTo(260 + Math.random()*40, 150 + Math.random()*120, 300 + Math.random()*80, 180 + Math.random()*100, 320 + Math.random()*60, 220 + Math.random()*60);
      ctx.stroke();
    }
  },

  adn(ctx) {
    // Fond labo profond
    const bg = ctx.createLinearGradient(40, 40, 40, 650);
    bg.addColorStop(0, '#1a2a4a'); bg.addColorStop(1, '#0a1428');
    ctx.fillStyle = bg; ctx.fillRect(40, 40, W - 80, 610);
    // Double hélice au centre
    ctx.save();
    ctx.translate(W/2, 360);
    const n = 24;
    const amp = 80;
    const step = 20;
    for (let i = 0; i < n; i++) {
      const y = (i - n/2) * step;
      const phase = i * 0.42;
      const x1 = Math.sin(phase) * amp;
      const x2 = Math.sin(phase + Math.PI) * amp;
      // Barres (paires de bases)
      const g = ctx.createLinearGradient(x1, y, x2, y);
      const colA = ['#ff6a9a', '#6ae29b', '#7eb2ff', '#e9c577'][i % 4];
      const colB = ['#c9a1ff', '#ffb347', '#ff7a92', '#4ae2c8'][i % 4];
      g.addColorStop(0, colA); g.addColorStop(1, colB);
      ctx.strokeStyle = g; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke();
      // Billes aux extrémités
      ctx.fillStyle = colA; ctx.beginPath(); ctx.arc(x1, y, 7, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = colB; ctx.beginPath(); ctx.arc(x2, y, 7, 0, Math.PI*2); ctx.fill();
    }
    // Rubans sucre-phosphate
    ctx.strokeStyle = 'rgba(200, 220, 255, 0.5)'; ctx.lineWidth = 3;
    for (let side = 0; side < 2; side++) {
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const y = (i - n/2) * step;
        const phase = i * 0.42 + side * Math.PI;
        const x = Math.sin(phase) * amp;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
    // Ciseaux CRISPR en haut à droite (symbolique)
    ctx.strokeStyle = '#e9c577'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(500, 130); ctx.lineTo(540, 170); ctx.moveTo(500, 170); ctx.lineTo(540, 130);
    ctx.stroke();
    ctx.fillStyle = '#e9c577';
    ctx.beginPath(); ctx.arc(495, 130, 7, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(495, 170, 7, 0, Math.PI*2); ctx.fill();
  },

  exo(ctx) {
    // Fond blanc médical
    ctx.fillStyle = '#e8ead2'; ctx.fillRect(40, 40, W - 80, 610);
    // Lignes de croquis fond
    ctx.strokeStyle = 'rgba(100, 100, 100, 0.08)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 20; i++) { ctx.beginPath(); ctx.moveTo(40, 40 + i*32); ctx.lineTo(W-40, 40 + i*32); ctx.stroke(); }
    // Silhouette humaine de face
    ctx.fillStyle = '#2a2548';
    // Tête
    ctx.beginPath(); ctx.arc(W/2, 150, 42, 0, Math.PI*2); ctx.fill();
    // Torse
    ctx.beginPath();
    ctx.moveTo(W/2 - 60, 200); ctx.lineTo(W/2 + 60, 200);
    ctx.lineTo(W/2 + 80, 360); ctx.lineTo(W/2 - 80, 360); ctx.closePath(); ctx.fill();
    // Bras
    ctx.fillRect(W/2 - 100, 210, 28, 160);
    ctx.fillRect(W/2 + 72, 210, 28, 160);
    // Jambes
    ctx.fillRect(W/2 - 60, 365, 38, 220);
    ctx.fillRect(W/2 + 22, 365, 38, 220);
    // Exosquelette (lignes tech dorées/vertes sur la silhouette)
    ctx.strokeStyle = '#4af2a0'; ctx.lineWidth = 4;
    // Lignes des jambes
    [[W/2 - 41, 365, W/2 - 41, 580], [W/2 + 41, 365, W/2 + 41, 580]].forEach(([x1,y1,x2,y2]) => {
      ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
    });
    // Articulations lumineuses
    ctx.fillStyle = '#4af2a0';
    [[W/2 - 41, 470], [W/2 + 41, 470], [W/2 - 86, 290], [W/2 + 86, 290]].forEach(([x,y]) => {
      ctx.beginPath(); ctx.arc(x,y,8,0,Math.PI*2); ctx.fill();
    });
    // Lignes de bras
    ctx.beginPath(); ctx.moveTo(W/2 - 86, 220); ctx.lineTo(W/2 - 86, 370); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W/2 + 86, 220); ctx.lineTo(W/2 + 86, 370); ctx.stroke();
    // Boîtier dorsal
    ctx.fillStyle = '#4af2a0';
    ctx.fillRect(W/2 - 22, 240, 44, 32);
    ctx.fillStyle = '#0f3028';
    ctx.font = 'bold 14px monospace'; ctx.textAlign = 'center';
    ctx.fillText('v3.1', W/2, 262);
    // Flèches de mouvement
    ctx.strokeStyle = 'rgba(74, 242, 160, 0.6)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(W/2 - 150 + i * 10, 500);
      ctx.lineTo(W/2 - 120 + i * 10, 500);
      ctx.stroke();
    }
  },

  /* ---------- Esprit ---------- */

  ia(ctx) {
    // Fond salle d'hôpital bleue
    const bg = ctx.createLinearGradient(40, 40, 40, 650);
    bg.addColorStop(0, '#1a3a58'); bg.addColorStop(1, '#0a1a2e');
    ctx.fillStyle = bg; ctx.fillRect(40, 40, W - 80, 610);
    // Scan médical au centre (poumons stylisés)
    ctx.save();
    ctx.translate(W/2, 290);
    // Cage thoracique
    ctx.strokeStyle = 'rgba(200, 220, 255, 0.4)'; ctx.lineWidth = 2;
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath(); ctx.ellipse(0, i * 18, 100, 8, 0, 0, Math.PI*2); ctx.stroke();
    }
    // Poumons
    ctx.fillStyle = 'rgba(80, 140, 200, 0.35)';
    ctx.beginPath(); ctx.ellipse(-55, 10, 48, 90, 0.2, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(55, 10, 48, 90, -0.2, 0, Math.PI*2); ctx.fill();
    // Zones analysées par IA
    ctx.strokeStyle = '#c9a1ff'; ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    [[-60, -30, 25], [45, 40, 18], [20, -50, 15]].forEach(([x,y,r]) => {
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI*2); ctx.stroke();
    });
    ctx.setLineDash([]);
    ctx.restore();
    // Overlay interface IA
    ctx.fillStyle = 'rgba(201, 161, 255, 0.95)';
    ctx.font = 'bold 20px monospace'; ctx.textAlign = 'left';
    ctx.fillText('SOPHIA v1.4', 80, 100);
    ctx.font = '16px monospace';
    ctx.fillStyle = 'rgba(201, 161, 255, 0.7)';
    const lines = [
      '> scan en cours...',
      '> 3 zones détectées',
      '> confiance : 94 %',
      '> suggère : avis radiologue',
    ];
    lines.forEach((l, i) => ctx.fillText(l, 80, 480 + i * 24));
    // Lignes de connexion
    ctx.strokeStyle = 'rgba(201, 161, 255, 0.5)';
    ctx.lineWidth = 1;
    [[200, 490, 290, 290], [220, 540, 340, 280], [240, 580, 310, 340]].forEach(([x1,y1,x2,y2]) => {
      ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
    });
  },

  babel(ctx) {
    // Fond foule
    const bg = ctx.createLinearGradient(40, 40, 40, 650);
    bg.addColorStop(0, '#2a1a4a'); bg.addColorStop(1, '#0a0815');
    ctx.fillStyle = bg; ctx.fillRect(40, 40, W - 80, 610);
    // Bulles de langues qui s'enchevêtrent
    const langues = [
      ['你好', '#ff6a9a'], ['Hello', '#6ae29b'], ['مرحبا', '#c9a1ff'],
      ['Bonjour', '#e9c577'], ['Hola', '#7eb2ff'], ['こんにちは', '#ff9a4a'],
      ['Привет', '#4ae2c8'], ['नमस्ते', '#ffa7d0'], ['Olá', '#a0ff8c'],
      ['Salam', '#d0a0ff'], ['Hej', '#ffd060'], ['Ciao', '#60d0ff'],
    ];
    langues.forEach(([mot, col], i) => {
      const a = (i / langues.length) * Math.PI * 2 + 0.3;
      const r = 150 + (i % 3) * 40;
      const x = W / 2 + Math.cos(a) * r;
      const y = 320 + Math.sin(a) * r * 0.6;
      ctx.fillStyle = col;
      ctx.font = `bold ${18 + (i % 3) * 6}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.shadowColor = col; ctx.shadowBlur = 12;
      ctx.fillText(mot, x, y);
      ctx.shadowBlur = 0;
    });
    // Oreillette au centre, rayonnante
    ctx.save();
    ctx.translate(W/2, 320);
    // Halo
    const halo = ctx.createRadialGradient(0, 0, 10, 0, 0, 110);
    halo.addColorStop(0, 'rgba(255, 220, 140, 0.65)');
    halo.addColorStop(1, 'rgba(255, 220, 140, 0)');
    ctx.fillStyle = halo; ctx.fillRect(-110, -110, 220, 220);
    // Corps
    ctx.fillStyle = '#efe4c3';
    ctx.beginPath(); ctx.ellipse(0, 0, 45, 32, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#1a1a2e';
    ctx.beginPath(); ctx.ellipse(0, 0, 32, 22, 0, 0, Math.PI*2); ctx.fill();
    // LED
    ctx.fillStyle = '#4af2a0';
    ctx.beginPath(); ctx.arc(22, -8, 4, 0, Math.PI*2); ctx.fill();
    ctx.restore();
  },

  atlas(ctx) {
    // Fond tech sombre
    ctx.fillStyle = '#060a1a'; ctx.fillRect(40, 40, W - 80, 610);
    // Grille réseau de neurones
    const neurons = [];
    const cols = 5, rows = 7;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        neurons.push({x: 120 + c * 90, y: 100 + r * 70, active: Math.random() > 0.3});
      }
    }
    // Connexions
    ctx.strokeStyle = 'rgba(201, 161, 255, 0.18)'; ctx.lineWidth = 1;
    for (let i = 0; i < neurons.length; i++) {
      for (let j = 0; j < 3; j++) {
        const k = i + cols + (j - 1);
        if (k >= 0 && k < neurons.length) {
          ctx.beginPath();
          ctx.moveTo(neurons[i].x, neurons[i].y);
          ctx.lineTo(neurons[k].x, neurons[k].y);
          ctx.stroke();
        }
      }
    }
    // Neurones
    neurons.forEach(n => {
      const col = n.active ? '#c9a1ff' : '#3a2e58';
      if (n.active) {
        const halo = ctx.createRadialGradient(n.x, n.y, 2, n.x, n.y, 14);
        halo.addColorStop(0, col); halo.addColorStop(1, 'rgba(201, 161, 255, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath(); ctx.arc(n.x, n.y, 14, 0, Math.PI*2); ctx.fill();
      }
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(n.x, n.y, 5, 0, Math.PI*2); ctx.fill();
    });
    // Indicateur de consommation
    ctx.fillStyle = 'rgba(74, 242, 160, 0.9)';
    ctx.font = 'bold 22px monospace'; ctx.textAlign = 'left';
    ctx.fillText('8 W', 80, 95);
    ctx.font = '14px monospace';
    ctx.fillStyle = 'rgba(74, 242, 160, 0.7)';
    ctx.fillText('consommation', 80, 112);
    ctx.fillStyle = 'rgba(233, 197, 119, 0.9)';
    ctx.font = 'bold 22px monospace'; ctx.textAlign = 'right';
    ctx.fillText('ATLAS', W - 80, 95);
    ctx.font = '13px monospace';
    ctx.fillStyle = 'rgba(233, 197, 119, 0.65)';
    ctx.fillText('IA généraliste frugale', W - 80, 112);
  },

  /* ---------- Horizons ---------- */

  aera(ctx) {
    // Ciel ville, aube
    const sky = ctx.createLinearGradient(0, 40, 0, 500);
    sky.addColorStop(0, '#4a3a5a'); sky.addColorStop(0.5, '#c87050'); sky.addColorStop(1, '#f4a06a');
    ctx.fillStyle = sky; ctx.fillRect(40, 40, W - 80, 460);
    // Soleil
    const sun = ctx.createRadialGradient(130, 440, 10, 130, 440, 60);
    sun.addColorStop(0, '#fff2c8'); sun.addColorStop(1, 'rgba(255, 150, 100, 0)');
    ctx.fillStyle = sun; ctx.fillRect(40, 380, 200, 120);
    // Skyline arrière plan
    ctx.fillStyle = '#1a1830';
    const silhs = [60, 110, 150, 200, 240, 290, 340, 400, 450, 500, 550];
    silhs.forEach((x, i) => {
      const h = 60 + ((i * 37) % 100);
      ctx.fillRect(x, 500 - h, 30 + (i % 3) * 10, h);
    });
    // Sol
    ctx.fillStyle = '#0a0a18'; ctx.fillRect(40, 500, W - 80, 150);
    // Voiture volante en gros plan
    ctx.save();
    ctx.translate(W/2, 250);
    ctx.rotate(-0.1);
    // Corps aérodynamique
    const body = ctx.createLinearGradient(0, -25, 0, 25);
    body.addColorStop(0, '#f4ecd0'); body.addColorStop(1, '#8a8276');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-90, -5);
    ctx.quadraticCurveTo(-70, -30, 0, -32);
    ctx.quadraticCurveTo(70, -30, 110, -10);
    ctx.lineTo(115, 12);
    ctx.quadraticCurveTo(70, 25, 0, 24);
    ctx.quadraticCurveTo(-70, 25, -90, 15);
    ctx.closePath(); ctx.fill();
    // Verrière
    ctx.fillStyle = 'rgba(80, 200, 255, 0.8)';
    ctx.beginPath();
    ctx.moveTo(-50, -5);
    ctx.quadraticCurveTo(-30, -28, 30, -28);
    ctx.quadraticCurveTo(60, -22, 60, -5);
    ctx.closePath(); ctx.fill();
    // Hélices (4 anneaux carénés)
    [-75, 75].forEach(x => {
      [-30, 30].forEach(z => {
        const yOff = z * 0.3;
        ctx.fillStyle = '#2a2548';
        ctx.beginPath(); ctx.ellipse(x, yOff - 6, 22, 7, 0, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle = 'rgba(80, 200, 255, 0.5)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(x, yOff - 6, 22, 7, 0, 0, Math.PI*2); ctx.stroke();
        // Rotor flou
        ctx.fillStyle = 'rgba(80, 200, 255, 0.4)';
        ctx.beginPath(); ctx.ellipse(x, yOff - 6, 18, 2, 0, 0, Math.PI*2); ctx.fill();
      });
    });
    // Feu arrière
    ctx.fillStyle = '#ff5a5a';
    ctx.beginPath(); ctx.arc(-85, 10, 3, 0, Math.PI*2); ctx.fill();
    ctx.restore();
    // Trainée
    const trail = ctx.createLinearGradient(W/2 - 100, 260, 60, 320);
    trail.addColorStop(0, 'rgba(80, 200, 255, 0.5)'); trail.addColorStop(1, 'rgba(80, 200, 255, 0)');
    ctx.strokeStyle = trail; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(W/2 - 100, 260); ctx.quadraticCurveTo(200, 310, 60, 340); ctx.stroke();
  },

  mars(ctx) {
    // Ciel martien
    const sky = ctx.createLinearGradient(0, 40, 0, 500);
    sky.addColorStop(0, '#c87050'); sky.addColorStop(0.5, '#e4a070'); sky.addColorStop(1, '#f4c088');
    ctx.fillStyle = sky; ctx.fillRect(40, 40, W - 80, 460);
    // Poussière
    ctx.fillStyle = 'rgba(234, 160, 112, 0.3)';
    for (let i = 0; i < 40; i++) {
      ctx.beginPath(); ctx.arc(40 + Math.random()*(W-80), 40 + Math.random()*460, 1 + Math.random()*3, 0, Math.PI*2); ctx.fill();
    }
    // Mont Olympe au loin
    ctx.fillStyle = '#8a4030';
    ctx.beginPath();
    ctx.moveTo(100, 500); ctx.lineTo(220, 300); ctx.lineTo(300, 320); ctx.lineTo(430, 260); ctx.lineTo(540, 500); ctx.closePath(); ctx.fill();
    // Ombres montagne
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.beginPath(); ctx.moveTo(220, 300); ctx.lineTo(300, 320); ctx.lineTo(300, 500); ctx.lineTo(220, 500); ctx.closePath(); ctx.fill();
    // Sol rouge
    const ground = ctx.createLinearGradient(0, 500, 0, 650);
    ground.addColorStop(0, '#8a4030'); ground.addColorStop(1, '#4a2018');
    ctx.fillStyle = ground; ctx.fillRect(40, 500, W - 80, 150);
    // Rochers
    ctx.fillStyle = '#5a2820';
    [[120, 560, 20], [240, 590, 14], [380, 570, 18], [490, 600, 12]].forEach(([x,y,r]) => {
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI*2); ctx.fill();
    });
    // Modules du village (trois dômes)
    [[180, 540], [320, 530], [440, 545]].forEach(([x, y], i) => {
      // Dôme
      const dome = ctx.createRadialGradient(x - 10, y - 15, 5, x, y, 48);
      dome.addColorStop(0, '#e4d0a0'); dome.addColorStop(1, '#8a7050');
      ctx.fillStyle = dome;
      ctx.beginPath(); ctx.arc(x, y, 42, Math.PI, 0); ctx.fill();
      // Base
      ctx.fillStyle = '#4a4028';
      ctx.fillRect(x - 42, y, 84, 16);
      // Hublot
      ctx.fillStyle = 'rgba(80, 200, 255, 0.85)';
      ctx.beginPath(); ctx.arc(x, y - 18, 8, 0, Math.PI*2); ctx.fill();
      // Antenne
      ctx.strokeStyle = '#2a2018'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, y - 40); ctx.lineTo(x, y - 60); ctx.stroke();
      ctx.fillStyle = '#ff6a3a';
      ctx.beginPath(); ctx.arc(x, y - 62, 3, 0, Math.PI*2); ctx.fill();
    });
    // Astronaute au premier plan
    ctx.save();
    ctx.translate(560, 580);
    ctx.fillStyle = '#efe4c3';
    // Corps
    ctx.beginPath(); ctx.ellipse(0, 0, 10, 22, 0, 0, Math.PI*2); ctx.fill();
    // Casque
    ctx.beginPath(); ctx.arc(0, -25, 11, 0, Math.PI*2); ctx.fill();
    // Visière
    ctx.fillStyle = 'rgba(80, 200, 255, 0.85)';
    ctx.beginPath(); ctx.arc(0, -25, 7, 0, Math.PI*2); ctx.fill();
    // Jambes
    ctx.fillStyle = '#efe4c3';
    ctx.fillRect(-7, 20, 5, 22); ctx.fillRect(2, 20, 5, 22);
    ctx.restore();
    // Petite Terre bleue dans le ciel
    ctx.fillStyle = '#4a9bc7';
    ctx.beginPath(); ctx.arc(500, 120, 7, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = 'rgba(74, 155, 199, 0.3)';
    ctx.beginPath(); ctx.arc(500, 120, 12, 0, Math.PI*2); ctx.fill();
  },

  jardin(ctx) {
    // Fond intérieur de dôme
    const bg = ctx.createRadialGradient(W/2, 300, 60, W/2, 400, 350);
    bg.addColorStop(0, '#60d078'); bg.addColorStop(0.5, '#2a8a4a'); bg.addColorStop(1, '#0a1a28');
    ctx.fillStyle = bg; ctx.fillRect(40, 40, W - 80, 610);
    // Verrière du dôme (arcs blancs)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)'; ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.moveTo(40 + i * 70, 40);
      ctx.quadraticCurveTo(W/2 + (i - 4) * 10, 90 + Math.abs(i - 4) * 25, W/2, 100);
      ctx.stroke();
    }
    // Arcs horizontaux
    for (let r = 100; r < 500; r += 70) {
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.08 - r/8000})`;
      ctx.beginPath(); ctx.arc(W/2, 100, r, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
    }
    // Tomates en bacs
    const bacs = [[140, 480], [320, 500], [490, 475]];
    bacs.forEach(([x, y]) => {
      // Bac métal
      ctx.fillStyle = '#4a4a5a';
      ctx.fillRect(x - 70, y, 140, 50);
      ctx.fillStyle = '#2a2a3a';
      ctx.fillRect(x - 70, y, 140, 8);
      // Terre
      ctx.fillStyle = '#4a2818';
      ctx.fillRect(x - 65, y + 8, 130, 10);
      // Plant
      ctx.strokeStyle = '#2a5a2a'; ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(x + i * 20, y + 8); ctx.lineTo(x + i * 20 + (Math.random() - 0.5)*10, y - 80); ctx.stroke();
      }
      // Feuilles
      ctx.fillStyle = '#4ac860';
      for (let i = 0; i < 18; i++) {
        const lx = x + (Math.random() - 0.5) * 100;
        const ly = y - 20 - Math.random() * 60;
        ctx.beginPath(); ctx.ellipse(lx, ly, 8, 5, Math.random()*Math.PI, 0, Math.PI*2); ctx.fill();
      }
      // Tomates
      ctx.fillStyle = '#ff4a3a';
      for (let i = 0; i < 6; i++) {
        const tx = x + (Math.random() - 0.5) * 90;
        const ty = y - 10 - Math.random() * 50;
        ctx.beginPath(); ctx.arc(tx, ty, 6, 0, Math.PI*2); ctx.fill();
      }
    });
    // Lampes LED violettes au plafond
    [180, 320, 460].forEach(x => {
      ctx.strokeStyle = '#2a2a3a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, 100); ctx.lineTo(x, 180); ctx.stroke();
      const lamp = ctx.createRadialGradient(x, 200, 5, x, 220, 80);
      lamp.addColorStop(0, '#d090ff'); lamp.addColorStop(1, 'rgba(208, 144, 255, 0)');
      ctx.fillStyle = lamp;
      ctx.fillRect(x - 80, 180, 160, 100);
      ctx.fillStyle = '#d090ff';
      ctx.fillRect(x - 18, 180, 36, 8);
    });
    // Astronaute vu de dos devant un bac
    ctx.save();
    ctx.translate(W/2, 420);
    ctx.fillStyle = '#efe4c3';
    ctx.beginPath(); ctx.ellipse(0, 0, 14, 28, 0, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -32, 14, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = 'rgba(100, 100, 100, 0.4)';
    ctx.beginPath(); ctx.arc(0, -32, 8, 0, Math.PI*2); ctx.fill();
    ctx.restore();
  },
};

/* ================================================================== */
/*  Entrée publique                                                   */
/* ================================================================== */

/**
 * Peint l'œuvre complète (scène + cadre + cartel + grain) et retourne
 * la texture Three.js prête à poser sur un mesh.
 */
export function paintArtwork(THREE, o, salleColor) {
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');

  frame(ctx, salleColor);

  // Zone de scène (au-dessus du cartel)
  ctx.save();
  ctx.beginPath();
  ctx.rect(30, 30, W - 60, H - 200);
  ctx.clip();
  (SCENES[o.visuel] || SCENES.atlas)(ctx, o, salleColor);
  ctx.restore();

  // Vignette uniquement sur la scène
  ctx.save();
  ctx.beginPath();
  ctx.rect(30, 30, W - 60, H - 200);
  ctx.clip();
  addVignette(ctx);
  ctx.restore();

  cartouche(ctx, o, salleColor);
  addGrain(ctx, 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
