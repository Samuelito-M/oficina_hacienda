const crear = require('./gasSim.cjs');
const path = require('path');
let fallas = 0;
const ok = (c, m) => {
  console.log((c ? 'ok - ' : 'FALLA - ') + m);
  if (!c) {
    fallas++;
    process.exitCode = 1;
  }
};
const S = crear(path.join(__dirname, '..', 'google', 'Code.gs'));
S.props.CLAVE = 'K';
S.setNow(Date.UTC(2026, 11, 9, 15, 0));
const T = S.call({ accion: 'entrar', clave: 'K' }).token;
S.call({ accion: 'guardarClaveReporte', token: T, rol: 'casas', clave: 'CASA1' });
S.call({ accion: 'guardarClaveReporte', token: T, rol: 'reportes', clave: 'PSI1' });
const tc = S.call({ accion: 'entrar', clave: 'CASA1', para: 'casas' }).token;
const tr = S.call({ accion: 'entrar', clave: 'PSI1', para: 'reportes' }).token;
const nuevo = (n) => S.call({ accion: 'guardar', token: T, nino: n }).nino;
const grande = nuevo({ nombre: 'Lia G.', casa: 'Casa 1', sexo: 'F', nacimiento: '2014-03-01' });
const peque = nuevo({ nombre: 'Mia P.', casa: 'Casa 1', sexo: 'F', nacimiento: '2023-05-01' });
const sinFecha = nuevo({ nombre: 'Noa S.', casa: 'Casa 1', sexo: 'F' });
const nino = nuevo({ nombre: 'Leo N.', casa: 'Casa 1', sexo: 'M', nacimiento: '2012-01-01' });
const justo = nuevo({ nombre: 'Eva J.', casa: 'Casa 1', sexo: 'F', nacimiento: '2017-12-10' });
S.call({ accion: 'guardarHorario', token: T, mes: '2026-12', horario: { dias: { 9: { 'Casa 1': ['x:Rosa'] } } } });

ok(S.call({ accion: 'clavesReportes', token: T }).version === 19, 'versión 19');
const ini = S.call({ accion: 'reporteInicio', token: tc });
const lista = ini.casas[0].ninos;
const mens = (id) => lista.find((n) => n.id === id).mens;
ok(mens(grande.id) === true, 'niña de 12 años: pregunta menstruación');
ok(mens(peque.id) === false, 'niña de 3 años: no pregunta');
ok(mens(sinFecha.id) === true, 'niña sin fecha de nacimiento: pregunta');
ok(mens(nino.id) === false, 'niño: no pregunta');
ok(mens(justo.id) === false, 'cumple 9 mañana: todavía no pregunta');
ok(!('sexo' in lista[0]) && !('nacimiento' in lista[0]), 'no se manda sexo ni fecha de nacimiento a las casas');

const g = (id, rep) => S.call({ accion: 'reporteGuardar', token: tc, fecha: '2026-12-09', nino: id, quien: 'Rosa', reporte: Object.assign({ puntos: 10, positivo: 'Ayudó' }, rep) });
ok(g(grande.id, { enfermo: 'si', sintomas: ['Fiebre', 'Dolor de garganta'], menstruacion: 'si' }).ok, 'guarda enferma con dos síntomas y menstruación');
ok(/Escoge qué tuvo/.test(g(nino.id, { enfermo: 'si', sintomas: [] }).error), 'enfermo sin síntomas no se guarda');
ok(/Escoge qué tuvo/.test(g(nino.id, { enfermo: 'si', sintomas: ['Otro'] }).error), 'Otro sin escribir cuál no se guarda');
ok(/Escoge qué tuvo/.test(g(nino.id, { enfermo: 'si', sintomas: ['Gripe rara'] }).error), 'síntoma que no está en la lista no se guarda');
ok(/Escoge qué tuvo/.test(g(nino.id, { enfermo: 'tal vez' }).error), 'respuesta rara no se guarda');
ok(g(nino.id, { enfermo: 'si', sintomas: ['Otro', 'Resfriado'], sintomaOtro: 'Tos', menstruacion: 'si' }).ok, 'Otro con cuál; menstruación de un niño se ignora');
ok(g(peque.id, { enfermo: 'no' }).ok, 'no estuvo enfermo');
ok(g(sinFecha.id, {}).ok, 'un formulario viejo sin estas preguntas todavía guarda');
ok(S.call({ accion: 'reporteGuardar', token: tc, fecha: '2026-12-09', nino: justo.id, quien: 'Rosa', reporte: { ausente: true, motivo: 'Visita', enfermo: 'si', sintomas: ['Fiebre'] } }).ok, 'ausente: no se guarda lo de salud');

const h = S.sheets['Reportes diarios'].rows;
const enc = h[0];
const fila = (id) => h.find((x) => x[enc.indexOf('nino')] === id);
const col = (id, c) => fila(id)[enc.indexOf(c)];
ok(col(grande.id, 'enfermo') === 'si' && col(grande.id, 'enfermedad') === 'Dolor de garganta, Fiebre' && col(grande.id, 'menstruacion') === 'si', 'en la hoja: enfermo, síntomas en orden y menstruación');
ok(col(nino.id, 'enfermedad') === 'Resfriado, Otro' && col(nino.id, 'enfermedad_otro') === 'Tos' && col(nino.id, 'menstruacion') === '', 'en la hoja: Otro con su texto, sin menstruación para el niño');
ok(col(justo.id, 'enfermo') === '' && col(justo.id, 'enfermedad') === '', 'ausente sin datos de salud');

const ver = S.call({ accion: 'reportesVer', token: tr }).reportes;
const rv = (id) => ver.find((x) => x.nino === id);
ok(rv(grande.id).enfermo === 'si' && rv(grande.id).sintomas.join() === 'Dolor de garganta,Fiebre' && rv(grande.id).menstruacion === 'si', 'los psicólogos ven salud y menstruación');
ok(rv(nino.id).sintomaOtro === 'Tos', 'ven el otro síntoma');
ok(rv(peque.id).enfermo === 'no' && !rv(peque.id).sintomas && !('menstruacion' in rv(peque.id)), 'no enfermo, sin menstruación');
ok(!('enfermo' in rv(sinFecha.id)), 'reporte sin la pregunta: no inventa nada');
const dia = S.call({ accion: 'reporteDia', token: tc, fecha: '2026-12-09', casa: 'Casa 1' });
ok(dia.ok && dia.reportes.find((x) => x.nino === grande.id).sintomas.length === 2, 'la casa puede volver a abrir lo que llenó');

console.log(fallas ? `${fallas} fallas` : 'todo bien');
