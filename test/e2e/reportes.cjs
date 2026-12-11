const path = require('path');
const fs = require('fs');
const { iniciar, RAIZ } = require('./arnes.cjs');

const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

(async () => {
  const { b, p, S, ok, entrar, cerrar, SALIDA } = await iniciar({ hash: '#reportes' });
  const real = new Date();
  const ahora = Date.UTC(real.getUTCFullYear(), real.getUTCMonth(), real.getUTCDate(), 13, 0);
  S.setNow(ahora);
  const hoy = ymd(new Date(ahora - 5 * 3600000));
  const dia = (n) => ymd(new Date(ahora - 5 * 3600000 + n * 86400000));
  const T = S.call({ accion: 'entrar', clave: 'K' }).token;
  const kids = {};
  for (const [n, c] of [
    ['Mateo R.', 'Casa 1'],
    ['Valentina C.', 'Casa 1'],
    ['Joel P.', 'Casa 1'],
    ['Daniela V.', 'Casa 2'],
    ['Kevin A.', 'Casa 2'],
    ['Ari S.', 'Casa Esther'],
    ['Zari S.', '']
  ])
    kids[n] = S.call({ accion: 'guardar', token: T, nino: { nombre: n, casa: c, sexo: n === 'Valentina C.' ? 'F' : n === 'Ari S.' ? 'F' : '', nacimiento: n === 'Ari S.' ? '2024-02-01' : '' } }).nino.id;
  S.call({
    accion: 'guardarConfig',
    token: T,
    config: {
      v: 3,
      personal: [
        { id: 'rosa', n: 'Rosa', rol: 'padre', casas: ['Casa 1'] },
        { id: 'carla', n: 'Carla', rol: 'aux', casas: ['Casa 1'] }
      ]
    }
  });
  const mes = hoy.slice(0, 7);
  S.call({ accion: 'guardarHorario', token: T, mes, horario: { dias: { [+hoy.slice(8)]: { 'Casa 1': ['rosa', 'carla'] } } } });
  for (let i = 30; i >= 1; i--) {
    const d = dia(-i);
    const g = (id, pts, extra = {}) =>
      S.call({ accion: 'reporteGuardar', token: T, fecha: d, nino: id, quien: 'Rosa', reporte: Object.assign({ puntos: pts, positivo: `Bien el ${d}`, negativo: pts < 10 ? `Mal el ${d}` : '', porque: pts < 10 ? 'No obedeció' : '' }, extra) });
    g(kids['Mateo R.'], i <= 4 ? 2 : 8, i === 2 ? { ficha: 'Grave', observacion: 'Cita médica' } : {});
    g(kids['Valentina C.'], 9);
    if (i !== 1) g(kids['Daniela V.'], 6);
    if (i === 3) S.call({ accion: 'reporteGuardar', token: T, fecha: d, nino: kids['Kevin A.'], quien: 'Rosa', reporte: { ausente: true, motivo: 'Visita familiar' } });
  }

  await entrar();
  await p.waitForSelector('#rp-guardar-casas', { timeout: 20000 });
  ok(await p.$eval('.rp-claves', (e) => e.open), 'Links y claves abierto porque faltan las claves');
  ok((await p.$$eval('.rp-estado.falta', (l) => l.length)) === 2, 'avisa que faltan las dos claves');
  await p.fill('#rp-clave-reportes', 'PSI1');
  await p.click('#rp-guardar-reportes');
  await p.waitForSelector('.rp-llave[data-rol="reportes"] .rp-estado.ok');
  await p.fill('#rp-clave-casas', 'PSI1');
  await p.click('#rp-guardar-casas');
  await p.waitForSelector('.rp-llave[data-rol="casas"] .err-txt');
  const txtErr = await p.textContent('.rp-llave[data-rol="casas"] .err-txt');
  ok(/otra cosa/.test(txtErr), 'no deja repetir una clave: ' + txtErr);
  await p.fill('#rp-clave-casas', 'CASA1');
  await p.click('#rp-guardar-casas');
  await p.waitForSelector('.rp-llave[data-rol="casas"] .rp-estado.ok');
  ok(S.props.CLAVE_CASAS === 'CASA1' && S.props.CLAVE_REPORTES === 'PSI1', 'claves guardadas en Google');
  const linkCasas = await p.$eval('.rp-llave[data-rol="casas"] .rp-link', (e) => e.value);
  await p.waitForSelector('#rp-fijos .rp-fijo[data-casa="Casa 2"] select');
  const opcion = await p.$eval('#rp-fijos .rp-fijo[data-casa="Casa 2"] select option:nth-child(2)', (o) => ({ v: o.value, t: o.textContent }));
  await p.selectOption('#rp-fijos .rp-fijo[data-casa="Casa 2"] select', opcion.v);
  await p.waitForSelector('#rp-fijos .rp-fijo[data-casa="Casa 2"] .rp-chip');
  const aj = S.call({ accion: 'reportesAjustes', token: T });
  ok(aj.ajustes.fijos['Casa 2'] && aj.ajustes.fijos['Casa 2'][0] === opcion.v, 'persona fija guardada para Casa 2: ' + opcion.t);
  await p.waitForSelector('#rp-manana-agregar');
  await p.selectOption('#rp-manana-agregar', kids['Zari S.']);
  await p.waitForSelector(`#rp-manana .rp-chip[data-id="${kids['Zari S.']}"]`);
  await p.selectOption('#rp-manana-agregar', kids['Mateo R.']);
  await p.waitForSelector(`#rp-manana .rp-chip[data-id="${kids['Mateo R.']}"]`);
  ok(/sin casa/.test(await p.textContent('#rp-manana')) && S.call({ accion: 'reportesAjustes', token: T }).ajustes.manana.length === 2, 'lista del turno de la mañana con una niña sin casa y un niño de Casa 1');
  await p.screenshot({ path: path.join(SALIDA, 'rp-manana-lista.png') });
  const linkRep = await p.$eval('.rp-llave[data-rol="reportes"] .rp-link', (e) => e.value);
  ok(/\?app=casas&s=PRUEBA$/.test(linkCasas) && /\?app=reportes&s=PRUEBA$/.test(linkRep), 'links con la dirección de Google');

  await p.waitForSelector('.rp-card[data-casa="Casa 1"]');
  ok((await p.textContent('.rp-card[data-casa="Casa 1"] .rp-card-cab b')).trim() === '0 de 3', 'hoy nadie ha llenado Casa 1');
  await p.click('#rp-hoy-ayer');
  ok((await p.textContent('.rp-card[data-casa="Casa 1"] .rp-card-cab b')).trim() === '2 de 3', 'ayer Casa 1: 2 de 3');
  await p.click('.rp-card[data-casa="Casa 1"] .rp-chip >> nth=0');
  await p.waitForSelector('.rp-modal');
  ok(/Perdió puntos/.test(await p.textContent('.rp-modal')), 'la ventana muestra el reporte del día');
  await p.screenshot({ path: path.join(SALIDA, 'rp-modal.png') });
  await p.keyboard.press('Escape');
  ok(!(await p.$('.rp-modal')), 'Esc cierra la ventana');
  await p.click('.rp-card[data-casa="Casa 1"] .rp-chip >> nth=1');
  await p.waitForSelector('.rp-modal [data-borrar-rep]');
  const antesB = S.sheets['Reportes diarios'].rows.length;
  await p.click('.rp-modal [data-borrar-rep]');
  await p.waitForSelector('.rp-modal .rp-borrar-seguro');
  ok(S.sheets['Reportes diarios'].rows.length === antesB, 'pide confirmar antes de borrar');
  await p.click('.rp-modal .rp-borrar-si');
  await p.waitForSelector('.rp-modal .rp-rep:not(:has([data-borrar-rep]))');
  ok(S.sheets['Reportes diarios'].rows.length === antesB - 1, 'la oficina borró el reporte de la hoja');
  ok(await p.waitForFunction(() => /Nadie llenó|Todavía no tiene/.test(document.querySelector('.rp-modal')?.textContent || ''), null, { timeout: 5000 }).then(() => true, () => false), 'la ventana ya no muestra el reporte');
  await p.keyboard.press('Escape');
  ok((await p.textContent('.rp-card[data-casa="Casa 1"] .rp-card-cab b')).trim() === '1 de 3', 'el conteo bajó a 1 de 3');

  await p.click('#rp-tab-nino');
  await p.selectOption('#rp-nino', kids['Mateo R.']);
  await p.waitForSelector('#rp-sems');
  ok((await p.$$eval('#rp-sems .rp-semrow', (l) => l.length)) === 8, '8 semanas');
  await p.click('#rp-p-mes');
  await p.click('[data-filtro="negativo"]');
  const negs = await p.$$eval('#rp-lista .rp-lt li', (l) => l.length);
  ok(negs > 0, `filtro de negativos: ${negs}`);
  await p.click('[data-filtro="ficha"]');
  ok(/Ficha grave/.test(await p.textContent('#rp-lista')), 'filtro de fichas');
  await p.click('[data-filtro="observacion"]');
  ok(/Cita médica/.test(await p.textContent('#rp-lista')) && !/Ficha/.test(await p.textContent('#rp-lista')), 'observaciones separadas de fichas');
  await p.click('#rp-p-rango');
  await p.fill('#rp-desde', dia(-60));
  await p.waitForTimeout(600);
  ok(/Del /.test(await p.textContent('.rp-textos h3')), 'por fechas');
  await p.click('#rp-p-semana');
  await p.click('#rp-sem-ant');
  await p.screenshot({ path: path.join(SALIDA, 'rp-nino.png'), fullPage: true });
  await p.click('#rp-informe');
  await p.waitForSelector('#rp-informe-hoja');
  ok(/Informe semanal de Mateo/.test(await p.textContent('#rp-informe-hoja h2')), 'informe semanal');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#rp-inf-excel')]);
  const archivo = path.join(SALIDA, dl.suggestedFilename());
  await dl.saveAs(archivo);
  ok(/Informe semanal de Mateo.*\.xlsx$/.test(dl.suggestedFilename()) && fs.statSync(archivo).size > 2000, 'Excel del informe: ' + dl.suggestedFilename());
  await p.click('#rp-inf-volver');

  await p.click('#rp-tab-casa');
  await p.click('#rp-c-ant');
  await p.waitForSelector('.rp-wk');
  await p.click('.rp-wk tbody tr:first-child td:nth-child(2) button');
  await p.waitForSelector('.rp-modal');
  await p.click('#rp-modal-historia');
  ok((await p.$eval('#rp-tab-nino', (e) => e.getAttribute('aria-pressed'))) === 'true', '"Ver toda la historia" abre Por niño');
  await p.click('#rp-tab-casa');
  await p.click('#rp-c-mes');
  await p.waitForSelector('.rp-res');
  ok((await p.$$eval('.rp-res tbody tr', (l) => l.length)) === 3, 'resumen del mes de la casa');

  await p.click('#rp-tab-avisos');
  const av = await p.textContent('#rp-avisos');
  ok(/días seguidos/.test(av) && /Ficha grave/.test(av), 'avisos de racha y ficha');
  await p.screenshot({ path: path.join(SALIDA, 'rp-avisos.png'), fullPage: true });

  const cx2 = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-EC', timezoneId: 'America/Guayaquil' });
  await cx2.route('https://script.google.com/**', async (route) => {
    let r;
    try {
      r = S.call(JSON.parse(route.request().postData() || '{}'));
    } catch (e) {
      r = { ok: false, error: String(e.message || e) };
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(r) });
  });
  const c = await cx2.newPage();
  const errs2 = [];
  c.on('pageerror', (e) => errs2.push(e.message));
  const archivoApp = 'file://' + path.join(RAIZ, 'dist', 'index.html');
  await c.goto(archivoApp + '#reporte-casa&s=PRUEBA');
  await c.waitForSelector('#ninos-clave');
  const man = await c.evaluate(async () => {
    const l = document.querySelector('link[rel="manifest"]');
    const r = await fetch(l.href);
    return { href: l.href, m: await r.json(), titulo: document.querySelector('meta[name="apple-mobile-web-app-title"]').content };
  });
  ok(man.href.startsWith('blob:') && /\?app=casas&s=PRUEBA$/.test(man.m.start_url) && man.m.short_name === 'Reporte diario' && man.titulo === 'Reporte diario', 'el ícono del celular abre solo el reporte de las casas: ' + man.m.start_url);
  ok(!(await c.$('#ninos-url')) && !(await c.$('#tab-inicio')), 'formulario de casas sin menú y ya con la dirección');
  await c.fill('#ninos-clave', 'PSI1');
  await c.click('form.lock button.dl');
  await c.waitForSelector('form.lock .err-txt');
  ok(/solo para ver los reportes/.test(await c.textContent('form.lock .err-txt')), 'la clave de psicólogos no abre el formulario');
  await c.fill('#ninos-clave', 'CASA1');
  await c.click('form.lock button.dl');
  await c.waitForSelector('#rc-casas');
  ok((await c.$$eval('#rc-casas .enc-op', (l) => l.map((x) => x.textContent))).join() === 'Casa 1,Casa 2,Casa Esther', 'casas con niños');
  ok(!!(await c.$('#rc-dia-1')), 'antes de las 9 se puede escoger ayer');
  await c.click('#rc-ver');
  ok(/Escoge tu casa/.test(await c.textContent('.enc-falta')), 'pide la casa');
  await c.click('#rc-casas .enc-op >> text=Casa 1');
  const opciones = await c.$$eval('#rc-quien option', (l) => l.map((x) => x.textContent));
  ok(opciones.includes('Rosa') && opciones.includes('Carla'), 'cuidadores del horario: ' + opciones.join(', '));
  await c.selectOption('#rc-quien', 'Carla');
  await c.click('#rc-ver');
  await c.waitForSelector('#rc-hechos');
  ok(/0 de 3/.test(await c.textContent('#rc-hechos')), '0 de 3 con reporte');
  await c.click(`.rc-kid[data-id="${kids['Joel P.']}"]`);
  await c.waitForSelector('#rc-puntos');
  await c.click('#rc-puntos .rc-num >> text=7');
  ok(/Verde/.test(await c.textContent('#rc-color')), '7 puntos es verde');
  await c.click('#rc-guardar');
  ok(/por qué perdió/.test(await c.textContent('#rc-error')), 'pide por qué perdió puntos');
  await c.fill('#rc-porque', 'Contestó mal');
  await c.fill('#rc-positivo', 'Ayudó en la cocina');
  await c.fill('#rc-negativo', 'Peleó con su hermano');
  await c.click('#rc-ficha-si');
  await c.click('#rc-guardar');
  ok(/tipo de ficha/.test(await c.textContent('#rc-error')), 'pide tipo de ficha');
  await c.click('#rc-fichas .enc-op:has-text("Leve"):not(:has-text("Muy"))');
  await c.click('#rc-guardar');
  ok(/si estuvo enfermo/.test(await c.textContent('#rc-error')), 'pide si estuvo enfermo');
  ok(!(await c.$('#rc-mens')), 'a un niño no le pregunta la menstruación');
  await c.click('#rc-enfermo-si');
  await c.click('#rc-guardar');
  ok(/Escoge qué tuvo/.test(await c.textContent('#rc-error')), 'si estuvo enfermo pide qué tuvo');
  await c.click('#rc-sintomas .enc-op:has-text("Fiebre")');
  await c.click('#rc-sintomas .enc-op:has-text("Otro")');
  await c.click('#rc-guardar');
  ok(/otra cosa tuvo/.test(await c.textContent('#rc-error')), 'Otro pide cuál');
  await c.fill('#rc-sintoma-otro', 'Tos');
  await c.screenshot({ path: path.join(SALIDA, 'rc-form.png'), fullPage: true });
  await c.click('#rc-guardar');
  await c.waitForSelector('#rc-hechos');
  ok(/1 de 3/.test(await c.textContent('#rc-hechos')), 'guardado: 1 de 3');
  const filaS = S.sheets['Reportes diarios'].rows.find((x) => x[0] === hoy && x[1] === kids['Joel P.']);
  ok(filaS && filaS[4] === '7' && filaS[5] === 'Verde' && filaS[10] === 'Leve' && filaS[13] === 'Carla', 'quedó en la hoja de Google');
  await c.click(`.rc-kid[data-id="${kids['Mateo R.']}"]`);
  await c.click('#rc-aus');
  await c.click('#rc-guardar');
  await c.waitForSelector('#rc-hechos');
  ok(/2 de 3/.test(await c.textContent('#rc-hechos')), 'no estuvo cuenta como hecho');
  await c.click(`.rc-kid[data-id="${kids['Valentina C.']}"]`);
  await c.click('#rc-puntos .rc-num >> text=/^1$/');
  await c.fill('#rc-porque', 'Pegó a un compañero');
  await c.fill('#rc-positivo', 'Pidió perdón');
  await c.fill('#rc-negativo', 'Pegó');
  await c.click('#rc-guardar');
  ok(/motivo del rojo/.test(await c.textContent('#rc-error')), 'en rojo pide el motivo del rojo');
  await c.fill('#rc-motivo-rojo', 'Se peleó fuerte en la escuela y rompió una ventana');
  await c.click('#rc-salio-si');
  await c.click('#rc-guardar');
  ok(/por qué salió/.test(await c.textContent('#rc-error')), 'si salió pide por qué');
  await c.click('#rc-salida-motivos .enc-op:has-text("Visita familiar")');
  await c.fill('#rc-salida-desde', '14:00');
  await c.fill('#rc-salida-hasta', '17:30');
  await c.click('#rc-enfermo-no');
  await c.click('#rc-guardar');
  ok(/menstruación/.test(await c.textContent('#rc-error')), 'a una niña sin fecha de nacimiento le pide la menstruación');
  await c.click('#rc-mens-si');
  await c.screenshot({ path: path.join(SALIDA, 'rc-rojo.png'), fullPage: true });
  await c.click('#rc-guardar');
  await c.waitForSelector('#rc-hechos');
  const filaV = S.call({ accion: 'reportesVer', token: T }).reportes.find((x) => x.fecha === hoy && x.nino === kids['Valentina C.']);
  ok(filaV && filaV.motivoRojo === 'Se peleó fuerte en la escuela y rompió una ventana' && filaV.salida.motivo === 'Visita familiar' && filaV.salida.hasta === '17:30', 'guardó motivo del rojo y salida por horas');
  ok(filaV.enfermo === 'no' && filaV.menstruacion === 'si', 'guardó no enferma y menstruación');
  await c.click(`.rc-kid[data-id="${kids['Valentina C.']}"]`);
  ok((await c.inputValue('#rc-salida-desde')) === '14:00' && (await c.inputValue('#rc-motivo-rojo')).includes('ventana'), 'al corregir trae la salida y el motivo del rojo');
  await c.click('#rc-volver');
  await c.click(`.rc-kid[data-id="${kids['Joel P.']}"]`);
  ok((await c.inputValue('#rc-positivo')) === 'Ayudó en la cocina', 'se puede corregir y trae lo guardado');
  ok((await c.getAttribute('#rc-enfermo-si', 'aria-pressed')) === 'true' && (await c.inputValue('#rc-sintoma-otro')) === 'Tos', 'al corregir trae lo de enfermo');
  await c.click('#rc-volver');
  await c.click('#rc-semana-2');
  await c.waitForSelector('#rc-tabla');
  ok((await c.$$eval('#rc-tabla tbody tr', (l) => l.length)) === 3, 'la casa ve su semana');
  ok(/Pegó|ventana/.test(await c.textContent('#rc-tabla')) === false, 'la semana no muestra los textos');
  await c.screenshot({ path: path.join(SALIDA, 'rc-semana.png'), fullPage: true });
  const [dlc] = await Promise.all([c.waitForEvent('download'), c.click('#rc-pdf')]);
  const pdfCasa = path.join(SALIDA, 'semana-casa.pdf');
  await dlc.saveAs(pdfCasa);
  const cab = fs.readFileSync(pdfCasa).slice(0, 5).toString();
  ok(cab === '%PDF-' && /Casa 1 semana del .*\.pdf$/.test(dlc.suggestedFilename()), 'la casa descarga el PDF de su semana: ' + dlc.suggestedFilename());
  await c.click('#rc-sem-ant');
  await c.waitForSelector('#rc-tabla');
  ok((await c.$$eval('#rc-tabla td[style]', (l) => l.length)) >= 10, 'semana anterior con puntos');
  await c.click('#rc-semana-volver');
  await c.click('#rc-cambiar');
  await c.click('#rc-casas .enc-op >> text=Casa 2');
  const op2 = await c.$$eval('#rc-quien option', (l) => l.map((x) => x.textContent));
  ok(op2.includes(opcion.t.replace(/ \(.*\)$/, '')), 'la persona fija sale en Casa 2: ' + op2.join(', '));
  await c.click('#rc-casas .enc-op >> text=Casa 1');
  await c.screenshot({ path: path.join(SALIDA, 'rc-lista.png'), fullPage: true });
  await c.goto(archivoApp + '#reporte-casa&s=PRUEBA');
  await c.waitForSelector('#rc-casas');
  await c.click('#rc-casas .enc-op >> text=Casa Esther');
  await c.waitForSelector('#rc-turnos');
  ok(!!(await c.$('#rc-turno-manana')) && !(await c.$('#rc-turnos-otra')), 'Casa Esther pregunta el turno');
  await c.click('#rc-turno-manana');
  ok(!(await c.$('#rc-dia-1')), 'en la mañana no se escoge ayer');
  await c.selectOption('#rc-quien', { index: 1 }).catch(async () => {
    await c.selectOption('#rc-quien', '__otra__');
    await c.fill('#rc-otro', 'Susana');
  });
  if ((await c.inputValue('#rc-quien')) === '__otra__') await c.fill('#rc-otro', 'Susana');
  await c.click('#rc-ver');
  await c.waitForSelector('#rc-hechos');
  ok(/Casa Esther · mañana/.test(await c.textContent('.enc-tarjeta h1')) && /0 de 2/.test(await c.textContent('#rc-hechos')), 'turno de la mañana con sus 2 niños');
  await c.click(`.rc-kid[data-id="${kids['Zari S.']}"]`);
  await c.click('#rc-puntos .rc-num >> text=/^9$/');
  await c.fill('#rc-porque', 'Lloró');
  await c.fill('#rc-positivo', 'Comió todo');
  await c.fill('#rc-negativo', 'No durmió siesta');
  await c.click('#rc-enfermo-no');
  await c.click('#rc-guardar');
  await c.waitForSelector('#rc-hechos');
  ok(/1 de 2/.test(await c.textContent('#rc-hechos')), 'guardó el reporte de la mañana');
  const fm = S.sheets['Reportes diarios'].rows;
  const encM = fm[0];
  const filaM = fm.find((x) => x[encM.indexOf('nino')] === kids['Zari S.']);
  ok(filaM && filaM[encM.indexOf('turno')] === 'manana' && filaM[encM.indexOf('casa')] === 'Casa Esther', 'en la hoja queda como turno de la mañana');
  await c.click('#rc-semana-2');
  await c.waitForSelector('#rc-tabla');
  ok((await c.$$eval('#rc-tabla tbody tr', (l) => l.length)) === 2, 'semana del turno de la mañana');
  await c.click('#rc-semana-volver');
  await c.goto(archivoApp + '?app=casas&s=PRUEBA');
  await c.waitForSelector('#rc-casas, #rc-ninos', { timeout: 10000 });
  ok(!(await c.$('#tab-inicio')), 'abrir desde el ícono (?app=casas) muestra solo el formulario');
  await c.goto(archivoApp);
  await c.waitForSelector('#rc-casas, #rc-ninos', { timeout: 10000 });
  ok(!(await c.$('#tab-inicio')), 'desde la pantalla de inicio del celular abre el formulario, no la app');
  ok((await c.evaluate(() => localStorage.getItem('oficina-hacienda.ninos.sesion'))) === null, 'no guarda sesión de oficina en el celular de la casa');
  ok(!errs2.length, 'sin errores en el celular: ' + errs2.join(' | '));
  await cx2.close();

  const cxi = await b.newContext({ viewport: { width: 390, height: 844 }, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1', isMobile: true, hasTouch: true });
  const ip = await cxi.newPage();
  await ip.goto(archivoApp + '?app=casas&s=PRUEBA');
  await ip.waitForSelector('#ninos-clave');
  ok((await ip.$$('link[rel="manifest"]')).length === 0 && (await ip.$eval('meta[name="apple-mobile-web-app-title"]', (m) => m.content)) === 'Reporte diario', 'en iPhone el link de las casas no usa el manifiesto de la app completa (el ícono guarda este link)');
  await ip.goto(archivoApp + '#inicio');
  await ip.waitForSelector('#tab-inicio');
  ok((await ip.$eval('link[rel="manifest"]', (l) => l.getAttribute('href'))) === 'manifest.webmanifest', 'la app completa sigue con su manifiesto');
  await cxi.close();

  const cx3 = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'es-EC', timezoneId: 'America/Guayaquil' });
  await cx3.route('https://script.google.com/**', async (route) => {
    const r = S.call(JSON.parse(route.request().postData() || '{}'));
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(r) });
  });
  const q = await cx3.newPage();
  await q.goto(archivoApp + '#reportes-ninos&s=PRUEBA');
  const manR = await q.evaluate(async () => (await (await fetch(document.querySelector('link[rel="manifest"]').href)).json()).start_url);
  ok(/\?app=reportes&s=PRUEBA$/.test(manR), 'el ícono de reportes abre solo los reportes');
  await q.waitForSelector('#ninos-clave');
  await q.fill('#ninos-clave', 'CASA1');
  await q.click('form.lock button.dl');
  await q.waitForSelector('form.lock .err-txt');
  ok(/solo para el reporte diario/.test(await q.textContent('form.lock .err-txt')), 'la clave de casas no abre los reportes');
  await q.fill('#ninos-clave', 'PSI1');
  await q.click('form.lock button.dl');
  await q.waitForSelector('.rp-card[data-casa="Casa 1"]');
  ok(!(await q.$('#tab-inicio')) && !(await q.$('.rp-claves')), 'psicólogos: sin menú y sin links ni claves');
  await q.click('.rp-card[data-casa="Casa 1"] .rp-chip >> nth=0');
  await q.waitForSelector('.rp-modal');
  ok(!(await q.$('[data-borrar-rep]')), 'psicólogos no ven el botón de borrar');
  await q.keyboard.press('Escape');
  ok(/3 de 3/.test(await q.textContent('.rp-card[data-casa="Casa 1"] .rp-card-cab b')), 'ven lo que acaba de llenar la casa');
  ok(/1 de 2/.test(await q.textContent('.rp-card[data-casa="Casa Esther · mañana"] .rp-card-cab b')), 'Hoy: Casa Esther · mañana aparte');
  await q.click('#rp-tab-nino');
  await q.selectOption('#rp-nino', kids['Mateo R.']);
  await q.waitForSelector('#rp-t-manana');
  await q.click('#rp-t-manana');
  ok(/Casa Esther · mañana/.test(await q.textContent('.rp-dos h3')), 'Por niño: se puede ver la mañana de Mateo aparte');
  await q.selectOption('#rp-nino', kids['Zari S.']);
  ok(!(await q.$('#rp-t-dia')) && /Comió todo/.test(await q.textContent('#rp-lista')), 'Zari solo tiene reportes de la mañana');
  await q.click('#rp-tab-casa');
  await q.click('.chip[data-casa="Casa Esther · mañana"]');
  await q.waitForSelector('.rp-wk');
  ok((await q.$$eval('.rp-wk tbody tr', (l) => l.length)) === 2, 'Por casa: tabla de Casa Esther · mañana');
  await q.click('#rp-tab-hoy');
  await q.click('#rp-tab-avisos');
  ok(/En rojo: Se peleó fuerte/.test(await q.textContent('#rp-avisos')), 'aviso del rojo con su motivo');
  await q.click('#rp-tab-hoy');
  await q.click(`.rp-card[data-casa="Casa 1"] .rp-chip:has-text("Valentina")`);
  await q.waitForSelector('.rp-modal');
  const tm = await q.textContent('.rp-modal');
  ok(/Motivo del rojo: Se peleó fuerte/.test(tm) && /Salió de la casa: Visita familiar, desde las 14:00 hasta las 17:30/.test(tm), 'el reporte muestra motivo del rojo y salida');
  ok(/¿Estuvo enfermo\? No/.test(tm) && /Menstruación: Sí/.test(tm), 'el reporte muestra enfermo y menstruación');
  await q.keyboard.press('Escape');
  await q.click(`.rp-card[data-casa="Casa 1"] .rp-chip:has-text("Joel")`);
  await q.waitForSelector('.rp-modal');
  ok(/¿Estuvo enfermo\? Sí: Fiebre, Otro: Tos/.test(await q.textContent('.rp-modal')), 'muestra qué tuvo');
  await q.keyboard.press('Escape');
  await q.click('#rp-tab-nino');
  await q.selectOption('#rp-nino', kids['Joel P.']);
  await q.click('[data-filtro="salud"]');
  ok(/Enfermo: Fiebre, Otro: Tos/.test(await q.textContent('#rp-lista')), 'filtro Enfermos en Por niño');
  await q.selectOption('#rp-nino', kids['Valentina C.']);
  await q.click('[data-filtro="menstruacion"]');
  ok(/Tuvo la menstruación/.test(await q.textContent('#rp-lista')), 'filtro Menstruación en Por niño');
  await q.click('#rp-tab-hoy');
  await q.screenshot({ path: path.join(SALIDA, 'rp-psico.png'), fullPage: true });
  S.call({ accion: 'guardarClaveReporte', token: T, rol: 'reportes', clave: 'PSI2' });
  await q.click('#rp-actualizar');
  await q.waitForSelector('#ninos-clave');
  ok(/vuelve a escribir/i.test(await q.textContent('form.lock')), 'al cambiar la clave les vuelve a pedir');
  await cx3.close();

  await cerrar();
})();
