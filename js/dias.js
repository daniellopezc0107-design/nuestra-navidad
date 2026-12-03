/* =========================================================
   Las sorpresas que hay detrás de cada puertita.
   Cada tipo de día (vale, frasco, canción, juego…) se dibuja
   aquí. Los textos se cambian en datos.js, no aquí.
   ========================================================= */
import { estallido, avisar } from './efectos.js';
import * as musica from './musica.js';

export const ICONOS = {
  bienvenida: '✨', foto: '📷', vale: '🎟️', razones: '🫙', cancion: '🎵',
  quiz: '❓', memorama: '🧩', mensaje: '💌', planes: '🗓️', ramo: '🌹'
};

/* ---------- guardar el progreso en la computadora ---------- */
// En el "modo tú" (tu enlace secreto) el progreso se guarda aparte:
// lo que abras o canjees ahí no se mezcla con la vista de ella.
const PREFIJO = window.VER_TODO === true ? 'adviento-tu:' : 'adviento:';
export function leer(clave, porDefecto) {
  try {
    const v = localStorage.getItem(PREFIJO + clave);
    return v == null ? porDefecto : JSON.parse(v);
  } catch {
    return porDefecto;
  }
}
export function guardar(clave, valor) {
  try {
    localStorage.setItem(PREFIJO + clave, JSON.stringify(valor));
  } catch { /* modo incógnito o sin espacio: no pasa nada */ }
}
export function limpiar() {
  // borra el progreso, pero no la llave del candado ni el "modo tú"
  const conservar = ['adviento:llave', 'adviento:yo'];
  Object.keys(localStorage).filter((k) => k.startsWith(PREFIJO) && !conservar.includes(k)).forEach((k) => localStorage.removeItem(k));
}

/* ---------- utilidades ---------- */
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const fechaLocal = (d) => `${d.getDate()} de ${MESES[d.getMonth()]}`;
const fechaCorta = (iso) => fechaLocal(new Date(iso));

export const recuerdo = (D, n) => (Array.isArray(D.recuerdos) ? D.recuerdos[Number(n) - 1] : null) || null;

/** La fecha en que empezaron (datos.js → fechaInicio: "AAAA-MM-DD"), o null. */
export function fechaInicio(D) {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(D.fechaInicio || '').trim());
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
}

/** Crea un elemento: el('p', { class: 'x', text: 'hola' }, ...hijos) */
export function el(tag, props = {}, ...hijos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k === 'style') e.style.cssText = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const h of hijos.flat()) if (h != null && h !== false && h !== '') e.append(h);
  return e;
}

/** Quita la sangría de los textos de datos.js y respeta los saltos de línea. */
export const limpiarTexto = (t) => String(t || '').split('\n').map((l) => l.trim()).join('\n').trim();

function parrafos(texto, clase = 'dia-texto') {
  const t = limpiarTexto(texto);
  if (!t) return null;
  return el('div', { class: clase }, t.split(/\n\s*\n/).map((p) => el('p', { text: p })));
}

// número "al azar" pero fijo para cada posición (para que los papelitos no bailen)
const fijo = (k) => {
  const x = Math.sin(k * 12.9898 + 4.1414) * 43758.5453;
  return x - Math.floor(x);
};

function revolver(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const centro = (nodo) => {
  const r = nodo.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2];
};
const CONFETI = ['#ffd447', '#ff4d6d', '#fff3c4', '#4ade80', '#7dd3fc'];

/* =========================================================
   TIPOS DE DÍA
   Cada uno devuelve { titulo, nodo, alMostrar?, alCerrar? }
   ========================================================= */

