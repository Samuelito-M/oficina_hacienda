import JSZip from 'jszip';
import path from 'path';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { DOMParser, XMLSerializer } = await import('@xmldom/xmldom');
globalThis.DOMParser = DOMParser;
globalThis.XMLSerializer = XMLSerializer;
const L = await import('../src/lib/encuestas.js');
const { entender } = await import('../src/lib/asistente/entender.js');
const { responder } = await import('../src/lib/asistente/responder.js');
const { idioma } = await import('../src/lib/asistente/texto.js');
const { pideEncuesta, elegirEncuesta } = await import('../src/lib/asistente/encuestasChat.js');
const crear = require('./gasSim.cjs');
const ok = (c, m) => { console.log((c ? 'ok - ' : 'FALLA - ') + m); if (!c) process.exitCode = 1; };

const nav = L.PLANTILLAS.find((p) => p.k === 'navidad').crear();
ok(nav.titulo === 'Almuerzo navideño' && !nav.anonima, 'plantilla navideña con nombre');
ok(nav.preguntas[0].opciones.includes('En un restaurante') && nav.preguntas[0].opciones.includes('En la villa, con comida hecha aquí'), 'opciones restaurante / villa');
ok(L.PLANTILLAS.every((p) => L.problemasEncuesta({ ...p.crear(), titulo: p.crear().titulo || 'x', preguntas: p.k === 'blanco' ? [{ ...L.nuevaPregunta('sino'), texto: 'a' }] : p.crear().preguntas }).length === 0), 'todas las plantillas son válidas');
ok(L.PLANTILLAS.every((p) => p.crear().preguntas.every((q) => /^p[0-9a-z]{1,12}$/.test(q.id))), 'ids de preguntas válidos para el servidor');
const ids = new Set(L.PLANTILLAS.flatMap((p) => p.crear().preguntas.map((q) => q.id)));
ok(ids.size === L.PLANTILLAS.reduce((n, p) => n + p.crear().preguntas.length, 0), 'ids de preguntas no se repiten');
ok(L.problemasEncuesta({ titulo: '', preguntas: [] }).length === 2, 'pide título y preguntas');
ok(L.problemasEncuesta({ titulo: 'x', preguntas: [{ tipo: 'una', texto: 'a', opciones: [' ', ''] }] }).some((x) => x.includes('al menos una opción')), 'pide al menos una opción');
ok(L.PLANTILLAS.map((p) => p.k).join() === 'navidad,blanco', 'solo quedan el almuerzo y en blanco');
const g = L.paraGuardar({ ...nav, anonima: true, personas: [{ id: 'a', n: 'A' }], preguntas: [{ id: 'p1', tipo: 'una', texto: ' ¿x? ', opciones: ['a', ' ', 'b '], obligatoria: true }] });
ok(g.personas.length === 0 && g.preguntas[0].texto === '¿x?' && g.preguntas[0].opciones.join() === 'a,b', 'paraGuardar limpia');

const URLS = 'https://script.google.com/macros/s/AKfycbxABCDEFGHIJ_klm-123/exec';
const link = L.linkEncuesta('https://oficina.pages.dev/#control', URLS, 'eabc12345678');
ok(link === 'https://oficina.pages.dev/#encuesta=eabc12345678&s=AKfycbxABCDEFGHIJ_klm-123', 'link: ' + link);
const lk = L.leerLinkEncuesta('#encuesta=eabc12345678&s=AKfycbxABCDEFGHIJ_klm-123');
ok(lk.id === 'eabc12345678' && lk.url === URLS, 'leer link');
ok(L.leerLinkEncuesta('#encuesta=../x&s=a').id === '' && L.leerLinkEncuesta('#control') === null, 'link raro no se acepta');
ok(L.leerLinkEncuesta('#encuesta=eabc12345678&s=a/b').url === '', 'script raro no se acepta');
ok(L.linkEncuesta('https://x.dev/', 'https://script.google.com/a/macros/hoh.org/s/ID123/exec', 'eabc12345678').endsWith('&s=ID123'), 'link con dominio de Workspace');
ok(L.mensajeWhatsApp({ ...nav, cierra: '2026-12-15' }, link).includes('15 de diciembre') && L.mensajeWhatsApp(nav, link).includes(link), 'mensaje de WhatsApp');

