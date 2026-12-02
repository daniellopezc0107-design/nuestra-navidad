/* =========================================================
   El ramo de recuerdos en 3D 🌹 (la sorpresa del día 24).
   No necesitas tocar este archivo: todo lo personalizable
   está en datos.js
   ========================================================= */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { estallido, reducido } from './efectos.js';

const clamp = THREE.MathUtils.clamp;

// Colores de las flores: base del pétalo → centro → punta
const PALETAS = {
  rojo:    ['#3f040d', '#a30d26', '#e33a57'],
  rosado:  ['#9c2d57', '#e27a9e', '#ffd0dd'],
  blanco:  ['#a99c86', '#eee6d9', '#ffffff'],
  durazno: ['#a84a26', '#f0a07a', '#ffdcc8'],
  lila:    ['#53307f', '#a07fcc', '#e6d9f8'],
  dorado:  ['#94600a', '#eeb43c', '#ffeaa8']
};

// Números "al azar" pero siempre iguales, para que el ramo se vea igual cada vez
function azar(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* =========================================================
   1. GEOMETRÍA DE LAS FLORES
   ========================================================= */
const colorTmp = new THREE.Color();

// Un pétalo curvo (como una cucharita). Crece hacia +Y, su "copa" mira hacia -Z.
function geoPetalo(o, paleta) {
  const { ancho = 1, largo = 1, copa = 0.4, rizo = 0.2, punta = 0, segU = 6, segV = 8 } = o;
  const g = new THREE.PlaneGeometry(1, 1, segU, segV);
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const [ca, cb, cc] = paleta.map((h) => new THREE.Color(h));
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i);
    const v = pos.getY(i) + 0.5;
    const redondo = 0.35 + 0.65 * Math.sin(Math.PI * v * 0.85);
    const puntudo = 0.05 + 0.95 * Math.sin(Math.PI * Math.pow(v, 0.75));
    const w = redondo * (1 - punta) + puntudo * punta;
    const xu = u * w;
    const vv = v * (1 - (1 - punta) * 0.22 * (2 * u) ** 2 * v ** 3);
    pos.setXYZ(i, xu * ancho, vv * largo, -copa * ancho * (2 * xu) ** 2 * 0.5 + rizo * largo * v ** 3);
    if (v < 0.5) colorTmp.copy(ca).lerp(cb, v / 0.5);
    else colorTmp.copy(cb).lerp(cc, (v - 0.5) / 0.5);
    col[i * 3] = colorTmp.r;
    col[i * 3 + 1] = colorTmp.g;
    col[i * 3 + 2] = colorTmp.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

// Coloca una copia del pétalo: girada alrededor del centro y abierta hacia afuera
function colocar(geo, giro, separacion, apertura) {
  const m = new THREE.Matrix4().makeRotationY(giro)
    .multiply(new THREE.Matrix4().makeTranslation(0, 0, separacion))
    .multiply(new THREE.Matrix4().makeRotationX(apertura));
  return geo.clone().applyMatrix4(m);
}

function pintar(geo, hex) {
  const c = new THREE.Color(hex);
  const n = geo.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

function unir(piezas, escala) {
  const g = mergeGeometries(piezas);
  piezas.forEach((p) => p.dispose());
  g.scale(escala, escala, escala);
  return g;
}

const VERDES = ['#163d1e', '#24592b', '#3f7f3f'];

function geoRosa(paleta) {
  const piezas = [];
  const capas = [
    { n: 3, e: 0.5, a: 0.05, r: 0.015, copa: 1.0, rizo: 0.0 },
    { n: 4, e: 0.66, a: 0.22, r: 0.03, copa: 0.8, rizo: 0.06 },
    { n: 5, e: 0.82, a: 0.48, r: 0.05, copa: 0.6, rizo: 0.16 },
    { n: 6, e: 0.95, a: 0.82, r: 0.07, copa: 0.48, rizo: 0.28 },
    { n: 7, e: 1.02, a: 1.12, r: 0.09, copa: 0.38, rizo: 0.38 }
  ];
  capas.forEach((c, L) => {
    const base = geoPetalo({ ancho: 0.92 * c.e, largo: c.e, copa: c.copa, rizo: c.rizo }, paleta);
    for (let k = 0; k < c.n; k++) piezas.push(colocar(base, (k / c.n) * Math.PI * 2 + L * 0.9, c.r, c.a));
    base.dispose();
  });
  const sepalo = geoPetalo({ ancho: 0.3, largo: 0.75, copa: 0.2, rizo: 0.1, punta: 1 }, VERDES);
  for (let k = 0; k < 5; k++) piezas.push(colocar(sepalo, (k / 5) * Math.PI * 2 + 0.3, 0.05, 1.75));
  sepalo.dispose();
  return unir(piezas, 0.32);
}

function geoPascua() {
  const rojo = ['#5e0714', '#b80f26', '#ec2c44'];
  const piezas = [];
  const hoja = geoPetalo({ ancho: 0.45, largo: 1.0, copa: 0.15, rizo: -0.05, punta: 1 }, VERDES);
  for (let k = 0; k < 4; k++) piezas.push(colocar(hoja, (k / 4) * Math.PI * 2 + 0.35, 0.02, 1.5));
  const b1 = geoPetalo({ ancho: 0.42, largo: 1.05, copa: 0.18, rizo: -0.06, punta: 1 }, rojo);
  for (let k = 0; k < 7; k++) piezas.push(colocar(b1, (k / 7) * Math.PI * 2, 0.04, 1.32));
  const b2 = geoPetalo({ ancho: 0.38, largo: 0.75, copa: 0.2, rizo: -0.02, punta: 1 }, rojo);
  for (let k = 0; k < 6; k++) piezas.push(colocar(b2, (k / 6) * Math.PI * 2 + 0.4, 0.03, 1.05));
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2;
    piezas.push(pintar(new THREE.SphereGeometry(0.055, 8, 6), '#eac43a').translate(Math.cos(a) * 0.08, 0.06, Math.sin(a) * 0.08));
  }
  [hoja, b1, b2].forEach((g) => g.dispose());
  return unir(piezas, 0.36);
}

function geoMargarita(paleta) {
  const piezas = [];
  const p = geoPetalo({ ancho: 0.26, largo: 0.95, copa: 0.35, rizo: -0.08, punta: 0.35 }, paleta);
  for (let k = 0; k < 16; k++) piezas.push(colocar(p, (k / 16) * Math.PI * 2, 0.1, 1.38));
  for (let k = 0; k < 16; k++) piezas.push(colocar(p, (k / 16) * Math.PI * 2 + 0.2, 0.08, 1.18));
  piezas.push(pintar(new THREE.SphereGeometry(0.2, 16, 10), '#f0b012').scale(1, 0.45, 1).translate(0, 0.04, 0));
  p.dispose();
  return unir(piezas, 0.32);
}

const cacheFlores = new Map();
function geoFlor(tipo, color) {
  const clave = tipo + ':' + color;
  if (!cacheFlores.has(clave)) {
    const g = tipo === 'pascua' ? geoPascua() : tipo === 'margarita' ? geoMargarita(PALETAS[color]) : geoRosa(PALETAS[color]);
    cacheFlores.set(clave, g);
  }
  return cacheFlores.get(clave);
}

/* =========================================================
   2. TEXTURAS DIBUJADAS (polaroids, corazones, brillo)
   ========================================================= */
function dibujarCorazon(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.3);
  ctx.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.3);
  ctx.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.8, x, y + s);
  ctx.bezierCurveTo(x, y + s * 0.8, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3);
  ctx.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.3);
  ctx.fill();
}