// ---------- ✨ bienvenida (con contador de tiempo juntos) ----------
function bienvenida(dia, D) {
  const nodo = el('div', { class: 'dia-bienvenida' }, parrafos(dia.texto));
  const desde = fechaInicio(D);
  let t = null;
  if (desde) {
    const nums = ['días', 'horas', 'minutos', 'segundos'].map((n) => [el('b', { text: '0' }), n]);
    nodo.append(
      el('p', { class: 'contador-titulo', text: 'Llevamos juntos' }),
      el('div', { class: 'contador' }, nums.map(([b, n]) => el('span', { class: 'celda' }, b, el('small', { text: n }))))
    );
    const pintar = () => {
      let s = Math.max(0, Math.floor((Date.now() - desde) / 1000));
      const partes = [Math.floor(s / 86400), Math.floor((s %= 86400) / 3600), Math.floor((s %= 3600) / 60), s % 60];
      partes.forEach((v, i) => { nums[i][0].textContent = i ? String(v).padStart(2, '0') : v.toLocaleString('es'); });
    };
    pintar();
    t = setInterval(pintar, 1000);
  }
  return { titulo: dia.titulo || '¡Bienvenida!', nodo, alCerrar: () => clearInterval(t) };
}

// ---------- 💌 mensaje ----------
function mensaje(dia) {
  const nodo = el('div', { class: 'papel' },
    parrafos(dia.texto, 'papel-texto'),
    dia.firma && el('p', { class: 'papel-firma', text: dia.firma })
  );
  return { titulo: dia.titulo || 'Un mensaje para ti', nodo };
}

// ---------- 🎟️ vales ----------
function crearVale(d, D) {
  const ticket = el('div', { class: 'vale' },
    el('span', { class: 'vale-tipo', text: 'Vale por' }),
    el('strong', { class: 'vale-titulo', text: d.vale || 'Algo bonito' }),
    d.detalle && el('p', { class: 'vale-detalle', text: d.detalle }),
    el('span', { class: 'vale-pie', text: `Para: ${D.paraQuien || 'ti'} · No caduca` }),
    el('span', { class: 'vale-sello', text: 'Canjeado', 'aria-hidden': 'true' })
  );
  const boton = el('button', { class: 'boton-dia', type: 'button' });
  let confirmar = false;
  let espera = null;
  const pintar = () => {
    const f = leer('vales', {})[d.dia];
    ticket.classList.toggle('canjeado', !!f);
    boton.disabled = !!f;
    boton.classList.toggle('confirmar', confirmar);
    boton.textContent = f ? `Canjeado el ${fechaCorta(f)} ✔` : confirmar ? '¿Segura? Haz clic otra vez para canjearlo' : 'Canjear vale 🎟️';
  };
  boton.addEventListener('click', () => {
    clearTimeout(espera);
    if (!confirmar) {
      confirmar = true;
      pintar();
      espera = setTimeout(() => { confirmar = false; pintar(); }, 3500);
      return;
    }
    confirmar = false;
    const v = leer('vales', {});
    v[d.dia] = new Date().toISOString();
    guardar('vales', v);
    pintar();
    estallido(...centro(ticket), CONFETI, 26);
    avisar('¡Vale canjeado! Enséñamelo para cobrarlo 😉');
  });
  pintar();
  return el('div', { class: 'vale-caja' }, ticket, boton);
}

function vale(dia, D) {
  const nodo = el('div', { class: 'dia-vale' },
    parrafos(dia.texto),
    crearVale(dia, D),
    el('p', { class: 'nota', text: 'Lo encuentras siempre en "🎟️ Mis vales", en el calendario.' })
  );
  return { titulo: dia.titulo || 'Un vale para ti', nodo };
}

/** La ventanita de "Mis vales" con todos los que ya salieron. */
export function vistaVales(D, vistos) {
  const vales = (D.dias || []).filter((d) => d.tipo === 'vale' && vistos.has(Number(d.dia)));
  const nodo = vales.length
    ? el('div', { class: 'mis-vales' }, vales.map((d) => crearVale(d, D)))
    : el('p', { class: 'vacio', text: 'Todavía no tienes vales… ¡irán saliendo detrás de las puertitas! 🎟️' });
  return { titulo: 'Mis vales', nodo };
}