const enc = { ...nav, id: 'eabc12345678', personas: [{ id: 'tania', n: 'Tania' }, { id: 'miguel', n: 'Miguel' }, { id: 'wendy', n: 'Wendy' }] };
const p1 = enc.preguntas[0].id;
const p2 = enc.preguntas[1].id;
const resp = [
  { fecha: '2026-12-01T10:00:00Z', persona: 'tania', respuestas: { [p1]: 'En la villa, con comida hecha aquí' } },
  { fecha: '2026-12-01T11:00:00Z', persona: 'miguel', respuestas: { [p1]: 'En un restaurante', [p2]: 'Postre' } },
  { fecha: '2026-12-01T12:00:00Z', persona: 'x', respuestas: { [p1]: 'Opción borrada' } }
];
const r = L.resumen(enc, resp);
ok(r[0].total === 2 && r[0].opciones.find((o) => o.o === 'En un restaurante').pct === 50, 'resumen ignora opciones que ya no existen');
ok(r[0].ganadoras.length === 2, 'empate');
ok(r[1].textos.length === 1 && r[1].textos[0].persona === 'miguel', 'textos con persona');
const q = L.quienes(enc, resp);
ok(q.faltan.map((p) => p.n).join() === 'Wendy' && q.respondieron.length === 2, 'quién falta');
const esc = { id: 'e1', titulo: 'c', anonima: true, personas: [], preguntas: [{ id: 'p1', tipo: 'escala', texto: 'x', opciones: [] }, { id: 'p2', tipo: 'varias', texto: 'y', opciones: ['a', 'b', 'c'] }] };
const r2 = L.resumen(esc, [{ persona: '', respuestas: { p1: 5, p2: ['a', 'b'] } }, { persona: '', respuestas: { p1: 2, p2: ['a'] } }]);
ok(r2[0].promedio === 3.5 && r2[1].opciones.find((o) => o.o === 'a').pct === 100 && r2[1].opciones.find((o) => o.o === 'b').pct === 50, 'escala y varias');
ok(L.quienes(esc, []).faltan.length === 0, 'anónima no tiene faltan');
const xlsx = await L.excelResultados(enc, resp, JSZip);
const z = await JSZip.loadAsync(xlsx);
const hojas = Object.keys(z.files).filter((f) => /worksheets\/sheet\d+\.xml$/.test(f));
const s2 = await z.file('xl/worksheets/sheet2.xml').async('string');
ok(hojas.length === 3 && s2.includes('Miguel') && s2.includes('Postre'), 'Excel con resumen, respuestas y faltan');
const xa = await JSZip.loadAsync(await L.excelResultados(esc, [{ fecha: '2026-12-01T10:00:00Z', persona: '', respuestas: { p1: 4 } }], JSZip));
ok(Object.keys(xa.files).filter((f) => /worksheets\/sheet\d+\.xml$/.test(f)).length === 2 && !(await xa.file('xl/worksheets/sheet2.xml').async('string')).includes('Persona'), 'Excel anónimo sin columna Persona');

for (const [t, modo] of [['¿cómo va la encuesta?', 'resumen'], ['resultados de la encuesta del almuerzo', 'resumen'], ['¿quién falta por responder la encuesta?', 'faltan'], ['quienes no han respondido la encuesta', 'faltan'], ['dame el link de la encuesta', 'link'], ['pásame el qr de la encuesta navideña', 'link'], ['how is the survey going?', 'resumen'], ["who hasn't answered the survey", 'faltan'], ['que encuestas tengo', 'lista']]) {
  const x = pideEncuesta(t);
  ok(x && x.modo === modo, `“${t}” → ${x && x.modo}`);
}
ok(pideEncuesta('¿cómo creo una encuesta?') === null && pideEncuesta('quien trabaja hoy') === null, 'cómo crear va a la guía');
const eg = entender('¿Cómo hago una encuesta?', { hoy: new Date(2026, 11, 4), trabajadores: [], ninos: [] });
ok(eg.tipo === 'guia' && eg.articulo.id === 'encuestas', 'guía de encuestas: ' + (eg.articulo && eg.articulo.id));

