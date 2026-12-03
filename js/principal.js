/* =========================================================
   Calendario de adviento 🎄 — conecta todas las pantallas:
   regalo → calendario → sorpresas → ramo 3D → carta final.
   No necesitas tocar este archivo: todo lo personalizable
   está en datos.js
   ========================================================= */
import { cielo, guirnalda, estallido, lluviaCorazones, avisar, fuegosArtificiales, reducido } from './efectos.js';
import * as musica from './musica.js';
import {
  renderizarDia, vistaVales, ICONOS, leer, guardar, limpiar,
  fechaLocal, fechaInicio, recuerdo, limpiarTexto, el
} from './dias.js';

const D = window.RAMO || {};
const $ = (s) => document.querySelector(s);
const RECUERDOS = (Array.isArray(D.recuerdos) ? D.recuerdos : []).slice(0, 12);
const ANIO = Number(D.anio) || new Date().getFullYear();
const NOMBRE = D.paraQuien || 'Mi amor';
const esVideo = (src) => /\.(mp4|webm|mov|m4v)$/i.test(src || '');

const DIAS = new Map();
(Array.isArray(D.dias) ? D.dias : []).forEach((d) => {
  const n = Number(d && d.dia);
  if (n >= 1 && n <= 24) DIAS.set(n, { ...d, dia: n });
});
const diaDe = (n) => DIAS.get(n) || { dia: n, tipo: n === 24 ? 'ramo' : 'mensaje', titulo: `Día ${n}`, texto: '❤' };
const NUMEROS = Array.from({ length: 24 }, (_, i) => i + 1);

/* ---------- fechas ---------- */
// Para probar cómo se vería otro día:  ?hoy=2026-12-05   o con hora:  ?hoy=2026-12-05T23:10
// El modo prueba y el truco ?hoy= solo funcionan en tu computadora (o en tu Wi-Fi).
// En el enlace de internet siempre se abre día por día, aunque se te olvide modoPrueba.
const EN_MI_PC = /^(localhost|127\.0\.0\.1|\[::1\]|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(location.hostname);
const fechaSimulada = (() => {
  if (!EN_MI_PC) return null;
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2})(?::(\d{2}))?)?$/.exec(new URLSearchParams(location.search).get('hoy') || '');
  return m ? new Date(+m[1], +m[2] - 1, +m[3], m[4] ? +m[4] : 12, m[5] ? +m[5] : 0) : null;
})();
const PRUEBA = EN_MI_PC && D.modoPrueba === true && !fechaSimulada;
// "Modo tú": en internet, con tu enlace secreto (?yo=...), ves todas las puertas (lo activa candado.js)
const MODO_TU = window.VER_TODO === true && !fechaSimulada;
const VER_TODO = PRUEBA || MODO_TU;

// Cada puerta se abre SU día a esta hora (23 = 11 de la noche)
const HORA = Number.isInteger(D.horaApertura) && D.horaApertura >= 0 && D.horaApertura <= 23 ? D.horaApertura : 23;
const textoHora = (() => {
  if (HORA === 0) return 'a medianoche';
  if (HORA === 12) return 'al mediodía';
  const h = HORA % 12;
  const parte = HORA < 12 ? 'de la mañana' : HORA < 19 ? 'de la tarde' : 'de la noche';
  return `${h === 1 ? 'a la' : 'a las'} ${h} ${parte}`;
})();
const horaCorta = `${HORA % 12 || 12} ${HORA < 12 ? 'AM' : 'PM'}`;

const hoy = () => (fechaSimulada ? new Date(fechaSimulada) : new Date());
const medianoche = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const diasHasta = (n) => Math.round((new Date(ANIO, 11, n) - medianoche(hoy())) / 864e5);
const apertura = (n) => new Date(ANIO, 11, n, HORA);
const abiertaDeVerdad = (n) => hoy() >= apertura(n); // como la ve ella
const abierta = (n) => VER_TODO || abiertaDeVerdad(n);

/* ---------- progreso guardado en su computadora ---------- */
const vistas = new Set(leer('vistas', []));
function marcarVista(n) {
  if (vistas.has(n)) return;
  vistas.add(n);
  guardar('vistas', [...vistas]);
}
// Los vales que ya salieron: de puertas que ya abrió Y cuyo día ya llegó
// (un vale del día 8 no aparece antes del 8, pase lo que pase).
const valesSalidos = () => new Set([...vistas].filter((n) => abierta(n)));

