const path = require('path');
const { iniciar } = require('./arnes.cjs');

(async () => {
  const { p, S, ok, entrar, cerrar, SALIDA } = await iniciar({ hash: '#horario' });
  const dato = (k) => {
    const f = S.sheets.Horarios && S.sheets.Horarios.rows.find((x) => x[0] === k);
    return f ? JSON.parse(f[1]) : null;
  };
  const enConfig = (id) => ((dato('config') || { personal: [] }).personal || []).find((x) => x.id === id);
  const chips = (area) => p.$$eval(`#areas [data-area="${area}"] > .ar-nombres .ar-chip`, (l) => l.map((x) => x.dataset.id));
  const elegir = async (id) => {
    await p.click(`#areas .ar-chip[data-id="${id}"]`);
    await p.waitForSelector('#ar-panel');
  };
  await entrar();
  await p.waitForSelector('#h-mes', { timeout: 20000 });
  await p.waitForTimeout(800);
  await p.goto(p.url().replace(/#.*$/, '#control'));
  await p.waitForSelector('#areas', { timeout: 20000 });
  await p.waitForSelector('#ar-sueltas');
  const sueltas = await p.$$eval('#ar-sueltas .ar-chip', (l) => l.map((x) => x.dataset.id));
  ok(sueltas.includes('ingrit') && !sueltas.includes('fredy'), 'avisa quién está en la lista pero no en el horario: ' + sueltas.join(', '));
  ok((await chips('Casas')).includes('tania'), 'Casas se ve con nombres para tocar');

  await p.click('#ar-crear');
  await p.fill('#ar-nombre', 'Mantenimiento');
  await p.click('#ar-crear-ok');
  await elegir('ingrit');
  await p.selectOption('#ar-mover', 'Mantenimiento');
  await p.waitForFunction(() => document.querySelector('#areas [data-area="Mantenimiento"] .ar-chip[data-id="ingrit"]'));
  ok(true, 'Ingrit pasa a Mantenimiento');

  await p.fill('#areas [data-area="Casas"] .ar-agregar input', 'Pedro Nuevo');
  await p.selectOption('#areas [data-area="Casas"] .ar-rol', 'aux');
  await p.click('#areas [data-area="Casas"] .ar-agregar button');
  await p.waitForFunction(() => document.querySelector('#areas [data-area="Casas"] .ar-chip[data-id="pedronuevo"]'), null, { timeout: 15000 });
  ok(enConfig('pedronuevo') && enConfig('pedronuevo').rol === 'aux', 'agregar en Casas lo pone en el horario');

  await elegir('tania');
  ok((await p.textContent('#ar-panel')).includes('Ya no trabaja'), 'al tocar un nombre salen las opciones');
  await p.screenshot({ path: path.join(SALIDA, 'areas-panel.png'), fullPage: true });
  await p.selectOption('#ar-mover', 'Mantenimiento');
  await p.waitForFunction(() => document.querySelector('#areas [data-area="Mantenimiento"] .ar-chip[data-id="tania"]'), null, { timeout: 15000 });
  ok(!(await chips('Casas')).includes('tania') && !!enConfig('tania').hasta, 'Tania pasa de Casas a Mantenimiento y sale del horario');

  await p.fill('#areas [data-area="Mantenimiento"] .ar-agregar input', 'Luis');
  await p.click('#areas [data-area="Mantenimiento"] .ar-agregar button');
  await p.waitForSelector('#areas [data-area="Mantenimiento"] .ar-chip[data-id="luis"]');
  await elegir('luis');
  await p.selectOption('#ar-mover', 'casas:padre');
  await p.waitForFunction(() => document.querySelector('#areas [data-area="Casas"] .ar-chip[data-id="luis"]'), null, { timeout: 15000 });
  ok(enConfig('luis') && enConfig('luis').rol === 'padre', 'Luis pasa de Mantenimiento a Casas como padre de casa');

  await elegir('pedronuevo');
  await p.click('#ar-baja');
  await p.click('#ar-baja-si');
  await p.waitForFunction(() => !document.querySelector('#areas .ar-chip[data-id="pedronuevo"]'), null, { timeout: 15000 });
  ok(!!enConfig('pedronuevo').hasta, 'Ya no trabaja en Casas lo saca del horario');

  await p.waitForTimeout(1500);
  const nube = (dato('personal') || { lista: [] }).lista;
  ok(nube.find((x) => x.id === 'tania').area === 'Mantenimiento' && nube.find((x) => x.id === 'ingrit').area === 'Mantenimiento', 'las áreas se guardan en Google');
  const local = await p.evaluate(() => JSON.parse(localStorage.getItem('oficina-hacienda.personal.v1') || '[]').filter((x) => x.area).map((x) => x.id));
  ok(local.includes('tania') && local.includes('ingrit'), 'las áreas también quedan guardadas en la computadora');
  await p.reload();
  await p.waitForSelector('#areas [data-area="Mantenimiento"] .ar-chip[data-id="tania"]', { timeout: 3000 });
  ok(true, 'al recargar salen en su área de inmediato');
  await p.evaluate(() => {
    const l = JSON.parse(localStorage.getItem('oficina-hacienda.personal.v1') || '[]').map(({ area, ...x }) => x);
    localStorage.setItem('oficina-hacienda.personal.v1', JSON.stringify(l));
    localStorage.setItem('oficina-hacienda.personal.pendiente', '1');
    localStorage.removeItem('oficina-hacienda.areas.cambiadas');
  });
  await p.reload();
  await p.waitForSelector('#areas [data-area="Mantenimiento"] .ar-chip[data-id="tania"]', { timeout: 15000 });
  await p.waitForTimeout(2000);
  const tras = (dato('personal') || { lista: [] }).lista;
  ok(tras.find((x) => x.id === 'tania').area === 'Mantenimiento' && tras.find((x) => x.id === 'ingrit').area === 'Mantenimiento', 'una computadora con datos viejos y cambios sin subir ya no borra las áreas');
  await p.evaluate(() => localStorage.clear());
  await p.reload();
  await entrar().catch(() => {});
  await p.waitForSelector('#areas');
  await p.waitForSelector('#areas [data-area="Mantenimiento"] .ar-chip[data-id="tania"]', { timeout: 15000 });
  ok(!(await chips('Casas')).includes('tania') && (await chips('Casas')).includes('luis'), 'después de recargar todo sigue en su área');

  await p.click('#ct-sec-enc');
  await p.waitForSelector('#enc-lista');
  for (const pl of ['navidad', 'blanco']) {
    await p.click(`[data-plantilla="${pl}"]`);
    if (pl === 'blanco') {
      await p.fill('#enc-e-titulo', 'Prueba');
      await p.fill('.enc-p.activo .enc-p-texto', '¿Todo bien?');
    }
    await p.click('#enc-e-abrir');
    await p.waitForSelector('#enc-compartir');
    await p.click('#enc-volver');
    await p.waitForSelector('#enc-lista');
  }
  await p.waitForFunction(() => document.querySelectorAll('.enc-lista li').length === 2);
  const id = await p.getAttribute('.enc-lista li:has-text("Almuerzo") [data-borrar]', 'data-borrar');
  await p.click(`[data-borrar="${id}"]`);
  ok((await p.textContent('.enc-item-borrar')).includes('No se puede deshacer'), 'pide confirmar antes de borrar');
  await p.click(`[data-borrar-si="${id}"]`);
  await p.waitForFunction(() => document.querySelectorAll('.enc-lista li').length === 1);
  ok(S.sheets.Encuestas.rows.length - 1 === 1 && !S.sheets.Encuestas.rows.some((r) => r[0] === id), 'la encuesta se borra desde la lista');
  await cerrar();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
