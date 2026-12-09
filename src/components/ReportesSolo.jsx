import { useEffect, useState } from 'react';
import Entrar from './Entrar.jsx';
import Reportes from '../tabs/Reportes.jsx';
import { cerrarSesionRol, guardarSesionRol, leerSesionRol, recordarModo } from '../lib/reportes.js';

export default function ReportesSolo({ urlLink = '' }) {
  const [ses, setSes] = useState(() => {
    const s = leerSesionRol('reportes');
    return { ...s, url: urlLink || s.url };
  });
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    recordarModo('reportes');
    document.title = 'Reportes de los niños · Hacienda of Hope';
    document.body.dataset.tab = 'reportes';
  }, []);

  const salir = (m = '') => {
    cerrarSesionRol('reportes');
    setMensaje(m);
    setSes((s) => ({ ...s, token: '' }));
  };

  return (
    <div className="rp-solo">
      <header>
        <div className="wrap rp-solo-cab">
          <div className="brand">
            <div className="mark" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 11.5 12 4l9 7.5" />
                <path d="M5.5 10v9.5h13V10" />
                <path d="M10 19.5v-5h4v5" />
              </svg>
            </div>
            <div>
              <h1>Hacienda of Hope</h1>
              <p>Reportes diarios de los niños · confidencial</p>
            </div>
          </div>
          {ses.token && (
            <button type="button" className="mini rp-salir" id="rp-salir" onClick={() => salir('')}>
              Salir
            </button>
          )}
        </div>
      </header>
      <main>
        <div className="wrap">
          {!ses.token || !ses.url ? (
            <section className="rp-entrar">
              <Entrar
                url={ses.url}
                para="reportes"
                titulo="Reportes de los niños"
                texto="Escribe la clave de reportes. Te la da la oficina. Este dispositivo la va a recordar 30 días."
                mensaje={mensaje}
                onGuardar={(s) => guardarSesionRol('reportes', s)}
                onEntrar={(s) => {
                  setMensaje('');
                  setSes(s);
                }}
              />
            </section>
          ) : (
            <Reportes url={ses.url} token={ses.token} onSinSesion={(m) => salir(m)} />
          )}
        </div>
      </main>
    </div>
  );
}
