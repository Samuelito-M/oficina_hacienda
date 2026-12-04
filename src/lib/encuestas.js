import { crearExcel } from './excel.js';

export const TIPOS_PREGUNTA = [
  { k: 'una', n: 'Una opción' },
  { k: 'varias', n: 'Varias opciones' },
  { k: 'sino', n: 'Sí o no' },
  { k: 'escala', n: 'Escala del 1 al 5' },
  { k: 'texto', n: 'Respuesta escrita' }
];

export const CARITAS = ['😞', '🙁', '😐', '🙂', '😄'];
export const MAX_PREGUNTAS = 30;
export const MAX_OPCIONES = 12;
export const MAX_TEXTO_RESPUESTA = 500;

const RE_SCRIPT = /^https:\/\/script\.google\.com\/(?:a\/macros\/[^/]+\/|a\/[^/]+\/macros\/|macros\/)s\/([A-Za-z0-9_-]+)\/exec/;

let siguiente = 1;
const idPregunta = () => `p${Date.now().toString(36).slice(-5)}${(siguiente++).toString(36)}`;

export function nuevaPregunta(tipo = 'una') {
  return { id: idPregunta(), tipo, texto: '', opciones: tipo === 'una' || tipo === 'varias' ? ['', ''] : [], obligatoria: true };
}

const P = (tipo, texto, opciones = [], obligatoria = true) => ({ id: idPregunta(), tipo, texto, opciones, obligatoria });