// ---------- 🫙 frasco de razones ----------
function razones(dia, D) {
  const lista = (D.razones || []).filter(Boolean);
  const vistas = new Set(leer('razones', []).filter((i) => i < lista.length));
  const colores = ['#ffd6e0', '#fff1b8', '#d4f0ff', '#e5d9ff', '#d7f5dc', '#ffe0c2'];
  const papeles = el('div', { class: 'frasco-papeles' });
  const frasco = el('div', { class: 'frasco', 'aria-hidden': 'true' },
    el('span', { class: 'frasco-tapa' }),
    papeles,
    el('span', { class: 'frasco-etiqueta', text: dia.etiqueta || 'Razones por las que te amo' }),
    el('span', { class: 'frasco-brillo' })
  );
  const nota = el('div', { class: 'papelito', hidden: true, 'aria-live': 'polite' });
  const contador = el('p', { class: 'nota' });
  const boton = el('button', { class: 'boton-dia', type: 'button', text: 'Sacar un papelito 💌' });

  const pintar = () => {
    papeles.textContent = '';
    const quedan = Math.max(0, lista.length - vistas.size);
    for (let i = 0; i < quedan; i++) {
      const fila = Math.floor(i / 5);
      const col = i % 5;
      papeles.append(el('i', {
        style: `left:${6 + col * 17 + fijo(i) * 6}%;bottom:${5 + fila * 10 + fijo(i + 50) * 4}%;` +
          `background:${colores[i % colores.length]};transform:rotate(${(fijo(i + 99) - 0.5) * 70}deg)`
      }));
    }
    contador.textContent = vistas.size >= lista.length
      ? `¡Leíste las ${lista.length}! (Pero la lista de verdad no tiene fin ❤)`
      : `Llevas ${vistas.size} de ${lista.length} razones. Saca las que quieras, cuando quieras.`;
  };

  boton.addEventListener('click', () => {
    if (!lista.length) return;
    const nuevas = lista.map((_, i) => i).filter((i) => !vistas.has(i));
    const opciones = nuevas.length ? nuevas : lista.map((_, i) => i);
    const i = opciones[Math.floor(Math.random() * opciones.length)];
    vistas.add(i);
    guardar('razones', [...vistas]);
    nota.textContent = lista[i];
    nota.style.background = colores[i % colores.length];
    nota.hidden = false;
    nota.classList.remove('nuevo');
    void nota.offsetWidth; // reinicia la animación
    nota.classList.add('nuevo');
    pintar();
    const [x, y] = centro(frasco);
    estallido(x, y - 60, ['#ff8fab', '#ffd447', '#fff'], 10);
  });

  pintar();
  const nodo = el('div', { class: 'dia-razones' }, parrafos(dia.texto), frasco, boton, nota, contador);
  return { titulo: dia.titulo || 'El frasco de las razones', nodo };
}

// ---------- 🎵 nuestra canción (tocadiscos) ----------
const minutos = (s) => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');