/* ---------- música ----------
   En el calendario suena la música navideña (musicaFondo).
   Su canción solo suena en el tocadiscos y con el ramo del día 24. */
const FONDO = D.musicaFondo || '';
const cancionPrincipal = () => {
  const c = (Array.isArray(D.canciones) ? D.canciones : []).find((x) => x && x.archivo);
  return c ? c.archivo : (D.musica || '');
};
function musicaDeFondo() {
  if (!FONDO) {
    if (musica.pistaActual()) musica.pausar();
    return;
  }
  const yaSuena = musica.pistaActual() === FONDO && !musica.elemento.paused;
  if (yaSuena) return;
  // si ella la apagó con el botón, solo la dejamos lista (sin sonar)
  if (musica.silenciada()) musica.cargar(FONDO, { continuar: true });
  else musica.reproducir(FONDO, { continuar: true });
}

/* ---------- ventanas ---------- */
let enRamo = false;
let ramo3d = null;

function abrirVelo(v) {
  v.classList.add('visible');
  v.setAttribute('aria-hidden', 'false');
  document.body.classList.add('sin-scroll');
  if (ramo3d) ramo3d.frenar(true);
}
function cerrarVelo(v) {
  v.classList.remove('visible');
  v.setAttribute('aria-hidden', 'true');
  if (!document.querySelector('.velo.visible')) {
    document.body.classList.remove('sin-scroll');
    if (ramo3d) ramo3d.frenar(false);
  }
}

/* =========================================================
   CALENDARIO
   ========================================================= */
function pintarCabecera() {
  $('#calSaludo').textContent = `Para ${NOMBRE}`;
  $('#calTitulo').textContent = D.tituloCalendario || 'Nuestro calendario de adviento';
  const f = diasHasta(25);
  let texto = 'Nuestro diciembre juntos ❤';
  if (f > 25) texto = `Empieza en ${diasHasta(1)} días… paciencia 🤫`;
  else if (f > 1) texto = `Faltan ${f} días para Navidad 🎄`;
  else if (f === 1) texto = '¡Hoy es Nochebuena! 🌟';
  else if (f === 0) texto = '¡Feliz Navidad! 🎄❤';
  $('#calFaltan').textContent = texto;
  const desde = fechaInicio(D);
  const juntos = $('#calJuntos');
  juntos.hidden = !desde;
  if (desde) {
    const dias = Math.max(0, Math.round((medianoche(hoy()) - desde) / 864e5));
    juntos.textContent = `Llevamos ${dias.toLocaleString('es')} días juntos ❤`;
  }
}

function crearPuertas() {
  const cont = $('#puertas');
  cont.replaceChildren();
  NUMEROS.forEach((n, i) => {
    const d = diaDe(n);
    const boton = el('button', {
      class: `puerta estilo-${i % 4}${n === 24 ? ' grande' : ''}`, type: 'button', style: `--i:${i}`
    },
    el('span', { class: 'puerta-detras' },
      el('span', { class: 'puerta-icono', text: ICONOS[d.tipo] || '🎁' }),
      el('small', { text: String(n) })),
    el('span', { class: 'puerta-hoja' },
      el('span', { class: 'puerta-num', text: String(n) }),
      n === 24 && el('span', { class: 'puerta-sub', text: 'Nochebuena' })));
    boton.dataset.dia = n;
    boton.addEventListener('click', () => tocarPuerta(n, boton));
    cont.append(boton);
  });
  const vales = el('button', { class: 'puerta mis-vales-boton', type: 'button', style: '--i:24' },
    el('span', { class: 'mis-vales-icono', text: '🎟️' }),
    el('span', { text: 'Mis vales' }),
    el('b', { class: 'mis-vales-cuenta', id: 'cuentaVales' }));
  vales.addEventListener('click', () => mostrarHoja('Para cuando quieras', vistaVales(D, valesSalidos())));
  cont.append(vales);
  pintarPuertas();
}

