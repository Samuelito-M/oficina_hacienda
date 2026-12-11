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
S.setNow(Date.UTC(2026, 11, 9, 13, 0));
const of = S.call({ accion: 'entrar', clave: 'K' });
ok(of.ok && of.token.split('.').length === 2 && of.rol === 'oficina', 'la clave de oficina sigue dando el mismo tipo de sesión');
const T = of.token;
ok(S.call({ accion: 'clavesReportes', token: T }).version === 19, 'versión 19');

let r = S.call({ accion: 'entrar', clave: 'CASA1', para: 'casas' });
ok(!r.ok && r.error === 'sin-clave', 'sin clave de casas todavía');
ok(S.call({ accion: 'guardarClaveReporte', token: T, rol: 'casas', clave: 'K' }).ok === false, 'no deja repetir la clave de oficina');
ok(/4 letras/.test(S.call({ accion: 'guardarClaveReporte', token: T, rol: 'casas', clave: 'ab' }).error), 'clave muy corta');
ok(S.call({ accion: 'guardarClaveReporte', token: T, rol: 'casas', clave: 'CASA1' }).claves.casas === true, 'guarda clave de casas');
ok(S.call({ accion: 'guardarClaveReporte', token: T, rol: 'reportes', clave: 'CASA1' }).ok === false, 'reportes no puede usar la misma que casas');
ok(S.call({ accion: 'guardarClaveReporte', token: T, rol: 'reportes', clave: 'PSI1' }).claves.reportes === true, 'guarda clave de reportes');
ok(S.call({ accion: 'guardarClaveReporte', token: 'x', rol: 'casas', clave: 'HACK' }).error === 'sesion', 'sin sesión no se cambian claves');

r = S.call({ accion: 'entrar', clave: 'CASA1' });
ok(!r.ok && r.error === 'clave-otra', 'la clave de casas no abre la app completa');
r = S.call({ accion: 'entrar', clave: 'PSI1', para: 'casas' });
ok(!r.ok && r.error === 'clave-otra', 'la clave de reportes no abre el formulario de casas');
const tc = S.call({ accion: 'entrar', clave: 'CASA1', para: 'casas' });
ok(tc.ok && tc.rol === 'casas' && tc.token.startsWith('casas.'), 'entra a casas');
const tr = S.call({ accion: 'entrar', clave: 'PSI1', para: 'reportes' });
ok(tr.ok && tr.rol === 'reportes', 'entra a reportes');
ok(S.call({ accion: 'entrar', clave: 'K', para: 'casas' }).rol === 'oficina', 'la de oficina también sirve en el link de casas');

for (const acc of ['listar', 'personal', 'encuestas', 'clavesReportes', 'reportesVer']) ok(S.call({ accion: acc, token: tc.token, mes: '2026-12' }).error === 'sesion', `casas no puede: ${acc}`);
for (const acc of ['listar', 'personal', 'horario', 'reporteInicio', 'reporteGuardar']) ok(S.call({ accion: acc, token: tr.token, mes: '2026-12' }).error === 'sesion', `reportes no puede: ${acc}`);
ok(S.call({ accion: 'reporteInicio', token: 'casas.99999999999999.abc' }).error === 'sesion', 'token falso de casas');
ok(S.call({ accion: 'reporteInicio', token: 'reportes.' + tc.token.split('.').slice(1).join('.') }).error === 'sesion', 'no se puede cambiar el rol del token');