function lienzo(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function texturaDe(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const TW = 512;
const TH = 608;

function dibujarTarjeta(ctx, img, titulo, n, enfoque) {
  const P = 26;
  const S = TW - 2 * P;
  ctx.fillStyle = '#fbf8f1';
  ctx.fillRect(0, 0, TW, TH);
  if (img) {
    const iw = img.naturalWidth || img.videoWidth;
    const ih = img.naturalHeight || img.videoHeight;
    const s = Math.max(S / iw, S / ih);
    const w = iw * s;
    const h = ih * s;
    // "enfoque" = qué punto de la foto queda en el centro del cuadrado (0 a 1)
    const [fx, fy] = Array.isArray(enfoque) ? enfoque : [0.5, 0.5];
    const dx = clamp(S / 2 - fx * w, S - w, 0);
    const dy = clamp(S / 2 - fy * h, S - h, 0);
    ctx.save();
    ctx.beginPath();
    ctx.rect(P, P, S, S);
    ctx.clip();
    ctx.drawImage(img, P + dx, P + dy, w, h);
    ctx.restore();
  } else {
    const g = ctx.createLinearGradient(P, P, P + S, P + S);
    g.addColorStop(0, '#3a2440');
    g.addColorStop(1, '#1f1630');
    ctx.fillStyle = g;
    ctx.fillRect(P, P, S, S);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '110px serif';
    ctx.fillText('📷', TW / 2, P + S / 2 - 20);
    ctx.fillStyle = '#ffd98a';
    ctx.font = '600 36px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('Foto ' + n, TW / 2, P + S / 2 + 80);
  }
  ctx.fillStyle = '#8e1b2b';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let fs = 54;
  do {
    ctx.font = `700 ${fs}px Caveat, cursive`;
    fs -= 2;
  } while (ctx.measureText(titulo).width > TW - 40 && fs > 24);
  ctx.fillText(titulo, TW / 2, P + S + (TH - P - S) / 2 + 2);
}

function texturaReverso() {
  const [c, ctx] = lienzo(TW, TH);
  ctx.fillStyle = '#f6ecdc';
  ctx.fillRect(0, 0, TW, TH);
  ctx.fillStyle = '#ecc9cf';
  for (let y = 20; y < TH; y += 64) {
    for (let x = ((y / 64) % 2) * 32 + 16; x < TW; x += 64) dibujarCorazon(ctx, x, y, 22);
  }
  ctx.fillStyle = '#c8213c';
  dibujarCorazon(ctx, TW / 2, TH / 2 - 90, 150);
  ctx.fillStyle = '#8e1b2b';
  ctx.textAlign = 'center';
  ctx.font = '64px "Great Vibes", cursive';
  ctx.fillText('Para ti', TW / 2, TH / 2 + 130);
  return texturaDe(c);
}

function texturaSello() {
  const [c, ctx] = lienzo(128, 128);
  ctx.fillStyle = '#fff8e6';
  ctx.beginPath();
  ctx.arc(64, 64, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#e9b949';
  ctx.stroke();
  ctx.fillStyle = '#c8213c';
  dibujarCorazon(ctx, 64, 36, 58);
  return texturaDe(c);
}

function texturaParticula() {
  const [c, ctx] = lienzo(64, 64);
  ctx.shadowColor = '#fff';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#fff';
  dibujarCorazon(ctx, 32, 14, 36);
  return texturaDe(c);
}

function texturaBrillo() {
  const [c, ctx] = lienzo(256, 256);
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255, 214, 230, 0.9)');
  g.addColorStop(0.35, 'rgba(255, 170, 200, 0.35)');
  g.addColorStop(1, 'rgba(255, 170, 200, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return texturaDe(c);
}

const easeOutBack = (x) => 1 + 2.70158 * (x - 1) ** 3 + 1.70158 * (x - 1) ** 2;
const easeOutCubic = (x) => 1 - (1 - x) ** 3;
const avance = (t, delay, dur) => clamp((t - delay) / dur, 0, 1);
const DOMO = (r) => 1.12 - 0.6 * r * r; // altura de la "cúpula" de flores
const PAPEL_ABAJO = -1.45;

/* =========================================================
   3. EL RAMO
   crearRamo(contenedor, { D, recuerdos, alTocarFoto })
   Devuelve { empezar, pausar, marcarTarjeta, frenar } o null
   si el navegador no puede mostrar 3D.
   ========================================================= */
export function crearRamo(cont, { D = {}, recuerdos = [], alTocarFoto = () => {} } = {}) {
  let renderer = null;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (err) {
    console.error(err);
  }
  if (!renderer) {
    cont.innerHTML = '<p class="aviso-3d">Este navegador no puede mostrar el ramo en 3D 😢<br>Prueba abrirlo en Chrome, Safari o Edge.</p>';
    return null;
  }

  const RECUERDOS = recuerdos.slice(0, 12);
  const TOTAL = RECUERDOS.length;
  const rnd = azar(2512);

  const escena3d = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  const inclinacion = new THREE.Group();
  const ramo = new THREE.Group();
  inclinacion.add(ramo);
  escena3d.add(inclinacion);

  escena3d.add(new THREE.HemisphereLight(0xfff0e0, 0x2a1840, 1.25));
  const luzSol = new THREE.DirectionalLight(0xfff1dd, 2.4);
  luzSol.position.set(3, 5, 6);
  escena3d.add(luzSol);
  const luzContra = new THREE.DirectionalLight(0xff8fb8, 1.6);
  luzContra.position.set(-4, 2, -5);
  escena3d.add(luzContra);
  const luzAzul = new THREE.DirectionalLight(0x9ab8ff, 0.6);
  luzAzul.position.set(-5, -1, 3);
  escena3d.add(luzAzul);

  const matFlor = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide });
  const flores = [];
  const tarjetas = [];
  const tocables = [];
  const animaciones = [];

  // --- papel de envoltura (tipo ramo coreano) ---
  function radioPapel(y, alto, radioArriba) {
    const t = clamp((y - PAPEL_ABAJO) / (alto - PAPEL_ABAJO), 0, 1);
    return 0.05 + (radioArriba - 0.05) * Math.pow(t, 0.95) + 0.1 * t ** 5;
  }
  function geoPapel({ alto, radioArriba, ondas, amp, ampY, fase = 0, desde = 0, abertura = Math.PI * 2 }) {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const y = PAPEL_ABAJO + (i / 24) * (alto - PAPEL_ABAJO);
      pts.push(new THREE.Vector2(radioPapel(y, alto, radioArriba), y));
    }
    const g = new THREE.LatheGeometry(pts, Math.round(80 * abertura / (Math.PI * 2)), desde, abertura);
    const pos = g.attributes.position;
    const ondasY = Math.round(ondas / 2);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const k = ((y - PAPEL_ABAJO) / (alto - PAPEL_ABAJO)) ** 3;
      const th = Math.atan2(x, z);
      const f = 1 + amp * Math.sin(th * ondas + fase) * k;
      pos.setXYZ(i, x * f, y + ampY * Math.sin(th * ondasY + fase) * k, z * f);
    }
    g.computeVertexNormals();
    return g;
  }

  function crearEnvoltura() {
    const g = new THREE.Group();
    // tres hojas de papel en capas: rosa (completa), crema y vino (parciales)
    const adentro = { alto: 0.85, radioArriba: 1.2, ondas: 11, amp: 0.06, ampY: 0.08, fase: 1.2 };
    const medio = { alto: 0.62, radioArriba: 1.16, ondas: 7, amp: 0.05, ampY: 0.09, desde: 2.2, abertura: 4.6 };
    const afuera = { alto: 0.42, radioArriba: 1.12, ondas: 5, amp: 0.04, ampY: 0.07, fase: 0.6, desde: 5.1, abertura: 3.3 };
    const hoja = (o, color) => new THREE.Mesh(geoPapel(o),
      new THREE.MeshStandardMaterial({ color, roughness: 0.9, side: THREE.DoubleSide }));
    g.add(hoja(adentro, 0xefb3c1), hoja(medio, 0xf6ece0), hoja(afuera, 0x8c1630));

    // fondo verde para que no se vea vacío entre las flores
    const fondo = new THREE.Mesh(new THREE.CircleGeometry(radioPapel(0.5, adentro.alto, adentro.radioArriba) - 0.03, 48),
      new THREE.MeshStandardMaterial({ color: 0x15361c, roughness: 1 }));
    fondo.rotation.x = -Math.PI / 2;
    fondo.position.y = 0.5;
    g.add(fondo);

    // tallos que salen por abajo
    const matTallo = new THREE.MeshStandardMaterial({ color: 0x3d7a3a, roughness: 0.7 });
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2;
      const tallo = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.55, 8), matTallo);
      tallo.position.set(Math.cos(a) * 0.05, PAPEL_ABAJO - 0.12, Math.sin(a) * 0.05);
      tallo.rotation.set(Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12);
      g.add(tallo);
    }

    // moño de satín
    const matCinta = new THREE.MeshStandardMaterial({ color: 0xc4102c, roughness: 0.3, metalness: 0.12 });
    const yCinta = -0.62;
    const rCinta = radioPapel(yCinta, afuera.alto, afuera.radioArriba) + 0.02;
    const banda = new THREE.Mesh(new THREE.TorusGeometry(rCinta, 0.035, 10, 72), matCinta);
    banda.rotation.x = Math.PI / 2;
    banda.scale.z = 2.2;
    banda.position.y = yCinta;
    g.add(banda);

    const mono = new THREE.Group();
    mono.position.set(0, yCinta, rCinta + 0.03);
    for (const lado of [-1, 1]) {
      const lazo = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.04, 10, 32), matCinta);
      lazo.position.set(lado * 0.17, 0.05, 0);
      lazo.rotation.z = lado * -0.35;
      lazo.scale.set(1.25, 0.72, 0.6);
      mono.add(lazo);
      const cola = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.55, 0.018), matCinta);
      cola.position.set(lado * 0.1, -0.28, 0.01);
      cola.rotation.z = lado * 0.25;
      mono.add(cola);
    }
    const nudo = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), matCinta);
    nudo.scale.set(1, 0.9, 0.7);
    mono.add(nudo);
    g.add(mono);
    return g;
  }

  // --- hojas, gipsófila y bayas ---
  function crearRelleno() {
    const piezas = [];
    const hoja = geoPetalo({ ancho: 0.42, largo: 1, copa: 0.3, rizo: 0.12, punta: 1 }, VERDES);
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * Math.PI * 2 + rnd() * 0.2;
      const g = colocar(hoja, a, 0.82 + rnd() * 0.12, 0.95 + rnd() * 0.35);
      g.scale(0.5, 0.5, 0.5);
      g.translate(0, 0.52 + rnd() * 0.06, 0);
      piezas.push(g);
    }
    hoja.dispose();

    const bolita = (x, y, z, r, color) => piezas.push(pintar(new THREE.SphereGeometry(r, 7, 5), color).translate(x, y, z));
    for (let k = 0; k < 28; k++) {
      const r = 0.15 + rnd() * 0.85;
      const a = rnd() * Math.PI * 2;
      const cx = Math.cos(a) * r;
      const cz = Math.sin(a) * r;
      const cy = DOMO(r) + 0.08;
      for (let j = 0; j < 6; j++) {
        bolita(cx + (rnd() - 0.5) * 0.12, cy + rnd() * 0.06, cz + (rnd() - 0.5) * 0.12, 0.017 + rnd() * 0.01, '#fffaf0');
      }
    }
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2 + 0.2;
      const r = 0.88 + rnd() * 0.1;
      const cy = DOMO(r) + 0.05;
      for (const [dx, dy, dz] of [[0, 0, 0], [0.05, 0.02, 0.02], [0.01, 0.05, -0.03]]) {
        bolita(Math.cos(a) * r + dx, cy + dy, Math.sin(a) * r + dz, 0.035, '#c3102c');
      }
    }
    return new THREE.Mesh(mergeGeometries(piezas), matFlor);
  }

  // --- las flores del ramo ---
  function crearFlores() {
    const colores = (Array.isArray(D.coloresRosas) && D.coloresRosas.length ? D.coloresRosas : ['rojo'])
      .map((c) => (PALETAS[c] ? c : 'rojo'));
    const M = 21;
    let ci = 0;
    const arriba = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < M; i++) {
      const f = (i + 0.5) / M;
      const r = 0.86 * Math.sqrt(f);
      const a = i * 2.39996 + 0.5;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const y = DOMO(r);
      let tipo = 'rosa';
      if (i % 7 === 4) tipo = 'pascua';
      else if (i % 9 === 6) tipo = 'margarita';
      const color = tipo === 'rosa' ? colores[ci++ % colores.length] : tipo === 'margarita' ? 'blanco' : 'rojo';
      const flor = new THREE.Mesh(geoFlor(tipo, color), matFlor);
      flor.position.set(x, y, z);
      flor.quaternion.setFromUnitVectors(arriba, new THREE.Vector3(x * 1.1, 1, z * 1.1).normalize());
      flor.rotateY(rnd() * Math.PI * 2);
      const s = { rosa: 1, pascua: 0.95, margarita: 0.85 }[tipo] * (0.9 + rnd() * 0.22) * (i === 0 ? 1.15 : 1);
      flor.scale.setScalar(0.0001);
      flor.userData = { flor: true, s, paleta: tipo === 'pascua' ? PALETAS.rojo : PALETAS[color], rebote: -9 };
      ramo.add(flor);
      flores.push(flor);
      animaciones.push({ obj: flor, tipo: 'flor', delay: 0.55 + f * 1.1, dur: 0.75 });
    }
  }

  // --- las polaroids con sus fotos ---
  function crearTarjetas() {
    const ANCHO = 0.56;
    const geo = new THREE.PlaneGeometry(ANCHO, ANCHO * (TH / TW));
    const reverso = new THREE.MeshBasicMaterial({ map: texturaReverso(), toneMapped: false });
    const matSello = new THREE.MeshBasicMaterial({ map: texturaSello(), transparent: true, toneMapped: false });
    const matPalito = new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 0.8 });
    const alto = ANCHO * (TH / TW);

    RECUERDOS.forEach((rec, i) => {
      const ang = (i / TOTAL) * Math.PI * 2;
      const par = i % 2 === 0 || TOTAL < 5;
      const g = new THREE.Group();
      g.rotation.order = 'YXZ';
      const base = new THREE.Vector3(Math.sin(ang) * (par ? 0.92 : 0.74), par ? 1.52 : 1.78, Math.cos(ang) * (par ? 0.92 : 0.74));
      g.position.copy(base);
      g.rotation.set(0.24, ang, (rnd() - 0.5) * 0.16);

      const [canvas, ctx] = lienzo(TW, TH);
      const tex = texturaDe(canvas);
      const estado = { img: null };
      const titulo = rec.titulo || 'Recuerdo ' + (i + 1);
      const redibujar = () => {
        dibujarTarjeta(ctx, estado.img, titulo, i + 1, rec.enfoque);
        tex.needsUpdate = true;
      };
      redibujar();
      if (document.fonts) document.fonts.ready.then(redibujar);
      if (rec.foto && /\.(mp4|webm|mov|m4v)$/i.test(rec.foto)) {
        const v = document.createElement('video');
        v.muted = true;
        v.playsInline = true;
        v.preload = 'auto';
        v.addEventListener('loadeddata', () => { v.currentTime = Math.min(1, (v.duration || 2) / 2); }, { once: true });
        v.addEventListener('seeked', () => { estado.img = v; redibujar(); }, { once: true });
        v.src = rec.foto;
      } else if (rec.foto) {
        const img = new Image();
        img.onload = () => { estado.img = img; redibujar(); };
        img.src = rec.foto;
      }

      const frente = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
      frente.position.z = 0.003;
      const atras = new THREE.Mesh(geo, reverso);
      atras.rotation.y = Math.PI;
      atras.position.z = -0.003;
      const palito = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.95, 6), matPalito);
      palito.position.set(0, -alto / 2 - 0.45, -0.006);
      const sello = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.12), matSello);
      sello.position.set(ANCHO / 2 - 0.04, alto / 2 - 0.02, 0.008);
      sello.scale.setScalar(0.0001);
      g.add(frente, atras, palito, sello);

      frente.userData.tarjeta = i;
      atras.userData.tarjeta = i;
      tocables.push(frente, atras);
      g.scale.setScalar(0.0001);
      ramo.add(g);
      tarjetas.push({ grupo: g, base, sello, abierta: false, abiertaEn: 0 });
      animaciones.push({ obj: g, tipo: 'tarjeta', i, delay: 1.7 + i * 0.13, dur: 0.8 });
    });
  }

  // --- corazones que flotan alrededor ---
  function crearParticulas() {
    const n = 70;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const tonos = ['#ff4d6d', '#ff8fab', '#ffd447', '#ffffff', '#ff6b8b'].map((h) => new THREE.Color(h));
    const datos = [];
    for (let i = 0; i < n; i++) {
      datos.push({ a: rnd() * Math.PI * 2, r: 1.25 + rnd() * 1.1, y: -1.8 + rnd() * 4.2, v: 0.08 + rnd() * 0.18, w: (rnd() - 0.5) * 0.35 });
      const c = tonos[i % tonos.length];
      col.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.13, map: texturaParticula(), vertexColors: true, transparent: true,
      opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending
    });
    const puntos = new THREE.Points(geo, mat);
    puntos.userData.datos = datos;
    escena3d.add(puntos);
    return puntos;
  }

  function moverParticulas(dt) {
    const datos = particulas.userData.datos;
    const pos = particulas.geometry.attributes.position;
    for (let i = 0; i < datos.length; i++) {
      const d = datos[i];
      d.y += d.v * dt;
      d.a += d.w * dt;
      if (d.y > 2.5) d.y = -1.9;
      pos.setXYZ(i, Math.cos(d.a) * d.r, d.y, Math.sin(d.a) * d.r);
    }
    pos.needsUpdate = true;
  }

  // --- armar todo ---
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  cont.appendChild(renderer.domElement);

  const brillo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texturaBrillo(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  brillo.scale.set(6.5, 6.5, 1);
  brillo.position.set(0, 0.3, -2);
  escena3d.add(brillo);

  const envoltura = crearEnvoltura();
  envoltura.scale.setScalar(0.0001);
  ramo.add(envoltura);
  const relleno = crearRelleno();
  relleno.scale.setScalar(0.0001);
  ramo.add(relleno);
  crearFlores();
  crearTarjetas();
  const particulas = crearParticulas();

  /* ---------- animación, giro y toques ---------- */
  let activo = false;
  let raf = 0;
  let inicio = null;
  let antes = null;
  let reloj = 0;
  const velBase = 0.45 * (typeof D.velocidadGiro === 'number' ? D.velocidadGiro : 1) * (reducido ? 0.4 : 1);
  let velExtra = 0;
  let inclObjetivo = 0.12;
  let arrastre = null;
  let ventanaAbierta = false;

  function ajustar() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h);
    camara.aspect = w / h;
    const tan = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2));
    // espacio que ocupan el título (arriba) y los botones (abajo), en píxeles
    const arribaUI = 170;
    const abajoUI = 120;
    const reservado = clamp((arribaUI + abajoUI) / h, 0.2, 0.5);
    const mitadAlto = 2.0 / (1 - reservado);
    const mitadAncho = 1.55;
    const d = Math.max(mitadAlto / tan, mitadAncho / (tan * camara.aspect));
    const visible = d * tan;
    const bajar = ((arribaUI - abajoUI) / 2 / (h / 2)) * visible;
    camara.position.set(0, 0.3 + d * 0.2 + bajar, d);
    camara.lookAt(0, 0.1 + bajar, 0);
    camara.updateProjectionMatrix();
  }

  function cuadro() {
    if (!activo) {
      raf = 0;
      return;
    }
    const ahora = performance.now() / 1000;
    const dt = Math.min(0.05, ahora - (antes ?? ahora));
    antes = ahora;
    reloj = ahora;
    const t = reducido ? 99 : ahora - inicio;

    // crecimiento
    envoltura.scale.setScalar(Math.max(0.0001, easeOutBack(avance(t, 0, 0.9))));
    relleno.scale.setScalar(Math.max(0.0001, easeOutBack(avance(t, 0.4, 0.8))));
    particulas.material.opacity = 0.85 * avance(t, 2.2, 1.6);
    brillo.material.opacity = 0.42 * avance(t, 0.2, 1.5);
    for (const an of animaciones) {
      const p = avance(t, an.delay, an.dur);
      if (an.tipo === 'flor') {
        const ud = an.obj.userData;
        const k = ahora - ud.rebote;
        const salto = k < 0.6 ? 1 + 0.28 * Math.sin((k / 0.6) * Math.PI) * (1 - k / 0.6) : 1;
        an.obj.scale.setScalar(Math.max(0.0001, ud.s * easeOutBack(p) * salto));
      } else {
        const tj = tarjetas[an.i];
        const latido = tj.abierta ? 1 : 1 + 0.035 * Math.sin(ahora * 3 + an.i);
        an.obj.scale.setScalar(Math.max(0.0001, easeOutBack(p) * latido));
        an.obj.position.y = tj.base.y - (1 - easeOutCubic(p)) * 0.7 + Math.sin(ahora * 1.6 + an.i * 1.3) * 0.02;
        const ks = ahora - tj.abiertaEn;
        if (tj.abierta) tj.sello.scale.setScalar(Math.max(0.0001, easeOutBack(clamp(ks / 0.5, 0, 1))));
      }
    }

    // giro
    if (!arrastre) {
      const objetivo = ventanaAbierta ? velBase * 0.25 : velBase;
      ramo.rotation.y += (objetivo + velExtra) * dt;
      velExtra *= Math.exp(-dt * 1.6);
      inclObjetivo += (0.12 - inclObjetivo) * (1 - Math.exp(-dt * 1.5));
    }
    inclinacion.rotation.x += (inclObjetivo - inclinacion.rotation.x) * (1 - Math.exp(-dt * 6));
    ramo.position.y = Math.sin(ahora * 0.9) * 0.035;
    moverParticulas(dt);

    renderer.render(escena3d, camara);
    raf = requestAnimationFrame(cuadro);
  }

  const raycaster = new THREE.Raycaster();
  const puntero = new THREE.Vector2();
  function apuntar(e, objetos) {
    const r = renderer.domElement.getBoundingClientRect();
    puntero.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(puntero, camara);
    return raycaster.intersectObjects(objetos, false)[0] || null;
  }

  function tocar(e) {
    if (!activo) return;
    const hit = apuntar(e, [...tocables, ...flores]);
    if (!hit) return;
    const o = hit.object;
    if (o.userData.tarjeta != null) {
      estallido(e.clientX, e.clientY, ['#ff4d6d', '#ffd447', '#fff3c4', '#ff8fab'], 16);
      alTocarFoto(o.userData.tarjeta, e.clientX, e.clientY);
    } else if (o.userData.flor) {
      o.userData.rebote = reloj;
      estallido(e.clientX, e.clientY, [...o.userData.paleta, '#ffe9a8'], 14);
    }
  }

  const el = renderer.domElement;
  el.addEventListener('pointerdown', (e) => {
    const ahora = performance.now();
    arrastre = { t: ahora, lt: ahora, lx: e.clientX, ly: e.clientY, movido: 0 };
    velExtra = 0;
    el.setPointerCapture(e.pointerId);
    cont.classList.add('agarrando');
  });
  el.addEventListener('pointermove', (e) => {
    if (!arrastre) {
      if (e.pointerType === 'mouse' && activo) cont.classList.toggle('sobre-foto', !!apuntar(e, tocables));
      return;
    }
    const ahora = performance.now();
    const dx = e.clientX - arrastre.lx;
    const dy = e.clientY - arrastre.ly;
    arrastre.movido += Math.abs(dx) + Math.abs(dy);
    const giro = dx * 0.009;
    ramo.rotation.y += giro;
    const dts = Math.max(8, ahora - arrastre.lt) / 1000;
    velExtra = clamp(velExtra * 0.5 + (giro / dts) * 0.5, -9, 9);
    inclObjetivo = clamp(inclObjetivo + dy * 0.004, -0.25, 0.5);
    arrastre.lx = e.clientX;
    arrastre.ly = e.clientY;
    arrastre.lt = ahora;
  });
  el.addEventListener('pointerup', (e) => {
    if (!arrastre) return;
    const ahora = performance.now();
    const fueToque = arrastre.movido < 10 && ahora - arrastre.t < 500;
    if (ahora - arrastre.lt > 90 || fueToque) velExtra = 0;
    arrastre = null;
    cont.classList.remove('agarrando');
    if (fueToque) tocar(e);
  });
  el.addEventListener('pointercancel', () => {
    arrastre = null;
    cont.classList.remove('agarrando');
  });

  window.addEventListener('resize', ajustar);
  ajustar();

  return {
    /** Muestra el ramo y repite la animación de "florecer". */
    empezar() {
      ajustar();
      inicio = performance.now() / 1000;
      antes = null;
      velExtra = 0;
      ramo.rotation.y = -0.35;
      inclinacion.rotation.x = 0.12;
      activo = true;
      if (!raf) raf = requestAnimationFrame(cuadro);
    },
    /** Detiene el dibujo (para no gastar batería cuando no se ve). */
    pausar() {
      activo = false;
    },
    /** Pone el sellito de "ya la viste" en una polaroid. */
    marcarTarjeta(i, inmediato = false) {
      const tj = tarjetas[i];
      if (!tj || tj.abierta) return;
      tj.abierta = true;
      tj.abiertaEn = inmediato ? -1e9 : performance.now() / 1000 + 0.6;
    },
    /** Gira más lento mientras hay una ventana abierta encima. */
    frenar(si) {
      ventanaAbierta = !!si;
    }
  };
}