function pintarPuertas() {
  document.querySelectorAll('.puerta[data-dia]').forEach((b) => {
    const n = Number(b.dataset.dia);
    const d = diaDe(n);
    const ab = abierta(n);
    const vista = ab && vistas.has(n);
    b.classList.toggle('bloqueada', !ab);
    b.classList.toggle('vista', vista);
    b.classList.toggle('nueva', ab && !vista);
    b.classList.toggle('hoy', diasHasta(n) === 0);
    b.dataset.hora = horaCorta; // la de hoy, antes de la hora, dice "HOY · 11 PM"
    b.setAttribute('aria-label', `Día ${n}${!ab ? ' (todavía cerrada)' : vista ? ' (ya abierta)' : ' (¡ábrela!)'}`);
    // detrás de las puertas de fotos se asoma la foto (solo cuando ya la abrió)
    const r = d.tipo === 'foto' ? recuerdo(D, d.recuerdo) : null;
    const detras = b.querySelector('.puerta-detras');
    if (vista && r && r.foto && !esVideo(r.foto) && !detras.style.backgroundImage) {
      detras.style.backgroundImage = `url("${r.foto.replace(/"/g, '\\"')}")`;
      detras.classList.add('con-foto');
    }
  });
  const salidos = valesSalidos();
  const nVales = (D.dias || []).filter((d) => d.tipo === 'vale' && salidos.has(Number(d.dia))).length;
  const cuenta = $('#cuentaVales');
  if (cuenta) cuenta.textContent = nVales ? String(nVales) : '';
}

function tocarPuerta(n, boton) {
  if (!abierta(n)) {
    boton.classList.remove('temblar');
    void boton.offsetWidth;
    boton.classList.add('temblar');
    const f = diasHasta(n);
    if (f <= 0) {
      const min = Math.max(1, Math.ceil((apertura(n) - hoy()) / 6e4));
      const falta = min >= 60 ? `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min` : `${min} min`;
      avisar(`Esta puertita se abre hoy ${textoHora} 🌙 (falta ${falta})`);
    } else if (f === 1) {
      avisar(`Paciencia… esta puertita se abre mañana ${textoHora} 🌙`);
    } else {
      avisar(`Paciencia… esta puertita se abre en ${f} días 🤫`);
    }
    return;
  }
  const primera = !vistas.has(n);
  if (primera) {
    boton.classList.add('abriendo');
    const r = boton.getBoundingClientRect();
    estallido(r.left + r.width / 2, r.top + r.height / 2, ['#ffd447', '#ff4d6d', '#fff3c4', '#4ade80'], 18);
  }
  marcarVista(n);
  setTimeout(() => {
    abrirDia(n);
    pintarPuertas();
  }, primera && !reducido ? 750 : 0);
}

function abrirDia(n) {
  const d = diaDe(n);
  const etiqueta = `Día ${n} · ${fechaLocal(new Date(ANIO, 11, n))}`;
  if (d.tipo === 'ramo') return irAlRamo();
  if (d.tipo === 'foto') {
    const r = recuerdo(D, d.recuerdo) || {};
    return abrirRecuerdo({ ...r, titulo: d.titulo || r.titulo, mensaje: d.mensaje || r.mensaje }, etiqueta);
  }
  mostrarHoja(etiqueta, renderizarDia(d, D));
}

/* ---------- la hoja con la sorpresa del día ---------- */
let hojaActual = null;
function mostrarHoja(etiqueta, contenido) {
  if (hojaActual && hojaActual.alCerrar) hojaActual.alCerrar();
  hojaActual = contenido;
  $('#diaEtiqueta').textContent = etiqueta;
  $('#diaTitulo').textContent = contenido.titulo || '';
  $('#diaContenido').replaceChildren(contenido.nodo);
  $('#hojaDia').scrollTop = 0;
  abrirVelo($('#veloDia'));
  setTimeout(() => {
    $('#cerrarDia').focus({ preventScroll: true });
    if (contenido.alMostrar) contenido.alMostrar();
  }, 380);
}
function cerrarHoja() {
  const v = $('#veloDia');
  if (!v.classList.contains('visible')) return;
  if (hojaActual && hojaActual.alCerrar) hojaActual.alCerrar();
  hojaActual = null;
  cerrarVelo(v);
  pintarPuertas();
  musicaDeFondo(); // al salir del tocadiscos vuelve la música navideña
}