const lista = [
  { id: 'e1', titulo: 'Fechas de vacaciones', estado: 'abierta', creada: '2026-11-01' },
  { id: 'e2', titulo: 'Almuerzo navideño', estado: 'abierta', creada: '2026-12-01' },
  { id: 'e3', titulo: 'Capacitación', estado: 'borrador', creada: '2026-12-02' }
];
ok(elegirEncuesta(lista, []).id === 'e2', 'sin nombre: la abierta más nueva');
ok(elegirEncuesta(lista, ['vacaciones']).id === 'e1', 'por palabra del título');
ok(elegirEncuesta(lista, ['navidena']).id === 'e2' || elegirEncuesta(lista, ['almuerzo']).id === 'e2', 'almuerzo → navideño');

const S = crear(path.resolve('google/Code.gs'));
S.props.CLAVE = 'K';
const tok = S.call({ accion: 'entrar', clave: 'K' }).token;
const api = async (d) => {
  const x = S.call({ ...d, token: tok });
  if (!x.ok) throw Object.assign(new Error(x.mensaje || x.error), { codigo: x.error });
  return x;
};
const ask = async (t) => {
  const lang = idioma(t) || 'es';
  const e = entender(t, { hoy: new Date(2026, 11, 4), trabajadores: [], ninos: [], idioma: lang });
  const r = await responder(e, { hoy: new Date(2026, 11, 4), idioma: lang, personal: [], api, url: URLS, base: 'https://oficina.pages.dev/' });
  return { e, r, t: (r.partes || []).map((x) => x.p || (x.ul || []).join(' | ')).join(' // ') };
};
let a = await ask('¿cómo va la encuesta?');
ok(a.t.includes('Todavía no hay encuestas'), 'sin encuestas');
const guardada = (await api({ accion: 'guardarEncuesta', encuesta: L.paraGuardar({ ...enc, id: undefined, estado: 'abierta' }) })).encuesta;
S.call({ accion: 'encuestaResponder', id: guardada.id, persona: 'tania', respuestas: { [guardada.preguntas[0].id]: 'En la villa, con comida hecha aquí' } });
S.call({ accion: 'encuestaResponder', id: guardada.id, persona: 'wendy', respuestas: { [guardada.preguntas[0].id]: 'En la villa, con comida hecha aquí' } });
a = await ask('¿cómo va la encuesta?');
ok(a.t.includes('2') && a.t.includes('de 3') && a.t.includes('La mayoría escogió: **En la villa, con comida hecha aquí**') && a.t.includes('Faltan: Miguel'), 'resumen: ' + a.t.slice(0, 160));
a = await ask('¿quién falta por responder la encuesta del almuerzo?');
ok(a.t.includes('Miguel') && !a.t.includes('Tania'), 'faltan: ' + a.t);
a = await ask('dame el link de la encuesta');
ok(a.t.includes('#encuesta=' + guardada.id) && a.r.botones.some((b) => b.url && b.url.startsWith('https://wa.me/')), 'link con WhatsApp');
a = await ask('how is the survey going?');
ok(a.t.includes('Most chose'), 'en inglés');

