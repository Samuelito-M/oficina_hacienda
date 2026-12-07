import { crearExcel } from './excel.js';
import { encLimpiarEncuesta, encNormalizar, encEsPregunta, encConOpciones, encPuntaje, encBien, ENC_MAX_ITEMS, ENC_MAX_OPCIONES, ENC_MAX_FILAS, ENC_MAX_CORTA, ENC_MAX_PARRAFO } from './encuestaNucleo.js';

export { encNormalizar, encEsPregunta, encConOpciones, encPuntaje, encBien, ENC_MAX_ITEMS, ENC_MAX_OPCIONES, ENC_MAX_FILAS, ENC_MAX_CORTA, ENC_MAX_PARRAFO };

export const TIPOS_PREGUNTA = [
  { k: 'corta', n: 'Respuesta corta', i: '▭' },
  { k: 'parrafo', n: 'Párrafo', i: '☰' },
  { k: 'una', n: 'Opción múltiple', i: '◉' },
  { k: 'varias', n: 'Casillas', i: '☑' },
  { k: 'lista', n: 'Desplegable', i: '▾' },
  { k: 'sino', n: 'Sí o no', i: '⇄' },
  { k: 'escala', n: 'Escala lineal', i: '⋯' },
  { k: 'estrellas', n: 'Calificación (estrellas)', i: '★' },
  { k: 'cuadricula', n: 'Cuadrícula de opción múltiple', i: '⊞' },
  { k: 'cuadricula_varias', n: 'Cuadrícula de casillas', i: '⊟' },
  { k: 'fecha', n: 'Fecha', i: '📅' },
  { k: 'hora', n: 'Hora', i: '🕒' }
];
export const nombreTipo = (t) => (TIPOS_PREGUNTA.find((x) => x.k === t) || {}).n || t;

export const CARITAS = ['😞', '🙁', '😐', '🙂', '😄'];
export const COLORES = [
  { k: '', n: 'Café (normal)' },
  { k: '#2f6f4f', n: 'Verde' },
  { k: '#2b5c8a', n: 'Azul' },
  { k: '#8a2b2b', n: 'Rojo navideño' },
  { k: '#6a3d8a', n: 'Morado' },
  { k: '#b5651d', n: 'Naranja' }
];
export const MAX_TEXTO_RESPUESTA = ENC_MAX_PARRAFO;

const RE_SCRIPT = /^https:\/\/script\.google\.com\/(?:a\/macros\/[^/]+\/|a\/[^/]+\/macros\/|macros\/)s\/([A-Za-z0-9_-]+)\/exec/;

let siguiente = 1;
const idPregunta = () => `p${Date.now().toString(36).slice(-5)}${(siguiente++).toString(36)}`;

export function nuevaPregunta(tipo = 'una') {
  const p = { id: idPregunta(), tipo, texto: '', ayuda: '', obligatoria: true };
  return completarTipo(p, tipo);
}

export const nuevoTitulo = () => ({ id: idPregunta(), tipo: 'titulo', texto: '', ayuda: '' });
export const nuevaSeccion = () => ({ id: idPregunta(), tipo: 'seccion', texto: '', ayuda: '', ir: '' });

function completarTipo(p, tipo) {
  const q = { ...p, tipo };
  if (encConOpciones(tipo)) q.opciones = Array.isArray(p.opciones) && p.opciones.length && encConOpciones(p.tipo) ? p.opciones : ['Opción 1'];
  else delete q.opciones;
  if (tipo === 'sino') q.opciones = ['Sí', 'No'];
  if (tipo !== 'una' && tipo !== 'varias') delete q.otro;
  if (tipo !== 'varias') {
    delete q.minSel;
    delete q.maxSel;
  }
  if (tipo !== 'una' && tipo !== 'lista') delete q.ir;
  if (tipo === 'escala') q.escala = p.escala || { de: 1, a: 5, izq: '', der: '', caras: false };
  else delete q.escala;
  if (tipo === 'estrellas') q.estrellas = p.estrellas || 5;
  else delete q.estrellas;
  if (tipo === 'cuadricula' || tipo === 'cuadricula_varias') {
    q.filas = p.filas && p.filas.length ? p.filas : ['Fila 1'];
    q.columnas = p.columnas && p.columnas.length ? p.columnas : ['Columna 1'];
  } else {
    delete q.filas;
    delete q.columnas;
  }
  if (tipo !== 'corta') delete q.valida;
  if (!['una', 'lista', 'sino', 'varias', 'corta'].includes(tipo)) {
    delete q.correcta;
    delete q.puntos;
  } else if (p.tipo !== tipo) delete q.correcta;
  return q;
}