/* =========================================================
   FOTO EN GRANDE (días de foto y polaroids del ramo)
   ========================================================= */
function pintarFoto(src) {
  const marco = $('#foto');
  marco.innerHTML = '';
  marco.style.aspectRatio = '';
  // el marco toma la forma de la foto (sin exagerar en fotos muy anchas o muy altas)
  const ajustarMarco = (w, h) => {
    if (w && h) marco.style.aspectRatio = String(Math.min(1.6, Math.max(0.7, w / h)));
  };
  const sinFoto = () => {
    marco.style.aspectRatio = '';
    marco.replaceChildren(el('div', { class: 'sin-foto' },
      el('span', { text: '📷' }), el('b', { text: 'Aquí va una foto' }),
      el('small', {}, 'Guárdala como ', el('code', { text: src || 'fotos/…' }))));
  };
  if (!src) return sinFoto();
  if (esVideo(src)) {
    const v = document.createElement('video');
    Object.assign(v, { src, autoplay: true, muted: true, loop: true, playsInline: true, controls: true });
    v.addEventListener('error', sinFoto);
    v.addEventListener('loadedmetadata', () => ajustarMarco(v.videoWidth, v.videoHeight));
    marco.appendChild(v);
    return;
  }
  const fondo = el('div', { class: 'fondo' });
  fondo.style.backgroundImage = `url("${src.replace(/"/g, '\\"')}")`;
  const img = el('img', { alt: '' });
  img.addEventListener('error', sinFoto);
  img.addEventListener('load', () => ajustarMarco(img.naturalWidth, img.naturalHeight));
  img.src = src;
  marco.append(fondo, img);
}

function abrirRecuerdo(r, etiqueta = '') {
  pintarFoto(r.foto);
  $('#recDia').textContent = etiqueta;
  $('#recTitulo').textContent = r.titulo || '';
  $('#recFecha').textContent = r.fecha || '';
  $('#recMensaje').textContent = limpiarTexto(r.mensaje);
  const v = $('#veloRecuerdo');
  v.querySelector('.polaroid').scrollTop = 0;
  abrirVelo(v);
  setTimeout(() => $('#cerrarRecuerdo').focus({ preventScroll: true }), 60);
}

let avisadoCarta = false;
function cerrarRecuerdo() {
  const v = $('#veloRecuerdo');
  if (!v.classList.contains('visible')) return;
  cerrarVelo(v);
  const vid = v.querySelector('video');
  if (vid) vid.pause();
  pintarPuertas();
  if (enRamo && ramoCompleto() && !avisadoCarta && !leer('cartaLeida', false)) {
    avisadoCarta = true;
    setTimeout(() => avisar('Abriste todos los recuerdos… pero aún falta algo 💌'), 500);
  }
}

/* =========================================================
   EL RAMO 3D (día 24)
   ========================================================= */
let cargaRamo = null;
const cargarRamo = () => (cargaRamo ||= import('./ramo3d.js'));
const abiertasRamo = new Set(leer('ramo', []).filter((i) => i < RECUERDOS.length));
const ramoCompleto = () => RECUERDOS.length > 0 && abiertasRamo.size >= RECUERDOS.length;
let tPista = null;

function actualizarProgreso() {
  const b = $('#progreso');
  if (ramoCompleto() && D.cartaFinal) {
    b.textContent = '💌 Tienes una carta';
    b.disabled = false;
    b.classList.add('lista');
  } else {
    b.textContent = `📷 ${abiertasRamo.size} / ${RECUERDOS.length} recuerdos`;
    b.disabled = true;
    b.classList.remove('lista');
  }
}

function tocarFotoRamo(i) {
  if (!abiertasRamo.has(i)) {
    abiertasRamo.add(i);
    guardar('ramo', [...abiertasRamo]);
    if (ramo3d) ramo3d.marcarTarjeta(i);
    actualizarProgreso();
  }
  $('#pista').classList.remove('visible');
  setTimeout(() => abrirRecuerdo(RECUERDOS[i] || {}), reducido ? 0 : 260);
}

