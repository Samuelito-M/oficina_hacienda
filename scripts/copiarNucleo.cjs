const fs = require('fs');
const path = require('path');
const raiz = path.join(__dirname, '..');
const nucleo = fs.readFileSync(path.join(raiz, 'src/lib/encuestaNucleo.js'), 'utf8').replace(/^export /gm, '').trimEnd();
const gsRuta = path.join(raiz, 'google/Code.gs');
const gs = fs.readFileSync(gsRuta, 'utf8');
const ini = gs.indexOf('// nucleo-encuestas:inicio');
const fin = gs.indexOf('// nucleo-encuestas:fin');
if (ini < 0 || fin < 0) throw new Error('No encontré las marcas del núcleo en Code.gs');
const cab = gs.slice(ini, gs.indexOf('\n', ini) + 1);
const nuevo = gs.slice(0, ini) + cab + nucleo + '\n' + gs.slice(fin);
if (process.argv.includes('--revisar')) {
  if (nuevo !== gs) {
    console.error('Code.gs no tiene la última versión del núcleo de encuestas. Corre: npm run nucleo');
    process.exit(1);
  }
  console.log('Núcleo de encuestas al día');
} else {
  fs.writeFileSync(gsRuta, nuevo);
  console.log('Núcleo de encuestas copiado a google/Code.gs');
}