function cancion(dia, D) {
  const lista = (D.canciones || []).filter((c) => c && c.archivo);
  if (!lista.length && D.musica) lista.push({ archivo: D.musica, titulo: 'Nuestra canción' });
  const a = musica.elemento;
  let actual = 0;
  let arrastrando = false;

  const etiqueta = el('span', { class: 'disco-etiqueta' });
  const tocadiscos = el('div', { class: 'tocadiscos', 'aria-hidden': 'true' },
    el('div', { class: 'disco' }, etiqueta),
    el('span', { class: 'disco-brillo' }),
    el('span', { class: 'brazo' })
  );
  tocadiscos.querySelector('.brazo').innerHTML =
    '<svg viewBox="0 0 60 130"><circle cx="46" cy="14" r="11" fill="#c9c3b8"/><circle cx="46" cy="14" r="5" fill="#7d776c"/>' +
    '<path d="M46 14 L40 96 L26 116" fill="none" stroke="#e6e0d4" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<rect x="16" y="110" width="18" height="12" rx="2" transform="rotate(35 25 116)" fill="#3a3530"/></svg>';

  const tTitulo = el('strong');
  const tArtista = el('span');
  const boton = el('button', { class: 'boton-play', type: 'button', 'aria-label': 'Reproducir' });
  const barra = el('input', { class: 'barra', type: 'range', min: '0', max: '1000', value: '0', 'aria-label': 'Avance de la canción' });
  const tiempo = el('span', { class: 'tiempo', text: '0:00' });
  const porque = el('div', { class: 'cancion-porque' });
  const falta = el('p', { class: 'falta-cancion', hidden: true });
  const ol = lista.length > 1 ? el('ol', { class: 'lista-canciones' }) : null;

  const pista = () => lista[actual];
  const esta = () => !!pista() && musica.pistaActual() === pista().archivo;
  const pintarEstado = () => {
    const suena = esta() && !a.paused && !a.error;
    tocadiscos.classList.toggle('sonando', suena);
    boton.classList.toggle('pausa', suena);
    boton.setAttribute('aria-label', suena ? 'Pausar' : 'Reproducir');
  };
  const pintarTiempo = () => {
    if (!esta() || !isFinite(a.duration)) {
      barra.value = 0;
      tiempo.textContent = '0:00';
      return;
    }
    if (!arrastrando) barra.value = String((a.currentTime / a.duration) * 1000);
    tiempo.textContent = `${minutos(a.currentTime)} / ${minutos(a.duration)}`;
  };
  const mostrarFalta = () => {
    falta.hidden = false;
    falta.textContent = `Aquí va a sonar la canción 🎵 (falta guardar el archivo como "${pista().archivo}")`;
  };
  const revisar = () => {
    falta.hidden = true;
    if (musica.fallo(pista().archivo)) return mostrarFalta();
    if (pista().archivo.startsWith('blob:')) return; // versión con candado: ya está descifrada
    fetch(pista().archivo, { method: 'HEAD', cache: 'no-store' })
      .then((r) => { if (!r.ok) mostrarFalta(); })
      .catch(() => {});
  };
  const elegir = (i) => {
    actual = i;
    const c = pista();
    tTitulo.textContent = c.titulo || 'Nuestra canción';
    tArtista.textContent = c.artista || '';
    const texto = parrafos(c.porque, 'cancion-porque-texto');
    porque.replaceChildren(...(texto ? [texto] : []));
    const foto = recuerdo(D, c.portada);
    etiqueta.style.backgroundImage = foto && foto.foto ? `url("${foto.foto.replace(/"/g, '\\"')}")` : '';
    etiqueta.classList.toggle('sin-foto-disco', !(foto && foto.foto));
    if (ol) [...ol.children].forEach((li, k) => li.classList.toggle('actual', k === i));
    revisar();
    pintarEstado();
    pintarTiempo();
  };
  const tocar = () => musica.reproducir(pista().archivo).then((ok) => {
    if (!ok && musica.fallo(pista().archivo)) mostrarFalta();
    pintarEstado();
  });

  boton.addEventListener('click', () => (esta() && !a.paused ? musica.pausar() : tocar()));
  barra.addEventListener('input', () => {
    arrastrando = true;
    if (esta() && isFinite(a.duration)) tiempo.textContent = `${minutos((barra.value / 1000) * a.duration)} / ${minutos(a.duration)}`;
  });
  barra.addEventListener('change', () => {
    arrastrando = false;
    if (esta() && isFinite(a.duration)) a.currentTime = (barra.value / 1000) * a.duration;
  });
  if (ol) {
    lista.forEach((c, i) => ol.append(el('li', {}, el('button', {
      type: 'button',
      text: c.titulo || `Canción ${i + 1}`,
      onclick: () => { elegir(i); tocar(); }
    }))));
  }

  const eventos = { play: pintarEstado, pause: pintarEstado, timeupdate: pintarTiempo, loadedmetadata: pintarTiempo, error: () => { if (esta()) mostrarFalta(); pintarEstado(); } };
  Object.entries(eventos).forEach(([n, f]) => a.addEventListener(n, f));

  const nodo = lista.length
    ? el('div', { class: 'dia-cancion' },
      parrafos(dia.texto),
      tocadiscos,
      el('div', { class: 'cancion-info' }, tTitulo, tArtista),
      el('div', { class: 'controles' }, boton, barra, tiempo),
      falta, porque, ol)
    : el('div', { class: 'dia-cancion' }, parrafos(dia.texto),
      el('p', { class: 'falta-cancion', text: 'Aquí va nuestra canción 🎵 (todavía no está en datos.js → canciones)' }));
  if (lista.length) elegir(0);

  return {
    titulo: dia.titulo || 'Nuestra canción',
    nodo,
    alMostrar: () => { if (lista.length && !(esta() && !a.paused)) tocar(); },
    alCerrar: () => Object.entries(eventos).forEach(([n, f]) => a.removeEventListener(n, f))
  };
}

