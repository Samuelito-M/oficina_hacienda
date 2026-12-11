import { Component, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import EncuestaPublica from './components/EncuestaPublica.jsx';
import ReporteCasa from './components/ReporteCasa.jsx';
import ReportesSolo from './components/ReportesSolo.jsx';
import Actualizador from './components/Actualizador.jsx';
import { leerConexion } from './lib/ninos.js';
import { leerAppReporte, leerLinkReporte, modoGuardado, ponerManifest, prepararIcono } from './lib/reportes.js';
import './styles.css';

class Protector extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error) {
    console.error(error);
  }
  render() {
    if (this.state.error)
      return (
        <div className="wrap" style={{ paddingBlock: 40 }}>
          <div className="alert bad" role="alert">
            <b>Algo se trabó</b>
            <span>Recarga la página. Lo que ya estaba guardado no se pierde; si estabas subiendo archivos, vuelve a subirlos.</span>
            <button className="mini solid" onClick={() => location.reload()}>
              Recargar
            </button>
          </div>
        </div>
      );
    return this.props.children;
  }
}

function pantalla() {
  if (/^#encuesta=/.test(location.hash)) return <EncuestaPublica />;
  const link = leerLinkReporte(location.hash) || leerAppReporte(location.search);
  if (link) {
    prepararIcono(link.rol, link.url);
    return link.rol === 'casas' ? <ReporteCasa urlLink={link.url} /> : <ReportesSolo urlLink={link.url} />;
  }
  ponerManifest('manifest.webmanifest');
  const modo = modoGuardado();
  if (modo && !location.hash.replace('#', '') && !leerConexion().token) return modo === 'casas' ? <ReporteCasa /> : <ReportesSolo />;
  return <App />;
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Protector>
      {pantalla()}
      <Actualizador />
    </Protector>
  </StrictMode>
);

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  window.__instalar = e;
  window.dispatchEvent(new Event('oficina-instalable'));
});