async function irAlRamo() {
  enRamo = true;
  $('#calendario').classList.remove('viva');
  $('#calendario').setAttribute('aria-hidden', 'true');
  const escena = $('#escena');
  escena.classList.add('viva');
  escena.removeAttribute('aria-hidden');
  $('#ramo3d').classList.add('viva');
  actualizarProgreso();
  $('#pista').classList.remove('visible');
  clearTimeout(tPista);
  tPista = setTimeout(() => { if (enRamo) $('#pista').classList.add('visible'); }, reducido ? 400 : 4600);
  // el día 24 vuelve a sonar su canción, desde el principio
  const c = cancionPrincipal();
  if (c && musica.pistaActual() !== c) musica.reproducir(c);
  else if (c && musica.elemento.paused && !musica.silenciada()) musica.reproducir();

  if (!ramo3d) {
    try {
      const { crearRamo } = await cargarRamo();
      ramo3d = ramo3d || crearRamo($('#ramo3d'), { D, recuerdos: RECUERDOS, alTocarFoto: tocarFotoRamo });
      if (ramo3d) abiertasRamo.forEach((i) => ramo3d.marcarTarjeta(i, true));
    } catch (err) {
      console.error(err);
      $('#ramo3d').innerHTML = '<p class="aviso-3d">No se pudo cargar el ramo 😢 Recarga la página.</p>';
    }
  }
  if (ramo3d && enRamo) ramo3d.empezar();
}

function volverAlCalendario() {
  enRamo = false;
  clearTimeout(tPista);
  const escena = $('#escena');
  escena.classList.remove('viva');
  escena.setAttribute('aria-hidden', 'true');
  $('#ramo3d').classList.remove('viva');
  mostrarCalendario();
  musicaDeFondo();
  setTimeout(() => { if (!enRamo && ramo3d) ramo3d.pausar(); }, 1400);
}

/* =========================================================
   LA CARTA FINAL
   ========================================================= */
const textoCarta = D.cartaFinal ? limpiarTexto(D.cartaFinal.texto) : '';
let escritura = null;
let completar = null;
let cartaEscrita = false;
let pararLluvia = () => {};

function escribir(nodo, texto, alTerminar) {
  clearInterval(escritura);
  const carta = $('#carta');
  const terminar = () => {
    clearInterval(escritura);
    escritura = null;
    completar = null;
    nodo.textContent = texto;
    nodo.classList.remove('escribiendo');
    alTerminar();
  };
  if (reducido) return terminar();
  let i = 0;
  nodo.textContent = '';
  nodo.classList.add('escribiendo');
  completar = terminar;
  escritura = setInterval(() => {
    const abajo = carta.scrollHeight - carta.scrollTop - carta.clientHeight < 40;
    i += 1;
    nodo.textContent = texto.slice(0, i);
    if (abajo) carta.scrollTop = carta.scrollHeight;
    if (i >= texto.length) terminar();
  }, 34);
}

function abrirCarta() {
  if (!D.cartaFinal) return;
  cartaEscrita = false;
  $('#sobreEnvoltura').classList.remove('fuera');
  $('#sobre').classList.remove('abierto');
  $('#carta').classList.remove('visible');
  $('#cartaFirma').classList.remove('visible');
  abrirVelo($('#veloCarta'));
  setTimeout(() => $('#sobre').focus({ preventScroll: true }), 60);
}

function abrirSobre() {
  const s = $('#sobre');
  if (s.classList.contains('abierto')) return;
  s.classList.add('abierto');
  const r = s.getBoundingClientRect();
  estallido(r.left + r.width / 2, r.top + r.height / 2, ['#ffd447', '#e8304a', '#fff3c4', '#ff8fab'], 30);
  pararLluvia();
  pararLluvia = lluviaCorazones($('#veloCarta'));
  setTimeout(() => {
    $('#sobreEnvoltura').classList.add('fuera');
    const c = $('#carta');
    c.classList.add('visible');
    c.scrollTop = 0;
    $('#cerrarCarta').focus({ preventScroll: true });
    escribir($('#cartaTexto'), textoCarta, () => {
      $('#cartaFirma').classList.add('visible');
      cartaEscrita = true;
    });
  }, reducido ? 100 : 1300);
}

function cerrarCarta() {
  const v = $('#veloCarta');
  if (!v.classList.contains('visible')) return;
  cerrarVelo(v);
  pararLluvia();
  clearInterval(escritura);
  escritura = null;
  completar = null;
  $('#progreso').focus({ preventScroll: true });
  if (cartaEscrita) {
    guardar('cartaLeida', true);
    setTimeout(() => {
      fuegosArtificiales(9);
      avisar(`¡Feliz Navidad, ${NOMBRE}! 🎄❤`, 7000);
    }, 400);
  }
}

