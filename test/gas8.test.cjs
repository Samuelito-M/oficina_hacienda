const crear = require('./gasSim.cjs');
const path = require('path');
const { execFileSync } = require('child_process');
let fallas = 0;
const ok = (c, m) => { console.log((c ? 'ok - ' : 'FALLA - ') + m); if (!c) { fallas++; process.exitCode = 1; } };
try {
  execFileSync('node', [path.join(__dirname, '..', 'scripts', 'copiarNucleo.cjs'), '--revisar'], { stdio: 'pipe' });
  ok(true, 'Code.gs tiene el mismo núcleo que la app');
} catch {
  ok(false, 'Code.gs tiene el mismo núcleo que la app (corre npm run nucleo)');
}
const S = crear(path.join(__dirname, '..', 'google', 'Code.gs'));
S.props.CLAVE = 'K';
const token = S.call({ accion: 'entrar', clave: 'K' }).token;
ok(S.call({ accion: 'encuestas', token }).version >= 10, 'versión 10');

const forma = {
  titulo: 'Capacitación',
  anonima: false,
  estado: 'abierta',
  personas: [{ id: 'ana', n: 'Ana' }, { id: 'luis', n: 'Luis' }],
  ajustes: { cuestionario: true, verPuntaje: true, editar: false, progreso: true, color: '#2b5c8a', confirmacion: '¡Listo!' },
  preguntas: [
    { id: 'p1', tipo: 'una', texto: '¿Viniste?', opciones: ['Sí', 'No'], ir: { No: 'pfin' }, puntos: 0 },
    { id: 'pdatos', tipo: 'seccion', texto: 'Datos' },
    { id: 'p2', tipo: 'corta', texto: '¿Cuántos años?', valida: { t: 'numero', min: 18, max: 99 } },
    { id: 'p3', tipo: 'una', texto: '¿Capital de Ecuador?', opciones: ['Quito', 'Guayaquil'], otro: true, puntos: 2, correcta: 'Quito' },
    { id: 'p4', tipo: 'varias', texto: '¿Colores de la bandera?', opciones: ['Amarillo', 'Azul', 'Rojo', 'Verde'], minSel: 2, maxSel: 3, puntos: 3, correcta: ['Amarillo', 'Azul', 'Rojo'] },
    { id: 'p5', tipo: 'corta', texto: '¿2+2?', puntos: 1, correcta: ['4', 'cuatro'] },
    { id: 'ps1', tipo: 'seccion', texto: 'Opinión', ir: 'enviar' },
    { id: 'p6', tipo: 'escala', texto: '¿Qué tal?', escala: { de: 0, a: 10, izq: 'Mal', der: 'Bien' } },
    { id: 'p7', tipo: 'estrellas', texto: 'Califica', estrellas: 7 },
    { id: 'p8', tipo: 'cuadricula', texto: 'Horarios', filas: ['Lunes', 'Martes'], columnas: ['AM', 'PM'] },
    { id: 'p9', tipo: 'cuadricula_varias', texto: 'Comidas', filas: ['Lunes'], columnas: ['Sopa', 'Arroz'], obligatoria: false },
    { id: 'p10', tipo: 'fecha', texto: 'Fecha' },
    { id: 'p11', tipo: 'hora', texto: 'Hora' },
    { id: 'p12', tipo: 'lista', texto: 'Casa', opciones: ['Casa 1', 'Casa 2'] },
    { id: 'pt', tipo: 'titulo', texto: 'Gracias por tu tiempo' },
    { id: 'pfin', tipo: 'seccion', texto: 'Por qué no viniste' },
    { id: 'p13', tipo: 'parrafo', texto: 'Cuéntanos' }
  ]
};
const g = S.call({ accion: 'guardarEncuesta', token, encuesta: forma });
ok(g.ok, 'se guarda una encuesta con todos los tipos: ' + (g.error || ''));
const id = g.encuesta.id;
const e = g.encuesta;
ok(e.preguntas.find((p) => p.id === 'p1').ir.No === 'pfin' && e.preguntas.find((p) => p.id === 'ps1').ir === 'enviar', 'saltos a secciones se guardan');
ok(e.preguntas.find((p) => p.id === 'p6').escala.a === 10 && e.preguntas.find((p) => p.id === 'p7').estrellas === 7, 'escala 0-10 y 7 estrellas');
const pub = S.call({ accion: 'encuestaVer', id });
ok(pub.ok && pub.encuesta.preguntas.every((p) => !('correcta' in p)) && pub.encuesta.preguntas.find((p) => p.id === 'p3').puntos === 2, 'la vista pública no trae las respuestas correctas');
ok(pub.encuesta.ajustes.color === '#2b5c8a' && pub.encuesta.ajustes.confirmacion === '¡Listo!', 'la vista pública trae los ajustes');

