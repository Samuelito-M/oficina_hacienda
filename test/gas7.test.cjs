const crear = require('./gasSim.cjs');
const path = require('path');
let fallas = 0;
const ok = (c, m) => { console.log((c ? 'ok - ' : 'FALLA - ') + m); if (!c) { fallas++; process.exitCode = 1; } };
const S = crear(path.join(__dirname, '..', 'google', 'Code.gs'));
S.props.CLAVE = 'K';
const token = S.call({ accion: 'entrar', clave: 'K' }).token;
const base = {
  titulo: 'Almuerzo navideño',
  intro: 'Queremos saber qué prefieren.',
  anonima: false,
  personas: [{ id: 'mayra', n: 'Mayra' }, { id: 'wendy', n: 'Wendy' }, { id: 'tania', n: 'Tania' }],
  estado: 'abierta',
  preguntas: [
    { tipo: 'una', texto: '¿Dónde prefieres el almuerzo?', opciones: ['En un restaurante', 'En la villa, con comida hecha aquí', 'Me da igual', 'En un restaurante'] },
    { tipo: 'escala', texto: '¿Qué tan importante es para ti?' },
    { tipo: 'varias', texto: '¿Qué te gustaría comer?', opciones: ['Pavo', 'Chancho', 'Pollo'], obligatoria: false },
    { tipo: 'texto', texto: '¿Alguna idea?', obligatoria: false }
  ]
};
ok(S.call({ accion: 'guardarEncuesta', encuesta: base }).error === 'sesion', 'guardar pide clave');
ok(S.call({ accion: 'encuestas' }).error === 'sesion', 'listar pide clave');
ok(S.call({ accion: 'resultados', id: 'eabc12345678' }).error === 'sesion', 'resultados pide clave');
const g = S.call({ accion: 'guardarEncuesta', token, encuesta: base });
ok(g.ok && /^e[a-z0-9]{16}$/.test(g.encuesta.id), 'se crea con un id largo: ' + (g.encuesta && g.encuesta.id));
const id = g.encuesta.id;
ok(g.encuesta.preguntas[0].opciones.length === 3, 'opciones repetidas se quitan');
ok(g.encuesta.preguntas[3].tipo === 'parrafo' && g.encuesta.preguntas[1].escala.caras, 'tipos viejos se convierten');
const pub = S.call({ accion: 'encuestaVer', id });
ok(pub.ok && pub.encuesta.titulo === 'Almuerzo navideño' && pub.encuesta.personas.length === 3, 'se ve sin clave');
ok(!('respuestas' in pub.encuesta) && !('estado' in pub.encuesta), 'la vista pública no trae resultados');
const [p1, p2, p3, p4] = g.encuesta.preguntas.map((p) => p.id);
let r = S.call({ accion: 'encuestaResponder', id, persona: 'mayra', respuestas: { [p1]: 'En un restaurante', [p2]: 4 } });
ok(r.ok, 'Mayra responde');
r = S.call({ accion: 'encuestaResponder', id, persona: 'mayra', respuestas: { [p1]: 'Me da igual', [p2]: 3, [p4]: '  Que sea temprano  ' } });
ok(r.ok && r.cambiada, 'Mayra cambia su respuesta (no se duplica)');
r = S.call({ accion: 'encuestaResponder', id, persona: 'nadie', respuestas: { [p1]: 'Me da igual', [p2]: 3 } });
ok(!r.ok && r.error === 'persona', 'nombre que no está en la lista se rechaza');
r = S.call({ accion: 'encuestaResponder', id, persona: 'wendy', respuestas: { [p1]: 'Otra cosa', [p2]: 3 } });
ok(!r.ok && r.error === 'invalida', 'opción inventada se rechaza');
r = S.call({ accion: 'encuestaResponder', id, persona: 'wendy', respuestas: { [p1]: 'En la villa, con comida hecha aquí', [p2]: 9 } });
ok(!r.ok && r.error === 'invalida', 'escala fuera de 1 a 5 se rechaza');
r = S.call({ accion: 'encuestaResponder', id, persona: 'wendy', respuestas: { [p1]: 'En la villa, con comida hecha aquí', [p2]: 5, [p3]: ['Pavo', 'Hack'] } });
ok(!r.ok && r.error === 'invalida', 'opción inventada en varias se rechaza');
r = S.call({ accion: 'encuestaResponder', id, persona: 'wendy', respuestas: { [p1]: 'En la villa, con comida hecha aquí', [p2]: 5, [p3]: ['Pavo', 'Pavo', 'Pollo'], [p4]: 'x'.repeat(2500), zzz: 'nada' } });
ok(r.ok, 'Wendy responde');
const res = S.call({ accion: 'resultados', token, id });
ok(res.ok && res.respuestas.length === 2, 'resultados: 2 respuestas');
const w = res.respuestas.find((x) => x.persona === 'wendy');
ok(JSON.stringify(w.respuestas[p3]) === '["Pavo","Pollo"]' && w.respuestas[p4].length === 2000 && !('zzz' in w.respuestas), 'las respuestas se limpian');
ok(res.respuestas.find((x) => x.persona === 'mayra').respuestas[p4] === 'Que sea temprano', 'texto recortado');
const lista = S.call({ accion: 'encuestas', token });
ok(lista.ok && lista.encuestas[0].respuestas === 2 && lista.encuestas[0].abierta, 'lista con cuántas respondieron');
S.call({ accion: 'guardarEncuesta', token, encuesta: { ...g.encuesta, estado: 'cerrada' } });
ok(S.call({ accion: 'encuestaVer', id }).error === 'cerrada', 'cerrada no se puede ver');
ok(S.call({ accion: 'encuestaResponder', id, persona: 'tania', respuestas: { [p1]: 'Me da igual', [p2]: 2 } }).error === 'cerrada', 'cerrada no recibe respuestas');
S.call({ accion: 'guardarEncuesta', token, encuesta: { ...g.encuesta, estado: 'abierta', cierra: '2020-01-01' } });
ok(S.call({ accion: 'encuestaVer', id }).error === 'cerrada', 'pasada la fecha límite se cierra sola');
const an = S.call({ accion: 'guardarEncuesta', token, encuesta: { ...base, anonima: true, estado: 'abierta', titulo: 'Clima laboral' } }).encuesta;
ok(an.personas.length === 0, 'anónima no guarda la lista de personas');
const q = an.preguntas.map((p) => p.id);
for (let i = 0; i < 3; i++) S.call({ accion: 'encuestaResponder', id: an.id, persona: 'mayra', respuestas: { [q[0]]: 'Me da igual', [q[1]]: 2 } });
const ra = S.call({ accion: 'resultados', token, id: an.id });
ok(ra.respuestas.length === 3 && ra.respuestas.every((x) => x.persona === ''), 'anónima: varias respuestas y sin nombre aunque lo manden');
ok(S.call({ accion: 'encuestaVer', id: 'eNOEXISTE1234' }).error === 'no-existe' && S.call({ accion: 'encuestaVer', id: '../x' }).error === 'no-existe', 'id inválido');
ok(S.call({ accion: 'guardarEncuesta', token, encuesta: { titulo: '', preguntas: [] } }).ok === false, 'encuesta vacía se rechaza');
ok(S.call({ accion: 'borrarEncuesta', token, id }).ok && S.call({ accion: 'resultados', token, id }).error === 'no-existe' && !S.sheets.Respuestas.rows.some((f) => f[0] === id), 'borrar quita la encuesta y sus respuestas');
ok(S.sheets.Respuestas.rows.filter((f) => f[0] === an.id).length === 3, 'las respuestas de otra encuesta se quedan');
console.log(fallas ? `${fallas} FALLAS` : 'Todo bien');

