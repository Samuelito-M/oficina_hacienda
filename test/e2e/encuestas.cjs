const path = require('path');
const fs = require('fs');
const { iniciar } = require('./arnes.cjs');

(async () => {
  const { b, p, S, ok, entrar, cerrar, SALIDA } = await iniciar({ hash: '#control' });
  await entrar();
  await p.waitForSelector('#ct-sec-enc');
  await p.click('#ct-sec-enc');
  await p.waitForSelector('#enc-lista');
  await p.waitForFunction(() => !document.body.textContent.includes('Cargando…'));
  ok((await p.textContent('#enc-lista')).includes('Todavía no hay encuestas'), 'lista vacía al inicio');

  ok((await p.textContent('#areas [data-area="Casas"] .ar-area-cab')).match(/\d+ personas/), 'el personal actual está en el área Casas');
  for (const [area, nombre, id] of [['cocina', 'Rosa Quishpe', 'rosaquishpe'], ['Mantenimiento', 'Luis', 'luis']]) {
    await p.click('#ar-crear');
    await p.fill('#ar-nombre', area);
    await p.click('#ar-crear-ok');
    const A = area.charAt(0).toUpperCase() + area.slice(1);
    await p.waitForSelector(`#areas [data-area="${A}"]`);
    await p.fill(`#areas [data-area="${A}"] .ar-agregar input`, nombre);
    await p.click(`#areas [data-area="${A}"] .ar-agregar button`);
    await p.waitForSelector(`#areas [data-area="${A}"] .ar-chip[data-id="${id}"]`);
  }
  await p.click('#ar-crear');
  await p.fill('#ar-nombre', 'casas');
  await p.click('#ar-crear-ok');
  ok((await p.textContent('.ar-msg')).includes('Ya existe'), 'no deja crear otra área Casas');
  ok((await p.$$('#areas .ar-area')).length === 3, 'hay 3 áreas: Casas, Cocina y Mantenimiento');
  await p.click('#areas .ar-chip[data-id="luis"]');
  await p.selectOption('#ar-mover', 'Cocina');
  await p.waitForSelector('#areas [data-area="Cocina"] .ar-chip[data-id="luis"]');
  ok((await p.textContent('#areas [data-area="Mantenimiento"] .ar-area-cab')).includes('0 personas'), 'pasar a alguien de área');
  await p.click('#areas .ar-chip[data-id="luis"]');
  await p.selectOption('#ar-mover', 'Mantenimiento');
  await p.waitForSelector('#areas [data-area="Mantenimiento"] .ar-chip[data-id="luis"]');
  await p.waitForFunction(() => document.querySelector('#ct-sec-enc'));
  const nube = async () => {
    for (let i = 0; i < 30; i++) {
      const h = S.sheets.Horarios && S.sheets.Horarios.rows.find((x) => x[0] === 'personal');
      const l = h ? JSON.parse(h[1]).lista : [];
      if (l.some((x) => x.area === 'Cocina')) return l;
      await p.waitForTimeout(200);
    }
    return [];
  };
  const enNube = await nube();
  ok(enNube.some((x) => x.nombre === 'Rosa Quishpe' && x.area === 'Cocina'), 'se guardan en Google con su área');
  ok((await p.$$('[data-plantilla]')).length === 2, 'solo quedan los modelos Almuerzo navideño y En blanco');
  await p.click('[data-plantilla="navidad"]');
  await p.waitForSelector('#enc-editor');
  await p.click('#enc-tab-config');
  await p.waitForSelector('#enc-config');
  const otras = await p.$$eval('[data-area="Cocina"] .enc-chip[aria-pressed="true"], [data-area="Mantenimiento"] .enc-chip[aria-pressed="true"]', (l) => l.map((x) => x.textContent));
  ok(otras.length === 2 && otras.includes('Rosa Quishpe') && otras.includes('Luis'), 'en el editor salen por área: ' + otras.join(', '));
  ok(!(await p.$$eval('.enc-grupo-caja[data-area="Casas"] .enc-chip', (l) => l.map((x) => x.textContent))).includes('Luis'), 'no se mezclan con Casas');
  ok((await p.inputValue('#enc-e-titulo')) === 'Almuerzo navideño', 'plantilla navideña con título');
  const nPersonas = await p.$$eval('.enc-grupo-caja[data-area="Casas"] .enc-chip[aria-pressed="true"]', (l) => l.length);
  ok(nPersonas >= 5, `personas marcadas por defecto (${nPersonas})`);
  const nTotal = nPersonas + 2;
  await p.fill('#enc-e-titulo', '');
  await p.click('#enc-e-abrir');
  await p.waitForSelector('#enc-e-errores');
  ok((await p.textContent('#enc-e-errores')).includes('título'), 'pide título');
  await p.fill('#enc-e-titulo', 'Almuerzo navideño');
  await p.click('#enc-tab-preguntas');
  await p.screenshot({ path: path.join(SALIDA, 'enc-editor.png'), fullPage: true });
  await p.click('#enc-e-abrir');
  await p.waitForSelector('#enc-compartir', { timeout: 15000 });
  ok(S.sheets.Encuestas && S.sheets.Encuestas.rows.length - 1 === 1, 'encuesta guardada en Google');
  const link = await p.inputValue('#enc-link');
  ok(/#encuesta=e[a-z0-9]+&s=PRUEBA$/.test(link), 'link de la encuesta: ' + link.slice(-40));
  ok(!!(await p.$('#enc-compartir .enc-qr svg')), 'muestra QR');
  ok((await p.getAttribute('#enc-wa', 'href')).startsWith('https://wa.me/?text='), 'botón de WhatsApp');
  await p.screenshot({ path: path.join(SALIDA, 'enc-compartir.png'), fullPage: true });

  const cx2 = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-EC', isMobile: true, hasTouch: true });
  await cx2.route('https://script.google.com/**', async (route) => {
    let r;
    try {
      r = S.call(JSON.parse(route.request().postData() || '{}'));
    } catch (e) {
      r = { ok: false, error: String(e.message || e) };
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(r) });
  });
  const errs2 = [];
  let nRespExtra = 0;
  const responder = async (persona, opcion, comentario) => {
    const q = await cx2.newPage();
    q.on('pageerror', (e) => errs2.push(e.message));
    await q.goto(link);
    await q.waitForSelector('#enc-titulo', { timeout: 15000 });
    if (persona) {
      await q.click('#enc-enviar');
      await q.waitForSelector('#enc-quien.falta');
      await q.selectOption('#enc-persona', persona);
    }
    await q.click(`.enc-op:has-text("${opcion}")`);
    if (comentario) await q.fill('textarea', comentario);
    return q;
  };
  let q = await responder('tania', 'En la villa, con comida hecha aquí');
  ok((await q.textContent('#enc-titulo')) === 'Almuerzo navideño', 'el trabajador ve la encuesta sin clave');
  ok(!(await q.$('#ninos-clave')) && !(await q.$('nav')), 'la página pública no muestra la app');
  await q.screenshot({ path: path.join(SALIDA, 'enc-publica.png'), fullPage: true });
  await q.click('#enc-enviar');
  await q.waitForSelector('#enc-gracias');
  ok((await q.textContent('#enc-gracias')).includes('Tania'), 'gracias con su nombre');
  await q.screenshot({ path: path.join(SALIDA, 'enc-gracias.png') });
  await q.close();

  q = await responder('rosaquishpe', 'En un restaurante');
  await q.click('#enc-enviar');
  await q.waitForSelector('#enc-gracias');
  await q.close();
  ok(true, 'Rosa (cocina) responde');
  nRespExtra = 1;

  q = await responder('miguel', 'En un restaurante', 'Que haya postre');
  await q.click('#enc-enviar');
  await q.waitForSelector('#enc-gracias');
  await q.close();

  q = await cx2.newPage();
  await q.goto(link);
  await q.waitForSelector('#enc-titulo');
  ok(!(await q.$('.enc-ya')) && (await q.inputValue('#enc-persona')) === '', 'no deja un nombre escogido de antes (celular compartido)');
  ok((await q.$$eval('#enc-persona option', (l) => l.map((o) => o.textContent))).every((t) => !/Cocina|Mantenimiento|área/i.test(t)), 'la lista de nombres no muestra áreas');
  await q.selectOption('#enc-persona', 'tania');
  await q.waitForSelector('.enc-ya');
  ok((await q.textContent('.enc-ya')).includes('Tania'), 'avisa que Tania ya respondió desde este celular');
  await q.click('.enc-op:has-text("Me da igual")');
  await q.click('#enc-enviar');
  await q.waitForSelector('#enc-gracias');
  await q.close();
  ok(S.sheets.Respuestas.rows.length - 1 === 3, 'Tania cambió su respuesta, no se duplicó (' + (S.sheets.Respuestas.rows.length - 1) + ')');

  await p.click('text=Actualizar');
  await p.waitForFunction(() => document.querySelector('#enc-r-num b').textContent === '3');
  const faltan = await p.$$eval('#enc-faltan .enc-chip', (l) => l.map((x) => x.textContent));
  ok(faltan.length === nTotal - 3 && !faltan.includes('Tania') && !faltan.includes('Miguel'), `faltan ${faltan.length}`);
  const barras = await p.$$eval('.enc-rp[data-p] .enc-barras li', (l) => l.map((x) => x.textContent));
  ok(barras.some((t) => t.includes('En un restaurante') && t.includes('2 · 67%')) && barras.some((t) => t.includes('Me da igual') && t.includes('1 · 33%')), 'barras con porcentajes');
  ok((await p.textContent('#enc-res')).includes('Miguel: Que haya postre'), 'comentario con nombre');
  await p.screenshot({ path: path.join(SALIDA, 'enc-resultados.png'), fullPage: true });

  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#enc-excel')]);
  const archivo = path.join(SALIDA, 'enc.xlsx');
  await dl.saveAs(archivo);
  ok(fs.statSync(archivo).size > 1000 && /\.xlsx$/.test(dl.suggestedFilename()), 'descarga Excel ' + dl.suggestedFilename());

  await p.click('#enc-cerrar');
  await p.waitForSelector('#enc-abrir');
  ok((await p.textContent('#enc-r-estado')) === 'Cerrada', 'encuesta cerrada');
  q = await cx2.newPage();
  await q.goto(link);
  await q.waitForSelector('.enc-fin');
  ok((await q.textContent('.enc-fin')).includes('cerrada'), 'el link avisa que está cerrada');
  await q.close();

  await p.click('#enc-volver');
  await p.waitForFunction(() => /3 de \d+/.test((document.querySelector('.enc-item') || {}).textContent || ''), null, { timeout: 8000 }).catch(() => {});
  ok((await p.textContent('.enc-item')).includes('3 de'), 'lista muestra 2 de N');

  await p.click('[data-plantilla="blanco"]');
  await p.waitForSelector('#enc-editor');
  await p.fill('#enc-e-titulo', '¿Cómo te sientes en el trabajo?');
  await p.fill('[data-item] .enc-p-texto', '¿Cómo te sientes con tu horario?');
  await p.selectOption('[data-item] .enc-p-tipo', 'escala');
  await p.click('#enc-e-mas');
  await p.fill('.enc-p.activo .enc-p-texto', '¿Te escuchan cuando tienes una idea?');
  await p.selectOption('.enc-p.activo .enc-p-tipo', 'sino');
  await p.click('#enc-tab-config');
  await p.click('#enc-e-anonima');
  await p.click('#enc-e-abrir');
  await p.waitForSelector('#enc-compartir');
  const link2 = await p.inputValue('#enc-link');
  for (const cara of ['4', '2']) {
    q = await cx2.newPage();
    await q.goto(link2);
    await q.waitForSelector('#enc-titulo');
    ok(!(await q.$('#enc-quien')), 'anónima no pide nombre');
    const pregs = await q.$$('fieldset[data-tipo="escala"]');
    for (const f of pregs) await (await f.$(`[aria-label="${cara}"]`)).click();
    await q.click('fieldset[data-tipo="sino"] .enc-op:has-text("Sí")');
    await q.click('#enc-enviar');
    await q.waitForSelector('#enc-gracias');
    await q.close();
  }
  const anon = S.sheets.Respuestas.rows.slice(1).filter((r) => r[0] !== S.sheets.Encuestas.rows[1][0]);
  ok(anon.length === 2 && anon.every((r) => r[2] === ''), 'anónimas sin nombre guardado');
  await p.click('text=Actualizar');
  await p.waitForFunction(() => document.querySelector('#enc-r-num b').textContent === '2');
  ok((await p.textContent('#enc-res')).includes('promedio 3 de 5'), 'promedio de la escala');
  ok(!(await p.$('#enc-faltan')), 'anónima no muestra quién falta');

  await p.click('#enc-borrar');
  await p.click('#enc-borrar-si');
  await p.waitForSelector('#enc-lista');
  ok(S.sheets.Encuestas.rows.length - 1 === 1 && S.sheets.Respuestas.rows.length - 1 === 3, 'borrar quita la encuesta y sus respuestas');

  await p.setViewportSize({ width: 390, height: 844 });
  await p.click('.enc-item');
  await p.waitForSelector('#enc-r-num');
  await p.waitForFunction(() => document.querySelector('#enc-r-num b').textContent === '3');
  await p.screenshot({ path: path.join(SALIDA, 'enc-resultados-cel.png'), fullPage: true });
  const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
  ok(ancho <= 392, 'resultados caben en el celular (' + ancho + ')');

  ok(!errs2.length, 'página pública sin errores ' + errs2.join(' | '));
  await cx2.close();
  await cerrar();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