export const PLANTILLAS = [
  {
    k: 'navidad',
    n: 'Almuerzo navideño',
    d: '¿Restaurante o en la villa?',
    crear: () => ({
      titulo: 'Almuerzo navideño',
      intro: '¡Se viene el almuerzo de Navidad! Queremos saber qué prefieren.',
      anonima: false,
      preguntas: [P('una', '¿Dónde prefieres que sea el almuerzo navideño?', ['En un restaurante', 'En la villa, con comida hecha aquí', 'Me da igual']), P('texto', '¿Alguna idea o comentario?', [], false)]
    })
  },
  {
    k: 'vacaciones',
    n: 'Fechas de vacaciones',
    d: 'Qué meses prefieren',
    crear: () => ({
      titulo: 'Fechas de vacaciones',
      intro: 'Para organizar las vacaciones del próximo año.',
      anonima: false,
      preguntas: [
        P('varias', '¿En qué meses te gustaría tomar tus vacaciones?', ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']),
        P('texto', '¿Hay alguna fecha que necesites sí o sí?', [], false)
      ]
    })
  },
  {
    k: 'clima',
    n: '¿Cómo te sientes en el trabajo?',
    d: 'Anónima',
    crear: () => ({
      titulo: '¿Cómo te sientes en el trabajo?',
      intro: 'Esta encuesta es anónima: nadie sabe quién respondió qué.',
      anonima: true,
      preguntas: [P('escala', 'En general, ¿cómo te sientes trabajando aquí?'), P('escala', '¿Cómo te sientes con tu horario?'), P('sino', '¿Sientes que te escuchan cuando tienes una idea o un problema?'), P('texto', '¿Qué mejorarías?', [], false)]
    })
  },
  {
    k: 'capacitacion',
    n: 'Después de una capacitación',
    d: 'Qué tal estuvo',
    crear: () => ({
      titulo: '¿Qué tal estuvo la capacitación?',
      intro: '',
      anonima: true,
      preguntas: [P('escala', '¿Qué tan útil fue para tu trabajo?'), P('sino', '¿Te gustaría otra sobre el mismo tema?'), P('texto', '¿Qué tema te gustaría para la próxima?', [], false)]
    })
  },
  {
    k: 'blanco',
    n: 'En blanco',
    d: 'Empezar de cero',
    crear: () => ({ titulo: '', intro: '', anonima: false, preguntas: [nuevaPregunta('una')] })
  }
];

export function problemasEncuesta(e) {
  const out = [];
  if (!String(e.titulo || '').trim()) out.push('Ponle un título a la encuesta.');
  if (!e.preguntas || !e.preguntas.length) out.push('Agrega al menos una pregunta.');
  (e.preguntas || []).forEach((p, i) => {
    if (!String(p.texto || '').trim()) out.push(`Escribe la pregunta ${i + 1}.`);
    if ((p.tipo === 'una' || p.tipo === 'varias') && p.opciones.filter((o) => String(o).trim()).length < 2) out.push(`La pregunta ${i + 1} necesita al menos 2 opciones.`);
  });
  if (e.cierra && !/^20\d\d-\d\d-\d\d$/.test(e.cierra)) out.push('La fecha límite no es válida.');
  return out;
}

export function paraGuardar(e) {
  return {
    ...(e.id ? { id: e.id } : {}),
    titulo: String(e.titulo || '').trim(),
    intro: String(e.intro || '').trim(),
    anonima: !!e.anonima,
    personas: e.anonima ? [] : (e.personas || []).map((p) => ({ id: p.id, n: p.n })),
    cierra: e.cierra || '',
    estado: e.estado || 'borrador',
    preguntas: (e.preguntas || []).map((p) => ({
      id: p.id,
      tipo: p.tipo,
      texto: String(p.texto || '').trim(),
      opciones: p.tipo === 'una' || p.tipo === 'varias' ? p.opciones.map((o) => String(o).trim()).filter(Boolean) : [],
      obligatoria: p.obligatoria !== false
    }))
  };
}

export function estadoTexto(e) {
  if (e.estado === 'borrador') return { k: 'borrador', t: 'Borrador' };
  if (e.estado === 'cerrada') return { k: 'cerrada', t: 'Cerrada' };
  if (e.abierta === false) return { k: 'cerrada', t: 'Cerrada (pasó la fecha)' };
  return { k: 'abierta', t: 'Abierta' };
}

export function resumen(encuesta, respuestas) {
  return encuesta.preguntas.map((p) => {
    const conteo = new Map((p.tipo === 'escala' ? [1, 2, 3, 4, 5] : p.opciones).map((o) => [o, 0]));
    const textos = [];
    let total = 0;
    let suma = 0;
    for (const r of respuestas) {
      const v = r.respuestas ? r.respuestas[p.id] : undefined;
      if (v === undefined || v === null || v === '') continue;
      if (p.tipo === 'texto') {
        textos.push({ persona: r.persona || '', t: String(v) });
        total++;
        continue;
      }
      const lista = Array.isArray(v) ? v : [v];
      let valida = false;
      for (const x of lista) {
        if (!conteo.has(x)) continue;
        conteo.set(x, conteo.get(x) + 1);
        valida = true;
        if (p.tipo === 'escala') suma += x;
      }
      if (valida) total++;
    }
    const opciones = Array.from(conteo.entries()).map(([o, n]) => ({ o, n, pct: total ? Math.round((n * 100) / total) : 0 }));
    const max = Math.max(0, ...opciones.map((x) => x.n));
    const ganadoras = max > 0 ? opciones.filter((x) => x.n === max).map((x) => x.o) : [];
    return { p, total, opciones, ganadoras, promedio: p.tipo === 'escala' && total ? Math.round((suma / total) * 10) / 10 : null, textos };
  });
}

export function quienes(encuesta, respuestas) {
  if (encuesta.anonima) return { respondieron: [], faltan: [] };
  const ya = new Set(respuestas.map((r) => r.persona).filter(Boolean));
  return { respondieron: encuesta.personas.filter((p) => ya.has(p.id)), faltan: encuesta.personas.filter((p) => !ya.has(p.id)) };
}

export const nombreDe = (encuesta, id) => ((encuesta.personas || []).find((p) => p.id === id) || {}).n || id;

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
  return `Hola 👋 Les comparto una encuesta: *${e.titulo}*.\n${e.anonima ? 'Es anónima. ' : 'Escoge tu nombre y responde. '}Toma menos de un minuto. Pueden responder${fecha} aquí:\n${link}`;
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

export async function excelResultados(encuesta, respuestas, JSZip) {
  const r = resumen(encuesta, respuestas);
  const filasResumen = [];
  for (const x of r) {
    filasResumen.push([x.p.texto, '', '']);
    if (x.p.tipo === 'texto') {
      for (const t of x.textos) filasResumen.push(['', encuesta.anonima ? t.t : `${nombreDe(encuesta, t.persona)}: ${t.t}`, '']);
    } else {
      for (const o of x.opciones) filasResumen.push(['', x.p.tipo === 'escala' ? `${o.o} ${CARITAS[o.o - 1]}` : o.o, o.n, `${o.pct}%`]);
      if (x.promedio != null) filasResumen.push(['', 'Promedio', x.promedio, '']);
    }
    filasResumen.push(['', '', '']);
  }
  const valor = (p, v) => (v == null ? '' : Array.isArray(v) ? v.join(', ') : String(v));
  const cols = [...(encuesta.anonima ? [] : [{ t: 'Persona', w: 20 }]), { t: 'Fecha', w: 18 }, ...encuesta.preguntas.map((p) => ({ t: p.texto.slice(0, 60), w: p.tipo === 'texto' ? 45 : 26 }))];
  const filas = respuestas.map((x) => [...(encuesta.anonima ? [] : [nombreDe(encuesta, x.persona)]), fechaHora(x.fecha), ...encuesta.preguntas.map((p) => valor(p, x.respuestas[p.id]))]);
  const hojas = [
    {
      nombre: 'Resumen',
      columnas: [
        { t: 'Pregunta', w: 46 },
        { t: 'Respuesta', w: 40 },
        { t: 'Cuántos', w: 10 },
        { t: '%', w: 8 }
      ],
      filas: filasResumen,
      filtro: false
    },
    { nombre: 'Respuestas', columnas: cols, filas }
  ];
  if (!encuesta.anonima) {
    const q = quienes(encuesta, respuestas);
    hojas.push({ nombre: 'Faltan', columnas: [{ t: 'Todavía no responden', w: 30 }], filas: q.faltan.map((p) => [p.n]) });
  }
  return crearExcel(hojas, JSZip);
}
