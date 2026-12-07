const path = require('path');
const { iniciar } = require('./arnes.cjs');

(async () => {
  const { p, S, ok, entrar, cerrar, SALIDA } = await iniciar({ hash: '#horario' });
  await entrar();
  await p.waitForSelector('#h-mes', { timeout: 20000 });
  await p.waitForTimeout(800);
  await p.goto(p.url().replace(/#.*$/, '#control'));
  await p.waitForSelector('#areas', { timeout: 20000 });
  await p.waitForSelector('#ar-sueltas');
  const sueltas = await p.$$eval('#ar-sueltas li b', (l) => l.map((x) => x.textContent));
  ok(sueltas.includes('Ingrit') && !sueltas.includes('Fredy'), 'avisa quién está en la lista pero no en el horario: ' + sueltas.join(', '));
  ok(!sueltas.includes('Tania') && !sueltas.includes('Miguel'), 'el personal del horario no sale como suelto');
  await p.click('#ar-crear');
  await p.fill('#ar-nombre', 'Mantenimiento');
  await p.click('#ar-crear-ok');
  await p.selectOption('#ar-sueltas li:has-text("Ingrit") select', 'Mantenimiento');
  await p.waitForSelector('#areas [data-area="Mantenimiento"] .ar-lista li');
  ok((await p.textContent('#areas [data-area="Mantenimiento"]')).includes('Ingrit'), 'Ingrit pasa a Mantenimiento');
  await p.screenshot({ path: path.join(SALIDA, 'areas-sueltas.png'), fullPage: true });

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
  await p.screenshot({ path: path.join(SALIDA, 'enc-borrar.png') });
  await p.click(`[data-borrar-si="${id}"]`);
  await p.waitForFunction(() => document.querySelectorAll('.enc-lista li').length === 1);
  ok(S.sheets.Encuestas.rows.length - 1 === 1 && !S.sheets.Encuestas.rows.some((r) => r[0] === id), 'la encuesta se borra desde la lista');
  await p.click('.enc-lista [data-borrar]');
  await p.click('.enc-item-borrar button:has-text("No")');
  ok((await p.$$('.enc-lista li')).length === 1, '“No” no borra');
  await cerrar();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