const ana = S.call({ accion: 'guardar', token: T, nino: { nombre: 'Ana P.', casa: 'Casa 1' } }).nino;
const beto = S.call({ accion: 'guardar', token: T, nino: { nombre: 'Beto R.', casa: 'Casa 1' } }).nino;
const caro = S.call({ accion: 'guardar', token: T, nino: { nombre: 'Caro S.', casa: 'Casa 3' } }).nino;
S.call({ accion: 'guardar', token: T, nino: { nombre: 'Sin casa' } });
S.call({
  accion: 'guardarConfig',
  token: T,
  config: {
    v: 3,
    personal: [
      { id: 'rosa', n: 'Rosa', rol: 'padre', casas: ['Casa 1'] },
      { id: 'pedro', n: 'Pedro', rol: 'padre', casas: ['Casa 1'] },
      { id: 'ana3', n: 'Ana', rol: 'padre', casas: ['Casa 3'] },
      { id: 'viejo', n: 'Viejo', rol: 'padre', casas: ['Casa 1'], hasta: '2026-11' },
      { id: 'luz', n: 'Luz', rol: 'aux', casas: ['Casa 1'] }
    ]
  }
});
S.call({ accion: 'guardarPersonal', token: T, lista: [{ id: 'luz', nombre: 'Luz María' }] });
S.call({ accion: 'guardarHorario', token: T, mes: '2026-12', horario: { dias: { 9: { 'Casa 1': ['rosa', 'luz'], 'Casa 3': ['x:Visitante'] }, 8: { 'Casa 1': ['luz'] } } } });

let ini = S.call({ accion: 'reporteInicio', token: tc.token });
ok(ini.ok && ini.hoy === '2026-12-09', 'hoy en Ecuador');
ok(ini.dias.join() === '2026-12-09,2026-12-08', 'antes de las 9 también está abierto ayer');
ok(ini.casas.map((c) => c.casa).join() === 'Casa 1,Casa 3', 'solo casas con niños');
ok(ini.casas[0].ninos.length === 2 && !('nacimiento' in ini.casas[0].ninos[0]), 'niños sin datos de más');
ok(ini.cuidadores['2026-12-09']['Casa 1'].join() === 'Rosa,Pedro,Luz María', 'Casa 1 hoy: padres de casa siempre + auxiliar del horario, sin repetir: ' + ini.cuidadores['2026-12-09']['Casa 1'].join());
ok(ini.cuidadores['2026-12-09']['Casa 3'].join() === 'Ana,Visitante', 'Casa 3: su madre de casa + el del horario');
ok(ini.cuidadores['2026-12-08']['Casa 1'].join() === 'Rosa,Pedro,Luz María', 'ayer: los padres de casa salen aunque el horario no los tenga ese día');
ok(!ini.cuidadores['2026-12-09']['Casa 1'].includes('Viejo'), 'no sale un padre de casa que ya no trabaja');
ok(!ini.cuidadores['2026-12-09']['Casa 1'].includes('Ana'), 'cada padre de casa solo en su casa');

