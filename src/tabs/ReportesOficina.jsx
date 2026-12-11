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

function Fijos({ url, token, personal, avisar, onSesion, version }) {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    llamar(url, { accion: 'reportesAjustes', token })
      .then((r) => setDatos({ fijos: (r.ajustes && r.ajustes.fijos) || {}, manana: (r.ajustes && r.ajustes.manana) || [], casas: r.casas || [], ninos: r.ninos || [], casaManana: r.casaManana || 'Casa Esther' }))
      .catch((e) => {
        if (e instanceof NinosError && e.codigo === 'sesion') onSesion(e.message);
        else setError(e instanceof NinosError ? e.message : 'No se pudo cargar.');
      });
  }, [token]);

  if (error) return <p className="err-txt">{error}</p>;
  if (!datos) return null;

  const nombre = (id) => (personal.find((p) => p.id === id) || {}).nombre || id;
  const todos = [...personal].filter((p) => p && p.id && p.nombre).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

  const guardar = async (fijos, manana) => {
    setOcupado(true);
    setError('');
    try {
      const r = await llamar(url, { accion: 'guardarReportesAjustes', token, ajustes: { fijos, ...(manana ? { manana } : {}) } });
      setDatos((d) => ({ ...d, fijos: r.ajustes.fijos, manana: r.ajustes.manana || d.manana }));
      avisar(manana ? 'Guardado. Ya sale en el turno de la mañana.' : 'Guardado. Ya sale en el formulario de esa casa.');
    } catch (e) {
      if (e instanceof NinosError && e.codigo === 'sesion') return onSesion(e.message);
      setError(e instanceof NinosError ? e.message : 'No se pudo guardar.');
    } finally {
      setOcupado(false);
    }
  };

  const nino = (id) => datos.ninos.find((n) => n.id === id);
  const ninosOrden = [...datos.ninos].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

  return (
    <>
      {version >= 18 && (
        <article className="rp-card rp-fijos" id="rp-manana">
          <h3>Niños del turno de la mañana ({datos.casaManana})</h3>
          <p className="hint">Estos niños salen en {datos.casaManana}, en “Turno de la mañana”. Pueden ser de cualquier casa o no tener casa. Su reporte de la mañana va aparte del reporte del día y se llena hasta las 4:00 de la tarde.</p>
          <div className="rp-chips">
            {datos.manana.map((id) => {
              const n = nino(id);
              const nombreN = n ? n.nombre : 'Niño que ya no está en la lista';
              return (
                <span key={id} className="rp-chip fuera" data-id={id}>
                  {nombreN}
                  {n && n.casa ? <span className="hint">&nbsp;· {n.casa}</span> : n ? <span className="hint">&nbsp;· sin casa</span> : null}
                  <button
                    type="button"
                    className="rp-quitar"
                    aria-label={`Quitar a ${nombreN} del turno de la mañana`}
                    disabled={ocupado}
                    onClick={() =>
                      guardar(
                        datos.fijos,
                        datos.manana.filter((x) => x !== id)
                      )
                    }
                  >
                    ×
                  </button>
                </span>
              );
            })}
            <select className="rp-sel" id="rp-manana-agregar" value="" disabled={ocupado} aria-label="Agregar un niño al turno de la mañana" onChange={(e) => e.target.value && guardar(datos.fijos, [...datos.manana, e.target.value])}>
              <option value="">+ Agregar niño…</option>
              {ninosOrden
                .filter((n) => !datos.manana.includes(n.id))
                .map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.nombre}
                    {n.casa ? ` (${n.casa})` : ' (sin casa)'}
                  </option>
                ))}
            </select>
          </div>
          {!datos.manana.length && <p className="hint">Mientras la lista esté vacía, no sale el turno de la mañana.</p>}
        </article>
      )}
      <article className="rp-card rp-fijos" id="rp-fijos">
        <h3>Quién sale siempre en cada casa</h3>
        <p className="hint">
          En el formulario de las casas, en “¿Quién eres?”, siempre salen los padres de casa y los auxiliares del horario de ese día. Aquí agregas a otras personas que deben salir siempre en una casa, aunque no estén en el horario.
        </p>
        <div className="rp-fijos-lista">
          {datos.casas.map((c) => {
            const ids = datos.fijos[c] || [];
            return (
              <div className="rp-fijo" key={c} data-casa={c}>
                <b>{c}</b>
                <div className="rp-chips">
                  {ids.map((id) => (
                    <span key={id} className="rp-chip fuera">
                      {nombre(id)}
                      <button type="button" className="rp-quitar" aria-label={`Quitar a ${nombre(id)} de ${c}`} disabled={ocupado} onClick={() => guardar({ ...datos.fijos, [c]: ids.filter((x) => x !== id) })}>
                        ×
                      </button>
                    </span>
                  ))}
                  <select className="rp-sel" value="" disabled={ocupado} aria-label={`Agregar a alguien fijo en ${c}`} onChange={(e) => e.target.value && guardar({ ...datos.fijos, [c]: [...ids, e.target.value] })}>
                    <option value="">+ Agregar persona…</option>
                    {todos
                      .filter((p) => !ids.includes(p.id))
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nombre}
                          {p.area ? ` (${p.area})` : ''}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      </article>
    </>
  );
}

export default function ReportesOficina({ avisar, personal = [] }) {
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
              <b>Links, claves y quién llena</b> <span className="hint">· para mandar a las casas y a los psicólogos</span>
            </summary>
            {claves && (
              <div className="rp-grid dos">
                {['casas', 'reportes'].map((rol) => (
                  <Llave key={rol} rol={rol} puesta={claves[rol]} url={con.url} token={con.token} onClaves={setClaves} avisar={avisar} onSesion={sinSesion} />
                ))}
              </div>
            )}
            {version >= 16 && <Fijos url={con.url} token={con.token} personal={personal} avisar={avisar} onSesion={sinSesion} version={version} />}
            <p className="hint">Cada link pide su propia clave la primera vez. Si alguien deja de trabajar, cambia la clave y dale la nueva solo a los que siguen.</p>
          </details>
          {version >= 13 && <Reportes url={con.url} token={con.token} onSinSesion={sinSesion} puedeBorrar={version >= 14} avisar={avisar} />}
        </>
      )}
    </section>
  );
}
