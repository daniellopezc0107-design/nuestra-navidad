/* =========================================================
   Efectos visuales: cielo con nieve, luces, pétalos,
   corazones, avisos y fuegos artificiales.
   ========================================================= */
export const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s) => document.querySelector(s);

// ---------- cielo con estrellas y nieve ----------
export function cielo() {
  const c = $('#cielo');
  const ctx = c.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let W = 0;
  let H = 0;
  let copos = [];
  let estrellas = [];
  const copo = (alAzar) => ({
    x: Math.random() * W, y: alAzar ? Math.random() * H : -8,
    r: Math.random() * 2.3 + 0.7, v: Math.random() * 0.5 + 0.4,
    f: Math.random() * Math.PI * 2, o: Math.random() * 0.5 + 0.45
  });
  function medir() {
    W = window.innerWidth;
    H = window.innerHeight;
    c.width = W * dpr;
    c.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    estrellas = Array.from({ length: Math.round((W * H) / 7000) }, () => ({
      x: Math.random() * W, y: Math.random() * H * 0.75,
      r: Math.random() * 1.1 + 0.3, f: Math.random() * 6.28, v: 0.01 + Math.random() * 0.03
    }));
    const n = reducido ? 0 : Math.min(170, Math.round((W * H) / 8000));
    while (copos.length < n) copos.push(copo(true));
    copos.length = n;
  }
  let antes = performance.now();
  function paso(ahora) {
    const dt = Math.min(3, (ahora - antes) / 16.67);
    antes = ahora;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    for (const e of estrellas) {
      e.f += e.v * dt;
      ctx.globalAlpha = 0.25 + 0.55 * Math.sin(e.f) ** 2;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const p of copos) {
      p.y += p.v * (0.6 + p.r * 0.45) * dt;
      p.f += 0.012 * dt;
      p.x += Math.sin(p.f) * 0.35 * dt;
      if (p.y > H + 6 || p.x < -10 || p.x > W + 10) Object.assign(p, copo(false));
      ctx.globalAlpha = p.o;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(paso);
  }
  medir();
  window.addEventListener('resize', medir);
  requestAnimationFrame(paso);
}

// ---------- guirnalda de luces ----------
function dibujarGuirnalda() {
  const w = window.innerWidth;
  const paso = w < 600 ? 46 : 60;
  const n = Math.ceil(w / paso) + 1;
  const colores = ['#ff4d5e', '#ffd447', '#46c8ff', '#6dff8a', '#ff7ad9', '#ffa94d'];
  let cable = 'M0,6';
  let bombillos = '';
  for (let k = 0; k < n; k++) {
    const x0 = k * paso;
    const xm = x0 + paso / 2;
    cable += ` Q${xm},30 ${x0 + paso},6`;
    const c = colores[k % colores.length];
    bombillos += `<g class="bombillo" style="--t:${((k * 0.37) % 2.4).toFixed(2)}s" transform="translate(${xm} 18)">` +
      `<circle cy="11" r="11" fill="${c}" opacity=".35" filter="url(#difuso)"/>` +
      '<rect x="-3" y="-1" width="6" height="5" rx="1" fill="#2c3a2a"/>' +
      `<ellipse cy="10" rx="5" ry="7.5" fill="${c}"/>` +
      '<ellipse cx="-1.6" cy="7.5" rx="1.4" ry="2.6" fill="#fff" opacity=".6"/></g>';
  }
  $('#guirnalda').innerHTML = `<svg width="${w}" height="56" viewBox="0 0 ${w} 56">` +
    '<defs><filter id="difuso" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="4"/></filter></defs>' +
    `<path d="${cable}" fill="none" stroke="#1d2b22" stroke-width="2"/>${bombillos}</svg>`;
}

export function guirnalda() {
  dibujarGuirnalda();
  let ancho = window.innerWidth;
  let t = null;
  window.addEventListener('resize', () => {
    if (window.innerWidth === ancho) return;
    ancho = window.innerWidth;
    clearTimeout(t);
    t = setTimeout(dibujarGuirnalda, 200);
  });
}

// ---------- pétalos que salen volando ----------
export function estallido(x, y, colores, n = 16) {
  if (reducido) return;
  for (let i = 0; i < n; i++) {
    const e = document.createElement('i');
    e.className = 'particula';
    const ang = Math.random() * Math.PI * 2;
    const dist = 50 + Math.random() * 90;
    e.style.left = x + 'px';
    e.style.top = y + 'px';
    e.style.background = colores[i % colores.length];
    e.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
    e.style.setProperty('--dy', Math.sin(ang) * dist + 30 + 'px');
    e.style.setProperty('--r', Math.random() * 540 - 270 + 'deg');
    document.body.appendChild(e);
    setTimeout(() => e.remove(), 1300);
  }
}

// ---------- corazones que suben (devuelve una función para detenerlos) ----------
export function lluviaCorazones(contenedor) {
  if (reducido) return () => {};
  const tonos = ['#ff4d6d', '#ff8fab', '#ffd447', '#e8304a', '#ffc2d1'];
  const t = setInterval(() => {
    const h = document.createElement('span');
    h.className = 'corazon';
    h.textContent = '❤';
    h.style.left = Math.random() * 100 + '%';
    h.style.fontSize = 12 + Math.random() * 22 + 'px';
    h.style.color = tonos[Math.floor(Math.random() * tonos.length)];
    h.style.animationDuration = 6 + Math.random() * 4 + 's';
    h.style.setProperty('--x', Math.random() * 80 - 40 + 'px');
    h.style.setProperty('--g', Math.random() * 60 - 30 + 'deg');
    contenedor.appendChild(h);
    setTimeout(() => h.remove(), 10500);
  }, 380);
  return () => clearInterval(t);
}

// ---------- aviso pequeño abajo ----------
let avisoT = null;
export function avisar(texto, ms = 4200) {
  const a = $('#aviso');
  a.textContent = texto;
  a.classList.add('visible');
  clearTimeout(avisoT);
  avisoT = setTimeout(() => a.classList.remove('visible'), ms);
}

// ---------- fuegos artificiales ----------
export function fuegosArtificiales(segundos = 8) {
  if (reducido) return;
  const c = document.createElement('canvas');
  c.className = 'fuegos';
  document.body.appendChild(c);
  const ctx = c.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let W = 0;
  let H = 0;
  const medir = () => {
    W = window.innerWidth;
    H = window.innerHeight;
    c.width = W * dpr;
    c.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  medir();
  window.addEventListener('resize', medir);

  const colores = ['#ff4d6d', '#ffd447', '#7dd3fc', '#c084fc', '#ffffff', '#4ade80', '#fb923c', '#ff8fab'];
  const azar = (a) => a[Math.floor(Math.random() * a.length)];
  const cohetes = [];
  const chispas = [];
  const fin = performance.now() + segundos * 1000;
  let ultimo = 0;
  let antes = performance.now();

  const lanzar = () => cohetes.push({
    x: W * (0.15 + Math.random() * 0.7), y: H + 10,
    vx: (Math.random() - 0.5) * 1.2, vy: -(H * 0.011 + Math.random() * H * 0.005),
    alto: H * (0.12 + Math.random() * 0.32), color: azar(colores)
  });
  const explotar = (r) => {
    const n = 60 + Math.floor(Math.random() * 40);
    const dos = Math.random() < 0.4 ? azar(colores) : null;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.2;
      const v = 1.2 + Math.random() * 3.4;
      chispas.push({
        x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        vida: 1, decae: 0.011 + Math.random() * 0.01, color: dos && i % 2 ? dos : r.color
      });
    }
  };

  function paso(ahora) {
    const dt = Math.min(3, (ahora - antes) / 16.67);
    antes = ahora;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';

    if (ahora < fin && ahora - ultimo > 420) {
      lanzar();
      if (Math.random() < 0.35) lanzar();
      ultimo = ahora;
    }
    for (let i = cohetes.length - 1; i >= 0; i--) {
      const r = cohetes[i];
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      ctx.globalAlpha = 1;
      ctx.fillStyle = r.color;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 2.4, 0, Math.PI * 2);
      ctx.fill();
      if (r.y <= r.alto) {
        explotar(r);
        cohetes.splice(i, 1);
      }
    }
    for (let i = chispas.length - 1; i >= 0; i--) {
      const p = chispas[i];
      p.vx *= 0.985;
      p.vy = p.vy * 0.985 + 0.035 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vida -= p.decae * dt;
      if (p.vida <= 0) {
        chispas.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = p.vida;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (ahora > fin && !cohetes.length && !chispas.length) {
      window.removeEventListener('resize', medir);
      c.remove();
      return;
    }
    requestAnimationFrame(paso);
  }
  requestAnimationFrame(paso);
}