const g = (o) => S.call(Object.assign({ accion: 'reporteGuardar', token: tc.token, fecha: '2026-12-09', nino: ana.id, quien: 'Rosa' }, o));
ok(/0 a 10/.test(g({ reporte: { puntos: 11, positivo: 'a', negativo: 'b', porque: 'c' } }).error), 'puntos fuera de rango');
ok(/0 a 10/.test(g({ reporte: { positivo: 'a' } }).error), 'faltan puntos');
ok(/perdió puntos/.test(g({ reporte: { puntos: 7, positivo: 'a', negativo: 'b' } }).error), 'pide por qué perdió puntos');
ok(/positivo/.test(g({ reporte: { puntos: 10 } }).error), 'en azul pide positivo');
ok(/negativo/.test(g({ reporte: { puntos: 9, positivo: 'a', porque: 'x' } }).error), 'pide negativo si perdió puntos');
ok(g({ reporte: { puntos: 10, positivo: 'Ayudó' } }).ok, 'con 10 puntos el negativo es opcional');
ok(/tipo de ficha/.test(g({ reporte: { puntos: 7, positivo: 'a', negativo: 'b', porque: 'c', ficha: 'Rara' } }).error), 'ficha inválida');
ok(/tu nombre/.test(g({ quien: '', reporte: { puntos: 10, positivo: 'a' } }).error), 'pide quién');
ok(/ya no está/.test(g({ nino: 'nadie', reporte: { puntos: 10, positivo: 'a' } }).error), 'niño que no existe');
ok(/se cerró/.test(g({ fecha: '2026-12-07', reporte: { puntos: 10, positivo: 'a' } }).error), 'antier ya cerró');
ok(/se cerró/.test(g({ fecha: '2026-12-10', reporte: { puntos: 10, positivo: 'a' } }).error), 'mañana no');
r = g({ reporte: { puntos: 7, positivo: '=1+1', negativo: 'Peleó', porque: 'No obedeció', observacion: 'Cita médica', ficha: 'Grave' } });
ok(r.ok && r.reporte.puntos === 7 && r.reporte.ficha === 'Grave', 'guarda el reporte');
const hr = S.sheets['Reportes diarios'];
ok(hr.rows.length === 2, 'una sola fila por niño y día (se corrigió encima)');
const fila = hr.rows[1];
ok(fila[0] === '2026-12-09' && fila[2] === 'Ana P.' && fila[3] === 'Casa 1' && fila[5] === 'Verde' && fila[6] === 'No obedeció' && fila[13] === 'Rosa', 'columnas legibles en la hoja');
ok(g({ fecha: '2026-12-08', nino: beto.id, reporte: { ausente: true, motivo: 'Visita familiar' } }).ok, 'no estuvo, ayer antes de las 9');
ok(/por qué no estuvo/.test(g({ nino: beto.id, reporte: { ausente: true } }).error), 'pide motivo si no estuvo');
ok(S.call({ accion: 'reporteGuardar', token: tc.token, fecha: '2026-12-09', nino: caro.id, quien: 'Visitante', reporte: { puntos: 3, positivo: 'a', negativo: 'b', porque: 'c' } }).ok, 'otra casa');
ok(S.call({ accion: 'reporteGuardar', token: tc.token, fecha: '2026-12-09', nino: caro.id, quien: 'Visitante', reporte: { puntos: 8, negativo: 'b', porque: 'c' } }).ok, 'en verde el positivo es opcional');
ok(S.sheets['Reportes diarios'].rows.find((x) => x[1] === caro.id)[5] === 'Verde', '8 puntos es verde');

