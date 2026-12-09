const path = require('path');
const { iniciar } = require('./arnes.cjs');

(async () => {
  const { b, p, S, ok, entrar, cerrar, SALIDA } = await iniciar({ hash: '#control' });
  await entrar();
  await p.click('#ct-sec-enc');
  await p.waitForSelector('#enc-lista');
  await p.click('[data-plantilla="blanco"]');
  await p.waitForSelector('#enc-editor');
  const A = '.enc-p.activo';
  await p.fill('#enc-e-titulo', 'Arma tu plato');
  await p.fill(`${A} .enc-p-texto`, 'Plato fuerte');
  await p.fill(`${A} .enc-opcion input`, 'Pollo');
  await p.click(`${A} >> text=+ Agregar opción`);
  await p.fill(`${A} .enc-opcion:nth-child(2) input`, 'Lomo');
  await p.click('#enc-e-mas');
  await p.fill(`${A} .enc-p-texto`, 'Postre');
  await p.fill(`${A} .enc-opcion input`, 'Oreo');
  await p.click(`${A} >> text=+ Agregar opción`);
  await p.fill(`${A} .enc-opcion:nth-child(2) input`, 'Frutos rojos');
  await p.click('#enc-tab-config');
  await p.check('#enc-e-verresp');
  await p.fill('#enc-e-tituloresp', 'Tu plato');
  await p.click('#enc-e-previa');
  await p.waitForSelector('#enc-previa #enc-titulo');
  await p.selectOption('#enc-previa #enc-persona', { index: 1 });
  await p.click('#enc-previa .enc-op:has-text("Lomo")');
  await p.click('#enc-previa .enc-op:has-text("Oreo")');
  await p.click('#enc-enviar');
  await p.waitForSelector('#enc-previa #enc-mias');
  const t = await p.textContent('#enc-mias');
  ok(t.includes('Tu plato') && t.includes('Lomo') && t.includes('Oreo'), 'vista previa muestra el plato: ' + t);
  await p.click('#enc-previa-cerrar');
  await p.click('#enc-e-abrir');
  await p.waitForSelector('#enc-compartir', { timeout: 15000 });
  const link = await p.inputValue('#enc-link');
  const g = JSON.parse(S.sheets.Encuestas.rows[1][1]);
  ok(g.ajustes.verRespuestas === true && g.ajustes.tituloRespuestas === 'Tu plato', 'Google guarda la opción');

  const cx2 = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-EC', isMobile: true, hasTouch: true });
  await cx2.route('https://script.google.com/**', async (route) => {
    let r;
    try { r = S.call(JSON.parse(route.request().postData() || '{}')); } catch (e) { r = { ok: false, error: String(e.message || e) }; }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(r) });
  });
  for (const [quien, fuerte, postre] of [['tania', 'Pollo', 'Frutos rojos'], ['miguel', 'Lomo', 'Oreo']]) {
    const q = await cx2.newPage();
    await q.goto(link);
    await q.waitForSelector('#enc-titulo');
    await q.selectOption('#enc-persona', quien);
    await q.click(`.enc-op:has-text("${fuerte}")`);
    await q.click(`.enc-op:has-text("${postre}")`);
    await q.click('#enc-enviar');
    await q.waitForSelector('#enc-mias');
    const m = await q.textContent('#enc-mias');
    ok(m.includes(fuerte) && m.includes(postre), 'el celular muestra su plato: ' + m);
    if (quien === 'tania') await q.screenshot({ path: path.join(SALIDA, 'plato-celular.png') });
    await q.close();
  }
  await p.click('#enc-actualizar').catch(() => {});
  await p.reload();
  await entrar().catch(() => {});
  await p.click('#ct-sec-enc').catch(() => {});
  await p.waitForSelector('#enc-lista');
  await p.click('#enc-lista button:has-text("Arma tu plato")');
  await p.waitForSelector('#enc-tab-todas', { timeout: 15000 });
  await p.click('#enc-tab-todas');
  await p.waitForSelector('#enc-todas');
  const filas = await p.$$eval('#enc-todas tbody tr', (r) => r.map((x) => x.textContent));
  ok(filas.length === 2 && filas[0].includes('Miguel') && filas[0].includes('Lomo') && filas[1].includes('Tania') && filas[1].includes('Pollo'), 'tabla todas juntas: ' + JSON.stringify(filas));
  await p.screenshot({ path: path.join(SALIDA, 'plato-todas.png'), fullPage: false });
  await cerrar();
})();
