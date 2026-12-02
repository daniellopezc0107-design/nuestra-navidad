/* =========================================================
   Música: un solo reproductor para toda la página.
   El botón redondo de arriba a la derecha la pausa o la sigue.
   ========================================================= */
export const elemento = new Audio();
elemento.loop = true;
elemento.volume = 0.6;
elemento.preload = 'auto';

const boton = document.querySelector('#btnMusica');
const fallidas = new Set();
const posiciones = new Map(); // en qué segundo iba cada canción
let pista = '';
let silenciadaPorElla = false;

const pintar = () => boton.classList.toggle('sonando', !elemento.paused);
elemento.addEventListener('play', () => {
  boton.hidden = false;
  pintar();
});
elemento.addEventListener('pause', pintar);
elemento.addEventListener('error', () => {
  if (pista) fallidas.add(pista);
  elemento.pause(); // si el archivo no existe, que no se quede "sonando" sin sonido
  boton.hidden = true;
});
boton.addEventListener('click', () => {
  if (elemento.paused) {
    silenciadaPorElla = false;
    elemento.play().catch(() => {});
  } else {
    silenciadaPorElla = true;
    elemento.pause();
  }
});

/**
 * Deja lista una canción sin reproducirla.
 * continuar: true = sigue donde iba la última vez (para la música de fondo).
 */
export function cargar(src, { continuar = false } = {}) {
  if (!src || src === pista) return;
  if (pista) posiciones.set(pista, elemento.currentTime || 0);
  pista = src;
  elemento.src = src;
  const desde = continuar ? posiciones.get(src) || 0 : 0;
  if (desde) {
    elemento.addEventListener('loadedmetadata', () => {
      try { elemento.currentTime = desde; } catch { /* nada */ }
    }, { once: true });
  }
  elemento.load();
}

/** Reproduce una canción (o la que ya estaba cargada). Devuelve true si suena. */
export function reproducir(src, opciones) {
  if (src) cargar(src, opciones);
  if (!pista) return Promise.resolve(false);
  silenciadaPorElla = false;
  return elemento.play().then(() => true).catch(() => false);
}

export const pausar = () => elemento.pause();
export const pistaActual = () => pista;
export const fallo = (src) => fallidas.has(src);
/** true si ella apagó la música con el botón (entonces no la volvemos a prender sola). */
export const silenciada = () => silenciadaPorElla;
