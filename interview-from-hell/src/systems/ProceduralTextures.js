import * as THREE from 'three';

const cache = new Map();

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function getMarbleTexture() {
  if (cache.has('marble')) return cache.get('marble');
  const c = makeCanvas(1024, 1024);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#E8E6E1';
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle tile grid
  ctx.strokeStyle = 'rgba(130, 128, 120, 0.22)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 1024; i += 256) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 1024); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(1024, i); ctx.stroke();
  }

  // Organic veins
  for (let v = 0; v < 26; v++) {
    let x = Math.random() * 1024;
    let y = Math.random() * 1024;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = `rgba(${105 + Math.random() * 35}, ${105 + Math.random() * 30}, ${108 + Math.random() * 25}, ${0.07 + Math.random() * 0.14})`;
    ctx.lineWidth = 1 + Math.random() * 5;
    for (let s = 0; s < 14; s++) {
      x += (Math.random() - 0.35) * 110;
      y += (Math.random() - 0.2) * 90;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set('marble', tex);
  return tex;
}

export function getWalnutTexture() {
  if (cache.has('walnut')) return cache.get('walnut');
  const c = makeCanvas(1024, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#4E3424';
  ctx.fillRect(0, 0, 1024, 512);

  for (let y = 0; y < 512; y += 2) {
    const tone = Math.sin(y * 0.08) * 12 + Math.sin(y * 0.31) * 5 + (Math.random() - 0.5) * 8;
    const r = Math.max(40, Math.min(125, 76 + tone));
    const g = Math.max(26, Math.min(86, 51 + tone * 0.68));
    const b = Math.max(18, Math.min(60, 35 + tone * 0.48));
    ctx.fillStyle = `rgb(${r|0},${g|0},${b|0})`;
    ctx.fillRect(0, y, 1024, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set('walnut', tex);
  return tex;
}

export function getCitySkylineTexture() {
  if (cache.has('skyline')) return cache.get('skyline');
  const c = makeCanvas(1600, 720);
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, '#4E7AA8');
  grad.addColorStop(0.45, '#9AB8D4');
  grad.addColorStop(0.75, '#E4D4BE');
  grad.addColorStop(1, '#B8A89A');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1600, 720);

  // Soft golden sun haze
  const sun = ctx.createRadialGradient(1180, 360, 15, 1180, 360, 380);
  sun.addColorStop(0, 'rgba(255, 245, 215, 0.92)');
  sun.addColorStop(0.4, 'rgba(255, 224, 172, 0.25)');
  sun.addColorStop(1, 'rgba(255, 224, 172, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, 1600, 720);

  // Distant silhouettes
  for (let layer = 0; layer < 2; layer++) {
    let x = -20;
    while (x < 1640) {
      const w = 48 + Math.random() * 95;
      const h = (layer === 0 ? 180 : 120) + Math.random() * (layer === 0 ? 310 : 250);
      const y = 720 - h;
      ctx.fillStyle = layer === 0 ? 'rgba(92,108,128,0.55)' : '#4A5666';
      ctx.fillRect(x, y, w, h);

      // Glass window grids
      ctx.fillStyle = layer === 0 ? 'rgba(218,232,248,0.22)' : 'rgba(235,240,248,0.34)';
      for (let wx = x + 6; wx < x + w - 8; wx += 12) {
        for (let wy = y + 10; wy < 700; wy += 16) {
          if (Math.random() > 0.25) {
            ctx.fillRect(wx, wy, 7, 10);
          }
        }
      }
      x += w + (Math.random() * 14);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set('skyline', tex);
  return tex;
}

export function getResumeTexture(wet = false) {
  const key = wet ? 'resume_wet' : 'resume_dry';
  if (cache.has(key)) return cache.get(key);
  const c = makeCanvas(512, 680);
  const ctx = c.getContext('2d');
  ctx.fillStyle = wet ? '#DEE5EC' : '#F8F6F1';
  ctx.fillRect(0, 0, 512, 680);

  ctx.fillStyle = '#18202B';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('ALEX MORGAN', 44, 72);
  ctx.fillStyle = '#566475';
  ctx.font = '16px sans-serif';
  ctx.fillText('Software Engineer Candidate · alex.morgan@email.com', 44, 102);

  ctx.fillStyle = '#7AA6CE';
  ctx.fillRect(44, 120, 424, 3);

  const sections = [
    ['EDUCATION', 'B.S. Computer Science — State University (2022–2026)', 'GPA 3.7 · Capstone: Distributed Chat Engine'],
    ['EXPERIENCE', 'Junior Dev Intern — Northstar Labs', '• Shipped React & Node dashboard serving 12K users', '• Reduced API cold-start latency by 38%'],
    ['SKILLS', 'JavaScript · TypeScript · React · Three.js · Python · SQL'],
    ['INTERESTS', 'Maintaining eye contact · Not spilling water · Chairs'],
  ];

  let y = 168;
  for (const [heading, ...lines] of sections) {
    ctx.fillStyle = '#1D2736';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(heading, 44, y);
    y += 28;
    ctx.fillStyle = wet ? '#4F657E' : '#3C4654';
    ctx.font = '15px sans-serif';
    for (const line of lines) {
      ctx.fillText(line, 44, y);
      y += 24;
    }
    y += 20;
  }

  if (wet) {
    // Smudged ink blotch
    const blot = ctx.createRadialGradient(255, 340, 20, 255, 340, 175);
    blot.addColorStop(0, 'rgba(92, 134, 178, 0.55)');
    blot.addColorStop(0.7, 'rgba(130, 162, 196, 0.25)');
    blot.addColorStop(1, 'rgba(130, 162, 196, 0)');
    ctx.fillStyle = blot;
    ctx.fillRect(0, 0, 512, 680);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

export function getSignTexture(code, label, accent = '#C8A96B') {
  const key = `sign_${code}_${label}`;
  if (cache.has(key)) return cache.get(key);
  const c = makeCanvas(512, 160);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#111419';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.fillStyle = accent;
  ctx.font = 'bold 48px Georgia, serif';
  ctx.fillText(code, 32, 78);
  ctx.fillStyle = '#F2F4F7';
  ctx.font = '500 28px sans-serif';
  ctx.fillText(label, 32, 122);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

export function getLogoWallTexture() {
  if (cache.has('logo')) return cache.get('logo');
  const c = makeCanvas(1024, 320);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 1024, 320);
  ctx.fillStyle = '#D6BD84';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('VANTAGE', 512, 145);
  ctx.fillStyle = '#E8ECF2';
  ctx.font = '300 32px sans-serif';
  ctx.fillText('G L O B A L   H O L D I N G S', 512, 208);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set('logo', tex);
  return tex;
}

export function getLaptopScreenTexture(variant = 'notes') {
  const key = `laptop_${variant}`;
  if (cache.has(key)) return cache.get(key);
  const c = makeCanvas(512, 320);
  const ctx = c.getContext('2d');
  ctx.fillStyle = variant === 'wet' ? '#132B3A' : '#121821';
  ctx.fillRect(0, 0, 512, 320);
  ctx.fillStyle = '#7AA6CE';
  ctx.fillRect(0, 0, 512, 34);
  ctx.fillStyle = '#0D1117';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(variant === 'wet' ? 'CRITICAL: LIQUID DETECTED' : 'CANDIDATE EVALUATION — LIVE', 18, 22);

  if (variant === 'wet') {
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = `rgba(${100 + Math.random()*155}, ${180 + Math.random()*75}, 255, 0.7)`;
      ctx.fillRect(Math.random()*512, Math.random()*320, Math.random()*90, 4 + Math.random()*18);
    }
  } else {
    const lines = [
      'Candidate: Alex Morgan (Req #403)',
      'Handshake Score:    [EVALUATING]',
      'Posture Alignment:  [WATCHING]',
      'Eye Contact Risk:   HIGH',
      'Resume Dryness:     100%',
      'Notes: Keep watching...',
    ];
    ctx.fillStyle = '#C8D3E0';
    ctx.font = '18px monospace';
    lines.forEach((l, idx) => ctx.fillText(l, 26, 86 + idx * 36));
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

export function getFloorSignTexture(text) {
  const key = `fl_${text}`;
  if (cache.has(key)) return cache.get(key);
  const c = makeCanvas(256, 96);
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(20, 26, 34, 0.85)';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#C8A96B';
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, 248, 88);
  ctx.fillStyle = '#F3E5C2';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, 128, 60);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}
