/* =========================================================
   EL CANDADO 🔒 (solo en la versión de internet)

   En GitHub las fotos, la música y los textos están cifrados.
   Aquí ella contesta la pregunta secreta, se descifra todo en
   su navegador y recién ahí arranca el calendario.
   Esta computadora recuerda la llave para no preguntarle otra vez.
   ========================================================= */
const LLAVE_GUARDADA = 'adviento:llave';
const MODO_TU = 'adviento:yo';

const $ = (s) => document.querySelector(s);
const enBytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const enTexto = (bytes) => btoa(String.fromCharCode(...bytes));
// "Respuesta ", "respuésta" y "RESPUESTA!" cuentan como la misma respuesta
const normalizar = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

const abrirCaja = (llave, bytes) =>
  crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.subarray(0, 12) }, llave, bytes.subarray(12));

async function traer(ruta) {
  const r = await fetch(ruta, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`No se pudo cargar ${ruta} (${r.status})`);
  return new Uint8Array(await r.arrayBuffer());
}

/** Con la respuesta que escribió, intenta sacar la llave del regalo. */
async function llaveDeRespuesta(respuesta, info) {
  const texto = normalizar(respuesta);
  if (!texto) return null;
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(texto), 'PBKDF2', false, ['deriveKey']);
  const llave = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: enBytes(info.sal), iterations: info.iter, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']
  );
  for (const envuelta of info.llaves) {
    try {
      return new Uint8Array(await abrirCaja(llave, enBytes(envuelta)));
    } catch { /* esta no era, probamos la siguiente */ }
  }
  return null;
}

/**
 * "Modo tú": si abres el enlace con tu código secreto (?yo=...), esta
 * computadora ve todas las puertas abiertas. Se borra con ?yo=salir.
 * El código no se guarda en GitHub, solo su huella (sha-256).
 */
const huella = async (texto) =>
  enTexto(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto))));

async function revisarModoTu(info) {
  if (!info.yo) return;
  try {
    const params = new URLSearchParams(location.search);
    const pedido = params.get('yo');
    if (pedido !== null) {
      // se quita de la dirección para que no se copie por accidente
      params.delete('yo');
      const resto = params.toString();
      history.replaceState(null, '', location.pathname + (resto ? `?${resto}` : '') + location.hash);
      if (pedido === 'salir') localStorage.removeItem(MODO_TU);
      else if ((await huella(pedido)) === info.yo) localStorage.setItem(MODO_TU, pedido);
    }
    const guardado = localStorage.getItem(MODO_TU);
    if (guardado && (await huella(guardado)) === info.yo) window.VER_TODO = true;
  } catch { /* sin modo tú */ }
}