const P = await import('../src/lib/personal.js');
const N = await import('../src/lib/personalNube.js');
const AU = await import('../src/lib/ausencias.js');
let per = P.normalizarPersonal([]);
const rosa = P.nuevaPersonaArea(per, 'Rosa Quishpe', 'Cocina');
const sinArea = P.nuevaPersonaArea(per, 'Pedro', '');
ok(rosa.area === 'Cocina' && sinArea.area === 'Otra área' && !rosa.fijo && !rosa.casa, 'persona de otra área');
per = [...per, rosa];
per = AU.agregarAus(per, rosa.id, { t: 'vac', de: '2026-12-10', a: '2026-12-12', n: '' });
ok(P.normalizarPersonal(N.paraGuardar(per)).find((p) => p.id === rosa.id).area === 'Cocina', 'el área se guarda y se lee');
ok(!AU.ausenciasDeMes(per, '2026-12').some((v) => v.id === rosa.id), 'sus vacaciones no salen en el horario de los niños');
ok(AU.reporte(per, 2026, 11).filas.some((f) => f.id === rosa.id && f.vac === 3), 'pero sí en Control de personal');
const sync = P.sincronizarConHorario(per, { personal: [{ id: 'rosa', n: 'Rosa Quishpe', rol: 'aux', casas: [] }] });
ok(sync.find((p) => p.id === rosa.id).area === 'Cocina' && sync.some((p) => p.id !== rosa.id && p.nombre === 'Rosa Quishpe' && !p.area), 'alguien del horario con el mismo nombre no se mezcla');
{
  const S3 = crear(path.resolve('google/Code.gs'));
  S3.props.CLAVE = 'K';
  const t3 = S3.call({ accion: 'entrar', clave: 'K' }).token;
  S3.call({ accion: 'guardarPersonal', token: t3, lista: N.paraGuardar(per) });
  ok(S3.call({ accion: 'personal', token: t3 }).datos.lista.find((p) => p.id === rosa.id).area === 'Cocina', 'Google guarda el área');
}
ok(P.normalizarPersonal([{ id: 'zz', nombre: 'Zoila', area: 'casas' }]).find((p) => p.id === 'zz').area === '' && P.areaDe({ area: '' }) === 'Casas', 'el área “Casas” es el personal del horario');
ok(P.nuevaPersonaArea([], 'Ana', 'cocina').area === 'Cocina', 'el nombre del área empieza con mayúscula');
{
  const trab = [{ id: 'tania', n: 'Tania', rol: 'aux' }, { id: 'rosaquishpe', n: 'Rosa', area: 'Cocina' }];
  const e1 = entender('¿qué días trabaja Rosa?', { hoy: new Date(2026, 11, 4), trabajadores: trab, ninos: [] });
  const r1 = await responder(e1, { hoy: new Date(2026, 11, 4), idioma: 'es', personal: [] });
  ok(e1.tipo === 'dias_persona' && r1.partes[0].p.includes('Cocina'), 'Sam Jr.: alguien de otra área no está en el horario');
  const e2 = entender('pon a Rosa en Casa 2 el 15', { hoy: new Date(2026, 11, 4), trabajadores: trab, ninos: [] });
  ok(!(e2.tipo === 'accion' && e2.accion && e2.accion.persona === 'rosaquishpe') && JSON.stringify(e2).indexOf('rosaquishpe') < 0, 'Sam Jr. no pone en el horario a alguien de otra área');
  const e3 = entender('¿cuántos días de vacaciones tomó Rosa este año?', { hoy: new Date(2026, 11, 4), trabajadores: trab, ninos: [] });
  ok(e3.tipo === 'aus_persona' && e3.trabajadores[0].id === 'rosaquishpe', 'Sam Jr. sí responde vacaciones de otra área');
}
{
  const base = P.normalizarPersonal([]);
  ok(!base.some((p) => p.id === 'fredy'), 'Fredy ya no está en la lista base');
  const viejo = P.normalizarPersonal([{ id: 'fredy', nombre: 'Fredy', alias: ['fredy'], completo: 'Fredy X', cedula: '1700000000' }, { id: 'tania', nombre: 'Tania' }]);
  ok(!viejo.some((p) => p.id === 'fredy') && viejo.some((p) => p.id === 'tania'), 'Fredy se saca de la lista guardada');
  const conHorario = P.normalizarPersonal([{ id: 'fredy', nombre: 'Fredy', hor: { n: 'Fredy', rol: 'aux', casa: '', hasta: '' } }]);
  ok(conHorario.some((p) => p.id === 'fredy'), 'si algún día se pone a un Fredy en Horario, sí se queda');
  const N2 = await import('../src/lib/personalNube.js');
  const m = N2.mezclarPersonal([{ id: 'fredy', nombre: 'Fredy', cedula: '1700000000' }], P.normalizarPersonal([]), false);
  ok(!m.some((p) => p.id === 'fredy'), 'tampoco vuelve desde Google');
}
{
  const N3 = await import('../src/lib/personalNube.js');
  const local = P.normalizarPersonal([{ id: 'tania', nombre: 'Tania', area: 'Cocina' }, { id: 'rosa', nombre: 'Rosa', area: 'Cocina' }]);
  const servidorViejo = N3.paraGuardar(local).map(({ area, ...x }) => x);
  const m1 = N3.mezclarPersonal(servidorViejo, local, false, { areaSoloLocal: true });
  ok(m1.find((p) => p.id === 'tania').area === 'Cocina' && m1.find((p) => p.id === 'rosa').area === 'Cocina', 'con Google viejo las áreas no se pierden al recargar');
  const m2 = N3.mezclarPersonal(N3.paraGuardar(local), local, false, {});
  ok(m2.find((p) => p.id === 'tania').area === 'Cocina', 'con Google nuevo el área viene de Google');
  const s = P.sincronizarConHorario(local, { personal: [{ id: 'tania', n: 'Tania', rol: 'padre', casas: ['Casa 1'], hasta: '2026-11' }] });
  ok(s.find((p) => p.id === 'tania').area === 'Cocina' && !s.find((p) => p.id === 'tania').hasta && s.filter((p) => p.nombre === 'Tania').length === 1, 'el horario no le quita el área a nadie');
  const E = await import('../src/lib/equipo.js');
  const cfg = { personal: [{ id: 'tania', n: 'Tania', rol: 'aux', casas: [], dias: [1], hasta: '2026-10' }], reglas: {} };
  const a = E.agregarACasas(cfg, 'Tania', 'padre', 'tania');
  ok(a.id === 'tania' && !a.config.personal[0].hasta && a.config.personal[0].rol === 'padre', 'volver a Casas reactiva a la misma persona');
  const b2 = E.agregarACasas(cfg, 'Pedro', 'aux');
  ok(b2.config.personal.length === 2 && b2.id === 'pedro', 'agregar a Casas');
}
{
  const mem = {};
  globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => (mem[k] = String(v)), removeItem: (k) => delete mem[k] };
  const l = P.normalizarPersonal([{ id: 'ivanka', nombre: 'Ivanka', area: 'Escolar' }]);
  P.guardarPersonal(l);
  ok(P.cargarPersonal().find((p) => p.id === 'ivanka').area === 'Escolar', 'el área se guarda también en la computadora (no se pierde al recargar)');
  delete globalThis.localStorage;
}
{
  const N4 = await import('../src/lib/personalNube.js');
  const servidor = N4.paraGuardar(P.normalizarPersonal([{ id: 'ivanka', nombre: 'Ivanka', area: 'Escolar' }, { id: 'jorge', nombre: 'Jorge', area: 'Mantenimiento' }]));
  const viejaLocal = P.normalizarPersonal([{ id: 'ivanka', nombre: 'Ivanka' }, { id: 'jorge', nombre: 'Jorge' }]);
  const m = N4.mezclarPersonal(servidor, viejaLocal, true, { areasCambiadas: {} });
  ok(m.find((p) => p.id === 'ivanka').area === 'Escolar' && m.find((p) => p.id === 'jorge').area === 'Mantenimiento', 'una computadora con datos viejos ya no borra las áreas de Google');
  const m2 = N4.mezclarPersonal(servidor, viejaLocal, true, { areasCambiadas: { jorge: '' } });
  ok(m2.find((p) => p.id === 'ivanka').area === 'Escolar' && !m2.find((p) => p.id === 'jorge').area, 'pero si aquí lo pasaste a Casas, se respeta');
  ok(N4.paraGuardar([{ id: 'x', nombre: 'X' }])[0].area === '', 'la app manda el área aunque sea Casas');
  const mem = {};
  globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => (mem[k] = String(v)), removeItem: (k) => delete mem[k] };
  N4.anotarAreas([{ id: 'a', area: '' }, { id: 'b', area: 'Oficina' }], [{ id: 'a', area: 'Escolar' }, { id: 'b', area: 'Oficina' }]);
  ok(JSON.stringify(N4.leerAreasCambiadas()) === '{"a":"Escolar"}', 'se anotan solo las áreas que cambiaron');
  N4.limpiarAreasCambiadas();
  delete globalThis.localStorage;
  const S5 = crear(path.resolve('google/Code.gs'));
  S5.props.CLAVE = 'K';
  const t5 = S5.call({ accion: 'entrar', clave: 'K' }).token;
  S5.call({ accion: 'guardarPersonal', token: t5, lista: [{ id: 'ivanka', nombre: 'Ivanka', area: 'Escolar' }, { id: 'jorge', nombre: 'Jorge', area: 'Mantenimiento' }] });
  S5.call({ accion: 'guardarPersonal', token: t5, lista: [{ id: 'ivanka', nombre: 'Ivanka' }, { id: 'jorge', nombre: 'Jorge', area: '' }] });
  const g5 = S5.call({ accion: 'personal', token: t5 }).datos.lista;
  ok(g5.find((p) => p.id === 'ivanka').area === 'Escolar' && !g5.find((p) => p.id === 'jorge').area, 'Google no borra un área si la app vieja no la manda, pero sí si la nueva dice Casas');
}