export const cambiarTipo = (p, tipo) => completarTipo(p, tipo);

export function duplicarPregunta(p) {
  return JSON.parse(JSON.stringify({ ...p, id: idPregunta() }));
}

const P = (tipo, texto, extra = {}) => ({ ...nuevaPregunta(tipo), texto, ...extra });

export const PLANTILLAS = [
  {
    k: 'navidad',
    n: 'Almuerzo navideño',
    d: '¿Restaurante o en la villa?',
    crear: () => ({
      titulo: 'Almuerzo navideño',
      intro: '¡Se viene el almuerzo de Navidad! Queremos saber qué prefieren.',
      anonima: false,
      ajustes: { color: '#8a2b2b' },
      preguntas: [P('una', '¿Dónde prefieres que sea el almuerzo navideño?', { opciones: ['En un restaurante', 'En la villa, con comida hecha aquí', 'Me da igual'] }), P('parrafo', '¿Alguna idea o comentario?', { obligatoria: false })]
    })
  },
  {
    k: 'blanco',
    n: 'En blanco',
    d: 'Empezar de cero',
    crear: () => ({ titulo: '', intro: '', anonima: false, ajustes: {}, preguntas: [nuevaPregunta('una')] })
  }
];

export function problemasEncuesta(e) {
  const out = [];
  if (!String(e.titulo || '').trim()) out.push('Ponle un título a la encuesta.');
  const items = e.preguntas || [];
  if (!items.some(encEsPregunta)) out.push('Agrega al menos una pregunta.');
  let n = 0;
  items.forEach((p) => {
    if (!encEsPregunta(p)) return;
    n++;
    if (!String(p.texto || '').trim()) out.push(`Escribe la pregunta ${n}.`);
    if (encConOpciones(p.tipo) && !(p.opciones || []).some((o) => String(o).trim())) out.push(`La pregunta ${n} necesita al menos una opción.`);
    if ((p.tipo === 'cuadricula' || p.tipo === 'cuadricula_varias') && (!(p.filas || []).some((o) => String(o).trim()) || !(p.columnas || []).some((o) => String(o).trim()))) out.push(`La pregunta ${n} necesita filas y columnas.`);
    if (p.tipo === 'varias' && p.minSel && p.maxSel && +p.minSel > +p.maxSel) out.push(`En la pregunta ${n}, el mínimo de casillas es mayor que el máximo.`);
    if (e.ajustes && e.ajustes.cuestionario && p.puntos > 0 && (p.correcta === undefined || (Array.isArray(p.correcta) && !p.correcta.length))) out.push(`La pregunta ${n} vale puntos pero no tiene respuesta correcta.`);
  });
  if (items.length > ENC_MAX_ITEMS) out.push(`Máximo ${ENC_MAX_ITEMS} preguntas y bloques.`);
  if (e.cierra && !/^20\d\d-\d\d-\d\d$/.test(e.cierra)) out.push('La fecha límite no es válida.');
  if (!out.length) {
    try {
      encLimpiarEncuesta(paraEnviar(e));
    } catch {
      out.push('Revisa que cada pregunta tenga su texto y sus opciones.');
    }
  }
  return out;
}

function paraEnviar(e) {
  return {
    ...e,
    preguntas: (e.preguntas || []).map((p) => {
      const q = { ...p };
      for (const k of ['opciones', 'filas', 'columnas']) if (Array.isArray(q[k])) q[k] = q[k].map((o) => String(o).trim()).filter(Boolean);
      return q;
    })
  };
}