/** Cambia "fotos/01.webp" por la foto ya descifrada, en todo window.RAMO. */
function cambiarRutas(obj, urls) {
  for (const k of Object.keys(obj)) {
    const v = obj[k];
    if (typeof v === 'string' && urls[v.replace(/^\.\//, '')]) obj[k] = urls[v.replace(/^\.\//, '')];
    else if (v && typeof v === 'object') cambiarRutas(v, urls);
  }
}

/** Descifra todo y arranca el calendario. Lanza un error si la llave no sirve. */
async function abrirRegalo(bruta, alAvanzar = () => {}) {
  const llave = await crypto.subtle.importKey('raw', bruta, 'AES-GCM', false, ['decrypt']);
  const paquete = JSON.parse(new TextDecoder().decode(await abrirCaja(llave, await traer('c/0.bin'))));

  const archivos = Object.entries(paquete.archivos);
  const total = archivos.reduce((s, [, a]) => s + a.peso, 0) || 1;
  let listo = 0;
  alAvanzar(0);
  const urls = {};
  await Promise.all(archivos.map(async ([original, a]) => {
    const datos = await abrirCaja(llave, await traer(a.ruta));
    // el "#nombre" del final conserva la extensión (así se sabe si es foto o video)
    urls[original] = `${URL.createObjectURL(new Blob([datos], { type: a.tipo }))}#${original}`;
    listo += a.peso;
    alAvanzar(listo / total);
  }));

  new Function(paquete.datos)(); // crea window.RAMO con todos los textos
  cambiarRutas(window.RAMO, urls);
  await import('./principal.js');
}

function pantallaCandado(info) {
  const caja = document.createElement('section');
  caja.className = 'candado';
  caja.innerHTML = `
    <form class="candado-tarjeta" autocomplete="off">
      <div class="candado-icono" aria-hidden="true">🎁</div>
      <p class="intro-saludo">Feliz Navidad</p>
      <h1 class="candado-titulo">Este regalo es solo para ti</h1>
      <p class="candado-texto">Para abrirlo, contesta esta pregunta:</p>
      <label class="candado-pregunta" for="respuesta"></label>
      <input class="candado-campo" id="respuesta" type="text" spellcheck="false" autocapitalize="off" placeholder="Tu respuesta…" required>
      <button class="candado-boton" type="submit">Abrir mi regalo 🔓</button>
      <p class="candado-error" role="alert" hidden></p>
      <div class="candado-barra" hidden><span></span></div>
      <p class="candado-nota">Solo te lo pregunto una vez en esta computadora ✨</p>
    </form>`;
  caja.querySelector('.candado-pregunta').textContent = info.pregunta;
  document.body.append(caja);

  const form = caja.querySelector('form');
  const campo = caja.querySelector('input');
  const boton = caja.querySelector('button');
  const error = caja.querySelector('.candado-error');
  const barra = caja.querySelector('.candado-barra');
  setTimeout(() => campo.focus(), 300);

  const decir = (texto) => { error.textContent = texto; error.hidden = false; };
  const avanzar = (p) => {
    barra.hidden = false;
    barra.firstElementChild.style.width = `${Math.round(p * 100)}%`;
    boton.textContent = `Abriendo tu regalo… ${Math.round(p * 100)}%`;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    error.hidden = true;
    boton.disabled = true;
    campo.disabled = true;
    boton.textContent = 'Revisando… 🤔';
    try {
      const bruta = await llaveDeRespuesta(campo.value, info);
      if (!bruta) {
        decir('Mmm… esa no es 🤔 ¡Inténtalo otra vez!');
        form.classList.remove('temblar');
        void form.offsetWidth;
        form.classList.add('temblar');
        boton.disabled = false;
        campo.disabled = false;
        boton.textContent = 'Abrir mi regalo 🔓';
        campo.select();
        return;
      }
      boton.textContent = '¡Esa es! ❤';
      await abrirRegalo(bruta, avanzar);
      try { localStorage.setItem(LLAVE_GUARDADA, enTexto(bruta)); } catch { /* sin espacio: no pasa nada */ }
      caja.classList.add('fuera');
      setTimeout(() => caja.remove(), 900);
    } catch (err) {
      console.error(err);
      decir('No se pudo abrir 😢 Revisa tu internet y recarga la página.');
      boton.textContent = 'Abrir mi regalo 🔓';
      boton.disabled = false;
      campo.disabled = false;
    }
  });
}

function pantallaCargando() {
  const caja = document.createElement('section');
  caja.className = 'candado';
  caja.innerHTML = '<div class="candado-tarjeta"><div class="candado-icono" aria-hidden="true">🎄</div><p class="candado-texto">Preparando tu calendario…</p><div class="candado-barra"><span></span></div></div>';
  document.body.append(caja);
  return {
    avanzar: (p) => { caja.querySelector('.candado-barra span').style.width = `${Math.round(p * 100)}%`; },
    quitar: () => { caja.classList.add('fuera'); setTimeout(() => caja.remove(), 900); }
  };
}

async function empezar() {
  let info;
  try {
    info = await (await fetch('candado.json', { cache: 'no-cache' })).json();
  } catch (err) {
    console.error(err);
    document.body.insertAdjacentHTML('beforeend', '<p class="aviso-3d">No se pudo cargar el regalo 😢 Recarga la página.</p>');
    return;
  }

  await revisarModoTu(info);

  // ¿Ya lo abrió antes en esta computadora?
  let guardada = null;
  try { guardada = localStorage.getItem(LLAVE_GUARDADA); } catch { /* nada */ }
  if (guardada) {
    const carga = pantallaCargando();
    try {
      await abrirRegalo(enBytes(guardada), carga.avanzar);
      carga.quitar();
      return;
    } catch (err) {
      console.warn('La llave guardada ya no sirve, pregunto otra vez.', err);
      try { localStorage.removeItem(LLAVE_GUARDADA); } catch { /* nada */ }
      carga.quitar();
    }
  }
  pantallaCandado(info);
}

empezar();