ok(/motivo del rojo/.test(g({ nino: beto.id, reporte: { puntos: 1, positivo: 'a', negativo: 'b', porque: 'c' } }).error), 'en rojo pide el motivo del rojo');
r = g({ nino: beto.id, reporte: { puntos: 1, positivo: 'a', negativo: 'b', porque: 'c', motivoRojo: 'Se escapó de la escuela y peleó', salida: { motivo: 'Hospital o cita médica', desde: '14:00', hasta: '16:30' } } });
ok(r.ok && r.reporte.motivoRojo === 'Se escapó de la escuela y peleó' && r.reporte.salida.desde === '14:00' && r.reporte.salida.hasta === '16:30', 'guarda motivo del rojo y salida por horas');
ok(/salió de la casa/.test(g({ nino: beto.id, reporte: { puntos: 8, positivo: 'a', negativo: 'b', porque: 'c', salida: { motivo: 'Visita familiar', desde: '25:00' } } }).error), 'la salida necesita una hora válida');
r = g({ nino: beto.id, reporte: { puntos: 8, positivo: 'a', negativo: 'b', porque: 'c', motivoRojo: 'no se guarda', salida: { motivo: 'Visita familiar', desde: '09:00' } } });
ok(r.ok && !r.reporte.motivoRojo && r.reporte.salida.motivo === 'Visita familiar' && r.reporte.salida.hasta === '', 'si no está en rojo no guarda motivo del rojo; la hora de regreso es opcional');
const encab = S.sheets['Reportes diarios'].rows[0];
ok(encab.includes('motivo_rojo') && encab.includes('salida_desde'), 'columnas nuevas en la hoja');
let sem = S.call({ accion: 'reporteSemana', token: tc.token, casa: 'Casa 1', lunes: '2026-12-07' });
ok(sem.ok && sem.reportes.length === 3 && sem.reportes.every((x) => !('positivo' in x) && !('porque' in x)), 'la casa ve su semana sin los textos');
ok(S.call({ accion: 'reporteSemana', token: tc.token, casa: 'Casa 1', lunes: '2026-12-08' }).ok === false, 'la semana empieza en lunes');
ok(S.call({ accion: 'reporteSemana', token: tc.token, casa: 'Casa 1', lunes: '2026-09-07' }).ok === false, 'solo las últimas semanas');
ok(S.call({ accion: 'reporteSemana', token: tr.token, casa: 'Casa 1', lunes: '2026-12-07' }).error === 'sesion', 'reportes no usa esta acción');
ok(S.call({ accion: 'reportesAjustes', token: tc.token }).error === 'sesion', 'las casas no ven los ajustes');
ok(S.call({ accion: 'guardarReportesAjustes', token: T, ajustes: { fijos: { 'Casa 1': ['juan', 'juan', ''] } } }).ajustes.fijos['Casa 1'].join() === 'juan', 'guarda personas fijas sin repetir');
S.call({ accion: 'guardarPersonal', token: T, lista: [{ id: 'luz', nombre: 'Luz María' }, { id: 'juan', nombre: 'Juan Fijo', area: 'Mantenimiento' }] });
ini = S.call({ accion: 'reporteInicio', token: tc.token });
ok(ini.cuidadores['2026-12-09']['Casa 1'].join() === 'Rosa,Pedro,Juan Fijo,Luz María', 'la persona fija sale siempre en su casa: ' + ini.cuidadores['2026-12-09']['Casa 1'].join());
ok(S.call({ accion: 'reportesAjustes', token: T }).ajustes.fijos['Casa 1'][0] === 'juan', 'la oficina lee los ajustes');
let dia = S.call({ accion: 'reporteDia', token: tc.token, casa: 'Casa 1', fecha: '2026-12-09' });
ok(dia.ok && dia.reportes.length === 2 && dia.reportes.some((x) => x.nino === ana.id), 'reportes de la casa y el día');
ok(S.call({ accion: 'reporteDia', token: tc.token, casa: 'Casa 1', fecha: '2026-11-01' }).ok === false, 'casas no ve días viejos');
ok(S.call({ accion: 'reporteDia', token: T, casa: 'Casa 1', fecha: '2026-11-01' }).ok === true, 'oficina sí puede abrir días viejos');

S.setNow(Date.UTC(2026, 11, 9, 15, 0));
ini = S.call({ accion: 'reporteInicio', token: tc.token });
ok(ini.dias.join() === '2026-12-09', 'después de las 9 solo hoy');
ok(/se cerró/.test(g({ fecha: '2026-12-08', nino: beto.id, reporte: { ausente: true, motivo: 'Visita' } }).error), 'ayer ya cerró a las 9');
ok(S.call({ accion: 'reporteGuardar', token: T, fecha: '2026-12-01', nino: beto.id, quien: 'Oficina', reporte: { puntos: 10, positivo: 'Bien' } }).ok, 'oficina puede completar días viejos');

let ver = S.call({ accion: 'reportesVer', token: tr.token });
ok(ver.ok && ver.rol === 'reportes' && ver.reportes.length === 5, 'psicólogos ven los reportes');
ok(ver.ninos.length === 3 && ver.casas.join() === 'Casa 1,Casa 3', 'lista de niños y casas');
ok(ver.reportes.find((x) => x.nino === beto.id && x.fecha === '2026-12-08').ausente === true, 'ausente');
ver = S.call({ accion: 'reportesVer', token: tr.token, desde: '2026-12-08', hasta: '2026-12-08' });
ok(ver.reportes.length === 1 && ver.desde === '2026-12-08', 'por fechas');
ver = S.call({ accion: 'reportesVer', token: tr.token, desde: '2020-01-01', hasta: '2030-01-01' });
ok(ver.hasta === '2026-12-09' && ver.desde >= '2025-11-01', 'rango limitado');
ok(S.call({ accion: 'reportesVer', token: T }).rol === 'oficina', 'oficina también ve reportes');