// ---------- ❓ ¿cuánto me conoces? ----------
function quiz(dia, D) {
  const preguntas = (D.quiz || []).filter((q) => q && q.pregunta && Array.isArray(q.opciones) && q.opciones.length > 1);
  const caja = el('div', { class: 'quiz' });
  let n = 0;
  let aciertos = 0;

  const final = () => {
    const total = preguntas.length;
    const mejor = Math.max(aciertos, leer('quiz', 0));
    guardar('quiz', mejor);
    const frase = aciertos === total ? '¡Perfecta! Me conoces mejor que nadie 😍'
      : aciertos >= Math.ceil(total * 0.6) ? '¡Muy bien! Se nota que pones atención ❤'
        : 'Mmm… vamos a tener que pasar más tiempo juntos 😏';
    caja.replaceChildren(
      el('div', { class: 'quiz-final' },
        el('span', { class: 'quiz-puntos', text: `${aciertos} / ${total}` }),
        el('p', { class: 'quiz-frase', text: frase }),
        el('button', { class: 'boton-dia', type: 'button', text: 'Jugar otra vez', onclick: () => { n = 0; aciertos = 0; pregunta(); } }))
    );
    if (aciertos >= Math.ceil(total * 0.6)) estallido(...centro(caja), CONFETI, 30);
  };

  const pregunta = () => {
    const q = preguntas[n];
    const buena = Math.min(Math.max(1, Number(q.correcta) || 1), q.opciones.length) - 1;
    const dato = el('p', { class: 'quiz-dato', hidden: true });
    const sig = el('button', {
      class: 'boton-dia', type: 'button', hidden: true,
      text: n + 1 < preguntas.length ? 'Siguiente →' : 'Ver resultado ✨',
      onclick: () => { n += 1; n < preguntas.length ? pregunta() : final(); }
    });
    const botones = q.opciones.map((op, i) => el('button', {
      class: 'quiz-opcion', type: 'button', text: op,
      onclick: (e) => {
        botones.forEach((b) => { b.disabled = true; });
        botones[buena].classList.add('bien');
        if (i === buena) {
          aciertos += 1;
          estallido(e.clientX, e.clientY, ['#4ade80', '#ffd447', '#fff'], 12);
        } else {
          botones[i].classList.add('mal');
        }
        dato.textContent = (i === buena ? '¡Sí! ' : 'Nop… ') + (q.dato || '');
        dato.hidden = false;
        sig.hidden = false;
      }
    }));
    caja.replaceChildren(
      el('p', { class: 'quiz-contador', text: `Pregunta ${n + 1} de ${preguntas.length}` }),
      el('div', { class: 'quiz-barra' }, el('i', { style: `width:${(n / preguntas.length) * 100}%` })),
      el('p', { class: 'quiz-pregunta', text: q.pregunta }),
      el('div', { class: 'quiz-opciones' }, botones),
      dato, sig
    );
  };

  if (preguntas.length) pregunta();
  else caja.append(el('p', { class: 'vacio', text: 'Aquí van las preguntas (datos.js → quiz).' }));
  return { titulo: dia.titulo || '¿Cuánto me conoces?', nodo: el('div', { class: 'dia-quiz' }, parrafos(dia.texto), caja) };
}