const resp = (persona, respuestas) => S.call({ accion: 'encuestaResponder', id, persona, respuestas });
let r = resp('luis', { p1: 'No', p13: 'Estaba enfermo' });
ok(r.ok, 'si responde “No” salta a la última sección y no le piden lo demás ' + JSON.stringify(r));
r = resp('ana', { p1: 'Sí', p2: '17', p3: 'Quito', p4: ['Amarillo', 'Azul', 'Rojo'], p5: 'Cuatro', p6: 7, p7: 6, p8: { Lunes: 'AM', Martes: 'PM' }, p10: '2026-12-24', p11: '13:30', p12: 'Casa 2' });
ok(!r.ok && r.error === 'invalida' && r.pregunta === 'p2', 'número fuera de rango se rechaza');
r = resp('ana', { p1: 'Sí', p2: '30', p3: 'Quito', p4: ['Amarillo'], p5: '4', p6: 7, p7: 6, p8: { Lunes: 'AM', Martes: 'PM' }, p10: '2026-12-24', p11: '13:30', p12: 'Casa 2' });
ok(!r.ok && r.error === 'invalida' && r.pregunta === 'p4', 'casillas: mínimo 2');
r = resp('ana', { p1: 'Sí', p2: '30', p3: 'Quito', p4: ['Amarillo', 'Azul', 'Rojo'], p5: '4', p6: 7, p7: 6, p8: { Lunes: 'AM' }, p10: '2026-12-24', p11: '13:30', p12: 'Casa 2' });
ok(!r.ok && r.error === 'falta' && r.pregunta === 'p8', 'cuadrícula obligatoria pide todas las filas');
r = resp('ana', { p1: 'Sí', p2: '30', p3: 'Quito', p4: ['Amarillo', 'Azul', 'Rojo'], p5: ' Cuatro ', p6: 7, p7: 6, p8: { Lunes: 'AM', Martes: 'PM' }, p9: { Lunes: ['Sopa', 'Arroz'] }, p10: '2026-12-24', p11: '13:30', p12: 'Casa 2', p13: 'no debería guardarse' });
ok(r.ok && r.puntos === 6 && r.total === 6, 'cuestionario: puntaje 6 de 6 ' + JSON.stringify(r));
r = resp('ana', { p1: 'No', p13: 'x' });
ok(!r.ok && r.error === 'ya', 'si no se permite cambiar, no responde dos veces');
const res = S.call({ accion: 'resultados', token, id });
const ana = res.respuestas.find((x) => x.persona === 'ana');
ok(res.respuestas.length === 2 && !('p13' in ana.respuestas) && ana.respuestas.p9.Lunes.length === 2, 'solo se guarda lo de las secciones que vio');
ok(res.encuesta.preguntas.find((p) => p.id === 'p3').correcta === 'Quito', 'con clave sí se ven las respuestas correctas');
r = S.call({ accion: 'encuestaResponder', id, persona: 'x', respuestas: {} });
ok(r.error === 'persona', 'persona fuera de la lista');

const id2 = S.call({ accion: 'guardarEncuesta', token, encuesta: { titulo: 'Otro', anonima: true, estado: 'abierta', preguntas: [{ id: 'p1', tipo: 'una', texto: 'x', opciones: ['a', 'b'], otro: true }, { id: 'p2', tipo: 'varias', texto: 'y', opciones: ['a'], otro: true, obligatoria: false }] } }).encuesta.id;
ok(S.call({ accion: 'encuestaResponder', id: id2, respuestas: { p1: { otro: '  mi idea ' }, p2: ['a', { otro: 'z' }] } }).ok, '“Otro” con texto propio');
ok(S.call({ accion: 'encuestaResponder', id: id2, respuestas: { p1: { otro: '' } } }).error === 'falta', '“Otro” vacío cuenta como sin responder');
const ro = S.call({ accion: 'resultados', token, id: id2 }).respuestas[0].respuestas;
ok(ro.p1.otro === 'mi idea' && ro.p2[1].otro === 'z', 'se guarda el texto de “Otro”');
ok(S.call({ accion: 'borrarRespuesta', id: id2, fecha: 'x', persona: '' }).error === 'sesion', 'borrar respuesta pide clave');
const lr = S.call({ accion: 'resultados', token, id: id2 }).respuestas;
ok(S.call({ accion: 'borrarRespuesta', token, id: id2, fecha: lr[0].fecha, persona: '' }).ok && S.call({ accion: 'resultados', token, id: id2 }).respuestas.length === 0, 'borrar una respuesta');
ok(S.call({ accion: 'borrarRespuestas', token, id }).borradas === 2 && S.call({ accion: 'resultados', token, id }).respuestas.length === 0 && S.call({ accion: 'resultados', token, id }).ok, 'borrar todas las respuestas deja la encuesta');

S.sheets.Encuestas.rows.push(['eviejaencuesta12', JSON.stringify({ titulo: 'Vieja', anonima: true, estado: 'abierta', preguntas: [{ id: 'p1', tipo: 'escala', texto: 'x', opciones: [] }, { id: 'p2', tipo: 'texto', texto: 'y', opciones: [], obligatoria: false }] }), '']);
const vieja = S.call({ accion: 'encuestaVer', id: 'eviejaencuesta12' });
ok(vieja.ok && vieja.encuesta.preguntas[0].escala.caras && vieja.encuesta.preguntas[1].tipo === 'parrafo', 'encuestas viejas se siguen viendo');
ok(S.call({ accion: 'encuestaResponder', id: 'eviejaencuesta12', respuestas: { p1: 4, p2: 'hola\nmundo' } }).ok, 'y se pueden responder');
console.log(fallas ? `${fallas} FALLAS` : 'Todo bien');