ok(/se cerró/.test(S.call({ accion: 'reporteGuardar', token: T, fecha: '2026-02-31', nino: beto.id, quien: 'Oficina', reporte: { puntos: 10, positivo: 'Bien' } }).error), 'no acepta fechas que no existen');
ok(S.call({ accion: 'entrar', clave: ' PSI1 ', para: 'reportes' }).ok, 'acepta la clave con espacios de más');
for (let i = 0; i < 8; i++) S.call({ accion: 'entrar', clave: 'mala' + i, para: 'casas' });
ok(S.call({ accion: 'entrar', clave: 'otra', para: 'casas' }).error === 'bloqueado', 'muchos intentos malos en el link de casas lo bloquean');
ok(S.call({ accion: 'entrar', clave: 'K' }).ok, 'pero la oficina sigue entrando');
ok(S.call({ accion: 'entrar', clave: 'PSI1', para: 'reportes' }).ok, 'y los psicólogos también');
{
  const zari = S.call({ accion: 'guardar', token: T, nino: { nombre: 'Zari S.' } }).nino;
  ok(S.call({ accion: 'reporteInicio', token: tc.token }).manana === null, 'sin lista de la mañana no hay turno de la mañana');
  const aj = S.call({ accion: 'guardarReportesAjustes', token: T, ajustes: { fijos: { 'Casa 1': ['juan'] }, manana: [zari.id, ana.id, 'no-existe', ana.id] } }).ajustes;
  ok(aj.manana.join() === [zari.id, ana.id].join() && aj.fijos['Casa 1'][0] === 'juan', 'guarda la lista de la mañana (sin repetidos ni niños que no existen)');
  ok(S.call({ accion: 'guardarReportesAjustes', token: T, ajustes: { fijos: { 'Casa 1': ['juan'] } } }).ajustes.manana.length === 2, 'guardar solo los fijos no borra la lista de la mañana');
  const rj = S.call({ accion: 'reportesAjustes', token: T });
  ok(rj.casaManana === 'Casa Esther' && rj.ninos.some((n) => n.id === zari.id && n.casa === ''), 'la oficina puede escoger niños sin casa');
  S.setNow(Date.UTC(2026, 11, 9, 20, 0));
  const im = S.call({ accion: 'reporteInicio', token: tc.token }).manana;
  ok(im && im.abierta && im.ninos.map((n) => n.nombre).join() === 'Zari S.,Ana P.', 'turno de la mañana con sus niños (15:00)');
  const gm = (o) => S.call(Object.assign({ accion: 'reporteGuardar', token: tc.token, fecha: '2026-12-09', turno: 'manana', quien: 'Susana' }, o));
  r = gm({ nino: zari.id, reporte: { puntos: 9, positivo: 'Comió bien', negativo: 'Lloró', porque: 'Pegó' } });
  ok(r.ok && r.reporte.turno === 'manana' && r.reporte.casa === 'Casa Esther', 'guarda el reporte de la mañana de una niña sin casa');
  ok(gm({ nino: ana.id, reporte: { puntos: 6, positivo: 'a', negativo: 'b', porque: 'c' } }).ok, 'y de una niña de otra casa');
  ok(/turno de la mañana/.test(gm({ nino: beto.id, reporte: { puntos: 10, positivo: 'a' } }).error), 'un niño que no está en la lista de la mañana no');
  const dAna = S.call({ accion: 'reporteDia', token: tc.token, casa: 'Casa 1', fecha: '2026-12-09' }).reportes.find((x) => x.nino === ana.id);
  ok(dAna && !dAna.turno && dAna.puntos === 7, 'el reporte del día de Ana sigue aparte');
  const dm = S.call({ accion: 'reporteDia', token: tc.token, casa: 'Casa Esther', fecha: '2026-12-09', turno: 'manana' }).reportes;
  ok(dm.length === 2 && dm.every((x) => x.turno === 'manana'), 'lista del día del turno de la mañana');
  ok(S.call({ accion: 'reporteSemana', token: tc.token, casa: 'Casa Esther', lunes: '2026-12-07', turno: 'manana' }).reportes.length === 2, 'semana del turno de la mañana');
  ok(!S.call({ accion: 'reporteSemana', token: tc.token, casa: 'Casa 1', lunes: '2026-12-07' }).reportes.some((x) => x.puntos === 6 && x.nino === ana.id), 'la semana de la casa no mezcla la mañana');
  S.setNow(Date.UTC(2026, 11, 9, 21, 5));
  ok(/4:00 de la tarde/.test(gm({ nino: zari.id, reporte: { puntos: 9, positivo: 'x' } }).error), 'después de las 4 de la tarde ya no se llena la mañana');
  ok(S.call({ accion: 'reporteInicio', token: tc.token }).manana.abierta === false, 'avisa que la mañana ya cerró');
  ok(S.call({ accion: 'reporteGuardar', token: T, fecha: '2026-12-09', turno: 'manana', nino: zari.id, quien: 'Oficina', reporte: { puntos: 10, positivo: 'Corrigió la oficina' } }).ok, 'la oficina sí puede corregir la mañana');
  const vm = S.call({ accion: 'reportesVer', token: tr.token });
  ok(vm.manana.ninos.length === 2 && vm.reportes.filter((x) => x.turno === 'manana').length === 2, 'los psicólogos ven la mañana aparte');
  ok(S.call({ accion: 'borrarReporte', token: T, fecha: '2026-12-09', nino: ana.id, turno: 'manana' }).borrado, 'borrar la mañana');
  ok(S.call({ accion: 'reporteDia', token: T, casa: 'Casa 1', fecha: '2026-12-09' }).reportes.some((x) => x.nino === ana.id), 'no borra el reporte del día');
  S.call({ accion: 'borrarReporte', token: T, fecha: '2026-12-09', nino: zari.id, turno: 'manana' });
  S.setNow(Date.UTC(2026, 11, 9, 15, 0));
}
const filasAntes = S.sheets['Reportes diarios'].rows.length;
ok(S.call({ accion: 'borrarReporte', token: tr.token, fecha: '2026-12-09', nino: ana.id }).error === 'sesion', 'psicólogos no pueden borrar');
ok(S.call({ accion: 'borrarReporte', token: tc.token, fecha: '2026-12-09', nino: ana.id }).error === 'sesion', 'las casas no pueden borrar');
ok(S.sheets['Reportes diarios'].rows.length === filasAntes, 'no se borró nada');
ok(S.call({ accion: 'borrarReporte', token: T, fecha: '2026-12-09', nino: ana.id }).borrado === true, 'la oficina borra un reporte');
ok(S.sheets['Reportes diarios'].rows.length === filasAntes - 1 && !S.sheets['Reportes diarios'].rows.some((x) => x[0] === '2026-12-09' && x[1] === ana.id), 'se quitó la fila de la hoja');
ok(/ya no existe/.test(S.call({ accion: 'borrarReporte', token: T, fecha: '2026-12-09', nino: ana.id }).error), 'borrar dos veces avisa');
ok(S.call({ accion: 'reportesVer', token: tr.token }).reportes.length === 4, 'ya no sale en los reportes');
S.call({ accion: 'guardarClaveReporte', token: T, rol: 'casas', clave: 'CASA2' });
ok(S.call({ accion: 'reporteInicio', token: tc.token }).error === 'sesion', 'al cambiar la clave de casas, se cierra su sesión');
ok(S.call({ accion: 'reportesVer', token: tr.token }).ok, 'reportes sigue igual');
S.call({ accion: 'guardarClaveReporte', token: T, rol: 'reportes', clave: '' });
ok(S.call({ accion: 'reportesVer', token: tr.token }).error === 'sesion', 'quitar la clave de reportes la desactiva');
ok(S.call({ accion: 'entrar', clave: 'PSI1', para: 'reportes' }).ok === false, 'la vieja ya no entra');
ok(S.call({ accion: 'listar', token: T }).ok, 'la oficina no se afecta');

console.log(fallas ? `${fallas} fallas` : 'todo bien');
