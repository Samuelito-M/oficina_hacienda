const { iniciar } = require('./arnes.cjs');

(async () => {
  const { p, ok, entrar, cerrar } = await iniciar({ hash: '#reportes' });
  let modo = 'normal';
  await p.route('https://script.google.com/**', async (route, req) => {
    const d = JSON.parse(req.postData() || '{}');
    if (modo === 'html' && d.accion === 'reportesVer') return route.fulfill({ status: 200, contentType: 'text/html', body: '<html><body>Service invoked too many times for one day</body></html>' });
    if (modo === 'login' && d.accion === 'reportesVer') return route.fulfill({ status: 200, contentType: 'text/html', body: '<html><a href="https://accounts.google.com/ServiceLogin">Sign in</a></html>' });
    return route.fallback();
  });
  await entrar();
  await p.waitForSelector('#rp-actualizar');
  modo = 'html';
  await p.click('#rp-actualizar');
  await p.waitForSelector('.rp .alert.bad');
  ok(/tuvo un problema o está muy ocupado/.test(await p.textContent('.rp .alert.bad')), 'si Google responde con una página de error, avisa sin trabarse');
  ok(!!(await p.$('#tab-inicio')), 'el menú sigue ahí');
  modo = 'login';
  await p.click('#rp-actualizar');
  await p.waitForFunction(() => /iniciar sesión/.test(document.querySelector('.rp .alert.bad')?.textContent || ''));
  ok(true, 'si Google pide iniciar sesión, lo explica');
  modo = 'normal';
  await p.click('#rp-actualizar');
  await p.waitForFunction(() => !document.querySelector('.rp .alert.bad'));
  ok(true, 'al volver Google, se quita el aviso');
  await p.click('#tab-inicio');
  await p.waitForSelector('#tab-inicio[aria-current="page"]');
  ok(true, 'se puede cambiar de pestaña');
  await cerrar();
})();
