import { useEffect, useRef, useState } from 'react';
import Entrar from '../components/Entrar.jsx';
import Reportes from './Reportes.jsx';
import { NinosError, borrarSesion, leerConexion, llamar } from '../lib/ninos.js';
import { linkReporte } from '../lib/reportes.js';

const INFO = {
  casas: { titulo: 'Link de las casas', quien: 'Padres de casa y auxiliares', que: 'Solo ven el formulario del reporte diario. No ven reportes anteriores ni el resto de la app.' },
  reportes: { titulo: 'Link de reportes', quien: 'Tu jefa y los psicólogos', que: 'Solo ven esta sección de reportes. No ven horario, personal, encuestas ni lo demás.' }
};

function Llave({ rol, puesta, url, token, onClaves, avisar, onSesion }) {
  const [clave, setClave] = useState('');
  const [ver, setVer] = useState(false);
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const linkRef = useRef(null);
  const base = `${location.origin}${location.pathname}`;
  const link = linkReporte(base, url, rol);
  const info = INFO[rol];

  const guardar = async () => {
    setError('');
    if (clave.trim().length < 4) return setError('La clave debe tener al menos 4 letras o números.');
    setOcupado(true);
    try {
      const r = await llamar(url, { accion: 'guardarClaveReporte', token, rol, clave: clave.trim() });
      onClaves(r.claves);
      setClave('');
      avisar(puesta ? 'Clave cambiada. Los que tenían la clave anterior tienen que escribir la nueva.' : 'Clave guardada. Ya puedes mandar el link.');
    } catch (e) {
      if (e instanceof NinosError && e.codigo === 'sesion') return onSesion(e.message);
      setError(e instanceof NinosError ? e.message : 'No se pudo guardar.');
    } finally {
      setOcupado(false);
    }
  };

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(link);
      avisar('Link copiado.');
    } catch {
      linkRef.current?.select();
      avisar('Selecciona el link y cópialo.');
    }
  };

  const msg = `${rol === 'casas' ? 'Reporte diario de los niños. Ábrelo cada día para llenar el reporte de tu casa' : 'Reportes diarios de los niños de Hacienda of Hope'}: ${link}\nLa clave te la doy aparte.`;

  return (
    <article className="rp-card rp-llave" data-rol={rol}>
      <div className="rp-card-cab">
        <h3>{info.titulo}</h3>
        <span className={puesta ? 'rp-estado ok' : 'rp-estado falta'}>{puesta ? 'Clave puesta' : 'Falta la clave'}</span>
      </div>
      <p className="hint">
        <b>{info.quien}.</b> {info.que}
      </p>
      <div className="rp-fila">
        <input ref={linkRef} className="rp-link" readOnly value={link} aria-label={info.titulo} onFocus={(e) => e.target.select()} />
        <button type="button" className="mini" onClick={copiar} disabled={!puesta}>
          Copiar
        </button>
        <a className={`mini${puesta ? '' : ' rp-off'}`} href={puesta ? `https://wa.me/?text=${encodeURIComponent(msg)}` : undefined} target="_blank" rel="noopener noreferrer" aria-disabled={!puesta}>
          WhatsApp
        </a>
      </div>
      <div className="rp-fila">
        <label className="campo rp-clave">
          {puesta ? 'Cambiar la clave' : 'Poner la clave'}
          <input id={`rp-clave-${rol}`} type={ver ? 'text' : 'password'} value={clave} maxLength={60} onChange={(e) => setClave(e.target.value)} autoComplete="new-password" />
        </label>
        <button type="button" className="mini" onClick={() => setVer(!ver)} aria-pressed={ver}>
          {ver ? 'Ocultar' : 'Ver'}
        </button>
        <button type="button" className="mini solid" id={`rp-guardar-${rol}`} onClick={guardar} disabled={ocupado}>
          {ocupado ? 'Guardando…' : 'Guardar clave'}
        </button>
      </div>
      {error && (
        <p className="err-txt" role="alert">
          {error}
        </p>
      )}
    </article>
  );
}

export default function ReportesOficina({ avisar }) {
  const [con, setCon] = useState(leerConexion);
  const [claves, setClaves] = useState(null);
  const [version, setVersion] = useState(0);
  const [abiertas, setAbiertas] = useState(false);
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    const f = () => setCon(leerConexion());
    window.addEventListener('oficina-sesion', f);
    return () => window.removeEventListener('oficina-sesion', f);
  }, []);

  const sinSesion = (m) => {
    borrarSesion();
    setMensaje(m || '');
    setCon(leerConexion());
  };

  useEffect(() => {
    if (!con.url || !con.token) return;
    llamar(con.url, { accion: 'clavesReportes', token: con.token })
      .then((r) => {
        setClaves(r.claves);
        setVersion(r.version || 0);
        if (!r.claves.casas || !r.claves.reportes) setAbiertas(true);
      })
      .catch((e) => {
        if (e instanceof NinosError && e.codigo === 'sesion') sinSesion(e.message);
        else setVersion(-1);
      });
  }, [con.token]);

  if (!con.url || !con.token) {
    return (
      <section className="wrap" aria-labelledby="t-reportes">
        <div className="intro">
          <h2 id="t-reportes">Reportes de los niños</h2>
          <p>Los reportes diarios que llenan las casas. Es información delicada, por eso pide la clave.</p>
        </div>
        <Entrar url={con.url} mensaje={mensaje} texto="Usa la misma clave de Niños. Este dispositivo la va a recordar 30 días." onEntrar={(c) => setCon(c)} />
      </section>
    );
  }

  return (
    <section className="wrap" aria-labelledby="t-reportes">
      <div className="intro rp-no-imp">
        <h2 id="t-reportes">Reportes de los niños</h2>
        <p>Lo que llenan cada día los padres de casa y auxiliares: puntos, color, lo positivo, lo negativo, observaciones y fichas de la escuela.</p>
      </div>
      {version === -1 || (version > 0 && version < 13) ? (
        <div className="alert warn" id="rp-viejo">
          Falta actualizar el código de Google (versión 13). Hasta entonces los reportes no funcionan. Sigue los pasos de “Actualizar el código de Google” en el README.
        </div>
      ) : (
        <>
          <details className="rp-claves rp-no-imp" open={abiertas} onToggle={(e) => setAbiertas(e.currentTarget.open)}>
            <summary>
              <b>Links y claves</b> <span className="hint">· para mandar a las casas y a los psicólogos</span>
            </summary>
            {claves && (
              <div className="rp-grid dos">
                {['casas', 'reportes'].map((rol) => (
                  <Llave key={rol} rol={rol} puesta={claves[rol]} url={con.url} token={con.token} onClaves={setClaves} avisar={avisar} onSesion={sinSesion} />
                ))}
              </div>
            )}
            <p className="hint">Cada link pide su propia clave la primera vez. Si alguien deja de trabajar, cambia la clave y dale la nueva solo a los que siguen.</p>
          </details>
          {version >= 13 && <Reportes url={con.url} token={con.token} onSinSesion={sinSesion} puedeBorrar={version >= 14} avisar={avisar} />}
        </>
      )}
    </section>
  );
}