/* =========================================================
   MODO PRUEBA (solo lo ves tú mientras lo armas)
   ========================================================= */
function pendientes() {
  const lista = [];
  if (!fechaInicio(D)) lista.push('Poner la fecha en que empezaron (fechaInicio) para el contador de días juntos.');
  const c = (D.canciones || [])[0];
  if (!c || !c.artista) lista.push('Escribir el nombre, artista y el "por qué" de su canción (canciones).');
  if (/escribe aquí/i.test(textoCarta)) lista.push('Escribir tu carta final con tus propias palabras (cartaFinal).');
  return lista;
}

function prepararModoTu() {
  const banda = $('#bandaPrueba');
  banda.replaceChildren(
    el('strong', { text: '👀 Modo tú' }),
    el('p', { text: `Aquí ves todas las puertas abiertas. Ella las ve día por día: cada una se abre su día ${textoHora}.` }),
    el('p', { class: 'banda-sub', text: 'Lo que abras o canjees aquí se guarda aparte: no cambia nada en su computadora ni se mezcla con la vista de ella.' }),
    el('button', {
      class: 'boton-chico', type: 'button', text: '🚪 Salir del modo tú (verlo como ella)',
      onclick: () => { localStorage.removeItem('adviento:yo'); location.reload(); }
    })
  );
  banda.hidden = false;
  const pildora = $('#pildoraPrueba');
  pildora.textContent = '👀 Modo tú';
  pildora.hidden = false;
  pildora.addEventListener('click', () => banda.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'center' }));
}

function prepararModoPrueba() {
  if (MODO_TU && !PRUEBA) return prepararModoTu();
  if (!PRUEBA && !fechaSimulada) return;
  const banda = $('#bandaPrueba');
  const ul = el('ul', {}, pendientes().map((p) => el('li', { text: p })));
  const sub = el('p', { class: 'banda-sub', text: 'Lo que falta por personalizar:' });
  sub.hidden = ul.children.length === 0; // si no falta nada, no sale el título
  const ponerFaltaCancion = () => {
    ul.append(el('li', { text: `Guardar el archivo de su canción como "${cancionPrincipal()}".` }));
    sub.hidden = false;
  };
  if (cancionPrincipal() && !cancionPrincipal().startsWith('blob:')) {
    fetch(cancionPrincipal(), { method: 'HEAD', cache: 'no-store' }).then((r) => { if (!r.ok) ponerFaltaCancion(); }).catch(() => {});
  }
  banda.replaceChildren(
    el('strong', { text: PRUEBA ? '🧪 Modo prueba' : `📅 Simulando: ${fechaLocal(hoy())}, ${hoy().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}` }),
    el('p', {
      text: PRUEBA
        ? 'Todas las puertas están abiertas para que las revises. En internet siempre se abren día por día.'
        : `Así es como ella vería el calendario ese día y a esa hora (cada puerta se abre su día ${textoHora}).`
    }),
    PRUEBA && sub,
    PRUEBA && ul,
    el('button', {
      class: 'boton-chico', type: 'button', text: '🗑️ Borrar progreso (empezar de cero)',
      onclick: () => { limpiar(); location.reload(); }
    })
  );
  banda.hidden = false;
  const pildora = $('#pildoraPrueba');
  pildora.textContent = PRUEBA ? '🧪 Modo prueba' : `📅 ${fechaLocal(hoy())} · ${hoy().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}`;
  pildora.hidden = false;
  pildora.addEventListener('click', () => banda.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'center' }));
}

/* =========================================================
   ARRANQUE
   ========================================================= */
let puertasCreadas = false;
function mostrarCalendario() {
  const cal = $('#calendario');
  cal.classList.add('viva');
  cal.removeAttribute('aria-hidden');
  if (!puertasCreadas) {
    puertasCreadas = true;
    crearPuertas();
  } else {
    pintarPuertas();
  }
}

