import { Component, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import EncuestaPublica from './components/EncuestaPublica.jsx';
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
            <span>Recarga la página y vuelve a subir los archivos. Tu personal y las cédulas guardadas no se pierden.</span>
            <button className="mini solid" onClick={() => location.reload()}>
              Recargar
            </button>
          </div>
        </div>
      );
    return this.props.children;
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Protector>{/^#encuesta=/.test(location.hash) ? <EncuestaPublica /> : <App />}</Protector>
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