// ---------- 🧩 memorama con nuestras fotos ----------
function memorama(dia, D) {
  const fotos = [...new Set((D.memorama || []).map(Number))]
    .map((k) => recuerdo(D, k))
    .filter((r) => r && r.foto && !/\.(mp4|webm|mov|m4v)$/i.test(r.foto))
    .slice(0, 8);
  const tablero = el('div', { class: 'tablero' });
  const estado = el('p', { class: 'nota' });
  const nodo = el('div', { class: 'dia-memorama' }, parrafos(dia.texto), tablero, estado);
  if (fotos.length < 2) {
    tablero.replaceWith(el('p', { class: 'vacio', text: 'Aquí va el memorama (datos.js → memorama).' }));
    return { titulo: dia.titulo || 'Memorama', nodo };
  }

  let volteadas = [];
  let bloqueo = false;
  let movimientos = 0;
  let parejas = 0;
  const pintarEstado = () => { estado.textContent = `Movimientos: ${movimientos} · Parejas: ${parejas} de ${fotos.length}`; };

  const repartir = () => {
    volteadas = [];
    bloqueo = false;
    movimientos = 0;
    parejas = 0;
    pintarEstado();
    tablero.replaceChildren(...revolver([...fotos.keys(), ...fotos.keys()]).map((k) => {
      const r = fotos[k];
      const [fx, fy] = Array.isArray(r.enfoque) ? r.enfoque : [0.5, 0.5];
      const ficha = el('button', { class: 'ficha', type: 'button', 'aria-label': 'Carta del memorama' },
        el('span', { class: 'ficha-interior' },
          el('span', { class: 'ficha-atras' }, '❄'),
          el('span', {
            class: 'ficha-frente',
            style: `background-image:url("${r.foto.replace(/"/g, '\\"')}");background-position:${fx * 100}% ${fy * 100}%`
          })));
      ficha.dataset.k = k;
      ficha.addEventListener('click', () => voltear(ficha));
      return ficha;
    }));
  };

  const voltear = (ficha) => {
    if (bloqueo || ficha.classList.contains('volteada')) return;
    ficha.classList.add('volteada');
    volteadas.push(ficha);
    if (volteadas.length < 2) return;
    movimientos += 1;
    const [x, y] = volteadas;
    if (x.dataset.k === y.dataset.k) {
      parejas += 1;
      volteadas = [];
      [x, y].forEach((f) => f.classList.add('hecha'));
      estallido(...centro(y), ['#ff4d6d', '#ffd447', '#fff3c4'], 10);
      if (parejas === fotos.length) {
        const mejor = Math.min(movimientos, leer('memorama', Infinity) ?? Infinity);
        guardar('memorama', mejor);
        setTimeout(() => {
          estallido(...centro(tablero), CONFETI, 36);
          estado.replaceChildren(
            el('strong', { text: `¡Encontraste todas las parejas en ${movimientos} movimientos! 🧩` }),
            el('br'),
            el('button', { class: 'boton-dia', type: 'button', text: 'Jugar otra vez', onclick: repartir })
          );
        }, 450);
        return;
      }
    } else {
      bloqueo = true;
      setTimeout(() => {
        [x, y].forEach((f) => f.classList.remove('volteada'));
        volteadas = [];
        bloqueo = false;
      }, 900);
    }
    pintarEstado();
  };

  repartir();
  return { titulo: dia.titulo || 'Memorama', nodo };
}

// ---------- 🗓️ planes para el próximo año ----------
function planes(dia, D) {
  const lista = (D.planes || []).filter(Boolean);
  const hechos = new Set(leer('planes', []));
  const contador = el('p', { class: 'nota' });
  const pintar = () => { contador.textContent = `Cumplidos: ${[...hechos].filter((i) => i < lista.length).length} de ${lista.length}`; };
  const ul = el('ul', { class: 'lista-planes' }, lista.map((p, i) => {
    const caja = el('input', { type: 'checkbox' });
    caja.checked = hechos.has(i);
    caja.addEventListener('change', (e) => {
      if (caja.checked) {
        hechos.add(i);
        const r = caja.parentElement.getBoundingClientRect();
        estallido(r.left + 22, r.top + r.height / 2, ['#ff4d6d', '#ffd447', '#4ade80'], 10);
      } else {
        hechos.delete(i);
      }
      guardar('planes', [...hechos]);
      pintar();
      e.stopPropagation();
    });
    return el('li', {}, el('label', {}, caja, el('span', { class: 'check', 'aria-hidden': 'true' }), el('span', { text: p })));
  }));
  pintar();
  const nodo = el('div', { class: 'dia-planes' }, parrafos(dia.texto), ul, contador);
  return { titulo: dia.titulo || 'Nuestros planes', nodo };
}

const TIPOS = { bienvenida, mensaje, vale, razones, cancion, quiz, memorama, planes };

/** Dibuja la sorpresa de un día (menos "foto" y "ramo", que tienen su propia pantalla). */
export function renderizarDia(dia, D) {
  const f = TIPOS[dia.tipo] || mensaje;
  return f(dia, D);
}