export function paraGuardar(e) {
  const l = encLimpiarEncuesta(paraEnviar(e));
  if (!l.id) delete l.id;
  return l;
}

export function estadoTexto(e) {
  if (e.estado === 'borrador') return { k: 'borrador', t: 'Borrador' };
  if (e.estado === 'cerrada') return { k: 'cerrada', t: 'Cerrada' };
  if (e.abierta === false) return { k: 'cerrada', t: 'Cerrada (pasó la fecha)' };
  return { k: 'abierta', t: 'Abierta' };
}

export function mezclar(lista, semilla) {
  const l = [...lista];
  let s = 0;
  for (const c of String(semilla)) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  for (let i = l.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) >>> 0;
    const j = s % (i + 1);
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export function fechaBonita(iso) {
  if (!/^\d{4}-\d{2}-\d{2}/.test(String(iso || ''))) return '';
  return `${+iso.slice(8, 10)} de ${MESES[+iso.slice(5, 7) - 1]}`;
}

export function fechaHora(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return '';
  return d.toLocaleString('es-EC', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

const estrellasTxt = (n, max) => `${'★'.repeat(n)}${'☆'.repeat(Math.max(0, max - n))}`;

export function valorTexto(p, v) {
  if (v === undefined || v === null || v === '') return '';
  if (p.tipo === 'varias') return (Array.isArray(v) ? v : []).map((x) => (typeof x === 'string' ? x : `Otro: ${x.otro}`)).join(', ');
  if (p.tipo === 'una' && typeof v === 'object') return `Otro: ${v.otro}`;
  if (p.tipo === 'cuadricula' || p.tipo === 'cuadricula_varias')
    return Object.keys(v)
      .map((f) => `${f}: ${Array.isArray(v[f]) ? v[f].join(', ') : v[f]}`)
      .join(' · ');
  if (p.tipo === 'escala') return p.escala && p.escala.caras ? `${CARITAS[v - 1] || ''} ${v}` : String(v);
  if (p.tipo === 'estrellas') return `${estrellasTxt(v, p.estrellas || 5)} (${v})`;
  if (p.tipo === 'fecha') return `${fechaBonita(v)} ${String(v).slice(0, 4)}`;
  return String(v);
}

export function categorias(p) {
  if (p.tipo === 'escala') {
    const s = p.escala || { de: 1, a: 5 };
    const l = [];
    for (let i = s.de; i <= s.a; i++) l.push(i);
    return l;
  }
  if (p.tipo === 'estrellas') return Array.from({ length: p.estrellas || 5 }, (_, i) => i + 1);
  return [...(p.opciones || []), ...(p.otro ? ['Otro'] : [])];
}

export function etiquetaCategoria(p, c) {
  if (p.tipo === 'escala') {
    const s = p.escala || {};
    const extra = c === s.de && s.izq ? ` (${s.izq})` : c === s.a && s.der ? ` (${s.der})` : '';
    return `${s.caras ? `${CARITAS[c - 1] || ''} ` : ''}${c}${extra}`;
  }
  if (p.tipo === 'estrellas') return estrellasTxt(c, p.estrellas || 5);
  return String(c);
}

export function resumen(encuesta, respuestas) {
  const e = encNormalizar(encuesta);
  return e.preguntas.filter(encEsPregunta).map((p) => {
    const base = { p, total: 0, opciones: [], ganadoras: [], promedio: null, textos: [], otros: [], filas: [], aciertos: null };
    let aciertos = 0;
    if (['una', 'varias', 'lista', 'sino', 'escala', 'estrellas'].includes(p.tipo)) {
      const cats = categorias(p);
      const conteo = new Map(cats.map((c) => [c, 0]));
      let suma = 0;
      for (const r of respuestas) {
        const v = r.respuestas ? r.respuestas[p.id] : undefined;
        if (v === undefined || v === null || v === '') continue;
        const lista = Array.isArray(v) ? v : [v];
        let valida = false;
        for (const x of lista) {
          if (x && typeof x === 'object') {
            if (conteo.has('Otro')) {
              conteo.set('Otro', conteo.get('Otro') + 1);
              base.otros.push({ persona: r.persona || '', t: x.otro });
              valida = true;
            }
            continue;
          }
          if (!conteo.has(x)) continue;
          conteo.set(x, conteo.get(x) + 1);
          valida = true;
          if (p.tipo === 'escala' || p.tipo === 'estrellas') suma += x;
        }
        if (valida) {
          base.total++;
          if (p.correcta !== undefined && encBien(p, v)) aciertos++;
        }
      }
      base.opciones = cats.map((c) => ({ o: c, n: conteo.get(c), pct: base.total ? Math.round((conteo.get(c) * 100) / base.total) : 0 }));
      const max = Math.max(0, ...base.opciones.map((x) => x.n));
      base.ganadoras = max > 0 ? base.opciones.filter((x) => x.n === max).map((x) => x.o) : [];
      if ((p.tipo === 'escala' || p.tipo === 'estrellas') && base.total) base.promedio = Math.round((suma / base.total) * 10) / 10;
    } else if (p.tipo === 'cuadricula' || p.tipo === 'cuadricula_varias') {
      const m = new Map(p.filas.map((f) => [f, new Map(p.columnas.map((c) => [c, 0]))]));
      for (const r of respuestas) {
        const v = r.respuestas ? r.respuestas[p.id] : undefined;
        if (!v || typeof v !== 'object') continue;
        let alguna = false;
        for (const f of p.filas) {
          const x = v[f];
          for (const c of Array.isArray(x) ? x : x ? [x] : []) {
            if (m.get(f).has(c)) {
              m.get(f).set(c, m.get(f).get(c) + 1);
              alguna = true;
            }
          }
        }
        if (alguna) base.total++;
      }
      base.filas = p.filas.map((f) => {
        const cols = p.columnas.map((c) => ({ c, n: m.get(f).get(c) }));
        const max = Math.max(0, ...cols.map((x) => x.n));
        return { f, cols, max };
      });
    } else {
      for (const r of respuestas) {
        const v = r.respuestas ? r.respuestas[p.id] : undefined;
        if (v === undefined || v === null || v === '') continue;
        base.total++;
        base.textos.push({ persona: r.persona || '', t: p.tipo === 'fecha' ? valorTexto(p, v) : String(v), v });
        if (p.correcta !== undefined && encBien(p, v)) aciertos++;
      }
      if (p.tipo === 'fecha' || p.tipo === 'hora') base.textos.sort((a, b) => String(a.v).localeCompare(String(b.v)));
    }
    if (p.correcta !== undefined && p.puntos) base.aciertos = aciertos;
    return base;
  });
}

export function quienes(encuesta, respuestas) {
  if (encuesta.anonima) return { respondieron: [], faltan: [] };
  const ya = new Set(respuestas.map((r) => r.persona).filter(Boolean));
  return { respondieron: encuesta.personas.filter((p) => ya.has(p.id)), faltan: encuesta.personas.filter((p) => !ya.has(p.id)) };
}

export const nombreDe = (encuesta, id) => ((encuesta.personas || []).find((p) => p.id === id) || {}).n || id || 'Anónimo';

export function idDelScript(url) {
  const m = String(url || '')
    .trim()
    .match(RE_SCRIPT);
  return m ? m[1] : '';
}

export function linkEncuesta(base, url, id) {
  const s = idDelScript(url);
  return `${String(base).replace(/#.*$/, '')}#encuesta=${encodeURIComponent(id)}${s ? `&s=${encodeURIComponent(s)}` : ''}`;
}

export function leerLinkEncuesta(hash) {
  const h = String(hash || '').replace(/^#/, '');
  if (!/^encuesta=/.test(h)) return null;
  const params = new URLSearchParams(h);
  const id = params.get('encuesta') || '';
  const s = params.get('s') || '';
  if (!/^e[a-z0-9]{8,24}$/.test(id)) return { id: '', url: '' };
  return { id, url: /^[A-Za-z0-9_-]{3,200}$/.test(s) ? `https://script.google.com/macros/s/${s}/exec` : '' };
}

export function mensajeWhatsApp(e, link) {
  const fecha = e.cierra ? ` hasta el ${fechaBonita(e.cierra)}` : '';
  return `Hola 👋 Les comparto una encuesta: *${e.titulo}*.\n${e.anonima ? 'Es anónima. ' : 'Escoge tu nombre y responde. '}Pueden responder${fecha} aquí:\n${link}`;
}

export async function excelResultados(encuesta, respuestas, JSZip) {
  const e = encNormalizar(encuesta);
  const r = resumen(e, respuestas);
  const filasResumen = [];
  for (const x of r) {
    filasResumen.push([x.p.texto, nombreTipo(x.p.tipo), x.total, '']);
    if (x.opciones.length) {
      for (const o of x.opciones) filasResumen.push(['', etiquetaCategoria(x.p, o.o), o.n, `${o.pct}%`]);
      if (x.promedio != null) filasResumen.push(['', 'Promedio', x.promedio, '']);
      for (const t of x.otros) filasResumen.push(['', `Otro: ${t.t}${e.anonima ? '' : ` (${nombreDe(e, t.persona)})`}`, '', '']);
    }
    for (const f of x.filas) filasResumen.push(['', f.f, '', f.cols.map((c) => `${c.c}: ${c.n}`).join(' · ')]);
    for (const t of x.textos) filasResumen.push(['', e.anonima ? t.t : `${nombreDe(e, t.persona)}: ${t.t}`, '', '']);
    if (x.aciertos != null) filasResumen.push(['', 'Respondieron bien', x.aciertos, x.total ? `${Math.round((x.aciertos * 100) / x.total)}%` : '']);
    filasResumen.push(['', '', '', '']);
  }
  const preguntas = e.preguntas.filter(encEsPregunta);
  const quiz = e.ajustes && e.ajustes.cuestionario;
  const cols = [...(e.anonima ? [] : [{ t: 'Persona', w: 20 }]), { t: 'Fecha', w: 18 }, ...(quiz ? [{ t: 'Puntaje', w: 10 }] : [])];
  for (const p of preguntas) {
    if (p.tipo === 'cuadricula' || p.tipo === 'cuadricula_varias') for (const f of p.filas) cols.push({ t: `${p.texto.slice(0, 40)} [${f}]`, w: 22 });
    else cols.push({ t: p.texto.slice(0, 60), w: p.tipo === 'parrafo' ? 45 : 26 });
  }
  const filas = respuestas.map((x) => {
    const fila = [...(e.anonima ? [] : [nombreDe(e, x.persona)]), fechaHora(x.fecha)];
    if (quiz) {
      const pts = encPuntaje(e, x.respuestas);
      fila.push(pts ? `${pts.puntos} / ${pts.total}` : '');
    }
    for (const p of preguntas) {
      const v = x.respuestas[p.id];
      if (p.tipo === 'cuadricula' || p.tipo === 'cuadricula_varias') for (const f of p.filas) fila.push(v && v[f] ? (Array.isArray(v[f]) ? v[f].join(', ') : v[f]) : '');
      else fila.push(valorTexto(p, v));
    }
    return fila;
  });
  const hojas = [
    {
      nombre: 'Resumen',
      columnas: [
        { t: 'Pregunta', w: 46 },
        { t: 'Respuesta', w: 40 },
        { t: 'Cuántos', w: 10 },
        { t: '%', w: 18 }
      ],
      filas: filasResumen,
      filtro: false
    },
    { nombre: 'Respuestas', columnas: cols, filas }
  ];
  if (!e.anonima) {
    const q = quienes(e, respuestas);
    hojas.push({ nombre: 'Faltan', columnas: [{ t: 'Todavía no responden', w: 30 }], filas: q.faltan.map((p) => [p.n]) });
  }
  return crearExcel(hojas, JSZip);
}