function arrancar() {
  document.title = `Para ${NOMBRE} ❤`;
  $('#introNombre').textContent = NOMBRE;
  const hayNueva = NUMEROS.some((n) => abiertaDeVerdad(n) && !vistas.has(n));
  $('#introPista').textContent = !vistas.size
    ? (D.textoRegalo || 'Tengo algo para ti… ábrelo 🎁')
    : hayNueva ? 'Tienes una puertita nueva… ábrelo 🎁' : 'Ábrelo para volver a tu calendario 🎁';
  $('#titulo').textContent = D.titulo || 'Un ramo de recuerdos';
  $('#subtitulo').textContent = D.subtitulo || '';
  $('#pista').textContent = D.instruccion || 'Arrástralo para girarlo y haz clic en cada foto ✨';
  if (D.cartaFinal) {
    $('#cartaTitulo').textContent = D.cartaFinal.titulo || '';
    $('#cartaFirma').textContent = D.cartaFinal.firma || '';
  }
  $('.cal-pie').replaceChildren(`Cada día ${textoHora} se abre una puertita nueva ✨`, el('br'), 'Las que ya abriste las puedes volver a ver cuando quieras.');
  pintarCabecera();
  prepararModoPrueba();
  cielo();
  guirnalda();

  // si ya es 24 (o estás en modo prueba), el ramo se va cargando en silencio
  if (abierta(24)) setTimeout(() => cargarRamo().catch(() => {}), 2500);

  // a las 11 de la noche se abre la puerta nueva sin tener que recargar
  const estado = () => `${medianoche(hoy()).getTime()}|${NUMEROS.filter(abiertaDeVerdad).length}`;
  let ultimo = estado();
  let abiertasAntes = NUMEROS.filter(abiertaDeVerdad).length;
  setInterval(() => {
    const ahora = estado();
    if (ahora === ultimo) return;
    ultimo = ahora;
    pintarCabecera();
    pintarPuertas();
    const abiertas = NUMEROS.filter(abiertaDeVerdad).length;
    if (abiertas > abiertasAntes && $('#calendario').classList.contains('viva') && !enRamo) {
      avisar('🌙 ¡Se acaba de abrir una puertita nueva!', 6000);
    }
    abiertasAntes = abiertas;
  }, 15000);

  const regalo = $('#regalo');
  regalo.addEventListener('click', () => {
    if (regalo.classList.contains('abierto')) return;
    regalo.classList.add('abierto');
    const r = regalo.getBoundingClientRect();
    estallido(r.left + r.width / 2, r.top + r.height * 0.4, ['#ffd447', '#ff4d6d', '#fff3c4', '#e8304a'], 34);
    if (FONDO) musica.reproducir(FONDO);
    setTimeout(() => {
      $('#intro').classList.add('fuera');
      mostrarCalendario();
      // lleva la vista a la puerta nueva más reciente si todavía no la abre
      const nNueva = Math.max(0, ...NUMEROS.filter((n) => abiertaDeVerdad(n) && !vistas.has(n)));
      const b = document.querySelector(`.puerta[data-dia="${nNueva}"]`);
      if (b) {
        setTimeout(() => b.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'center' }), 900);
      }
    }, reducido ? 200 : 1100);
  });

  $('#cerrarDia').addEventListener('click', cerrarHoja);
  $('#veloDia').addEventListener('click', (e) => { if (e.target === e.currentTarget) cerrarHoja(); });
  $('#cerrarRecuerdo').addEventListener('click', cerrarRecuerdo);
  $('#veloRecuerdo').addEventListener('click', (e) => { if (e.target === e.currentTarget) cerrarRecuerdo(); });
  $('#volverCal').addEventListener('click', volverAlCalendario);
  $('#progreso').addEventListener('click', abrirCarta);
  $('#sobre').addEventListener('click', abrirSobre);
  $('#sobre').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      abrirSobre();
    }
  });
  $('#carta').addEventListener('click', (e) => {
    if (completar && !e.target.closest('.cerrar')) completar();
  });
  $('#cerrarCarta').addEventListener('click', cerrarCarta);
  $('#veloCarta').addEventListener('click', (e) => { if (e.target === e.currentTarget) cerrarCarta(); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if ($('#veloCarta').classList.contains('visible')) cerrarCarta();
    else if ($('#veloRecuerdo').classList.contains('visible')) cerrarRecuerdo();
    else cerrarHoja();
  });
}

arrancar();
