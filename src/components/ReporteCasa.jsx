import { useEffect, useMemo, useState } from 'react';
import Entrar from './Entrar.jsx';
import { NinosError, llamar } from '../lib/ninos.js';
import { COLORES, FICHAS, MOTIVOS, bonita, borradorDe, cerrarSesionRol, colorDe, guardarSesionRol, leerSesionRol, paraEnviar, recordarModo, validarReporte } from '../lib/reportes.js';

const K_YO = 'oficina-hacienda.reporte.yo';
const OTRA = '__otra__';

function leerYo() {
  try {
    const y = JSON.parse(localStorage.getItem(K_YO) || 'null');
    return y && typeof y === 'object' ? { casa: String(y.casa || ''), quien: String(y.quien || '') } : { casa: '', quien: '' };
  } catch {
    return { casa: '', quien: '' };
  }
}

function guardarYo(y) {
  try {
    localStorage.setItem(K_YO, JSON.stringify(y));
  } catch {
    return;
  }
}

function Casita() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 11.5 12 4l9 7.5" />
      <path d="M5.5 10v9.5h13V10" />
      <path d="M10 19.5v-5h4v5" />
    </svg>
  );
}

export default function ReporteCasa({ urlLink = '' }) {
  const [ses, setSes] = useState(() => {
    const s = leerSesionRol('casas');
    return { ...s, url: urlLink || s.url };
  });
  const [mensajeClave, setMensajeClave] = useState('');
  const [ini, setIni] = useState(null);
  const [error, setError] = useState('');
  const [yo, setYo] = useState(leerYo);
  const [sel, setSel] = useState('');
  const [otro, setOtro] = useState('');
  const [dia, setDia] = useState('');
  const [paso, setPaso] = useState('casa');
  const [reportes, setReportes] = useState(null);
  const [cargandoDia, setCargandoDia] = useState(false);
  const [kid, setKid] = useState('');
  const [b, setB] = useState(null);
  const [err, setErr] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    recordarModo('casas');
    document.title = 'Reporte diario · Hacienda of Hope';
  }, []);

  const sinSesion = (e) => {
    if (e instanceof NinosError && e.codigo === 'sesion') {
      cerrarSesionRol('casas');
      setMensajeClave(e.message);
      setSes((s) => ({ ...s, token: '' }));
      return true;
    }
    return false;
  };

  const cargar = async () => {
    setError('');
    try {
      const r = await llamar(ses.url, { accion: 'reporteInicio', token: ses.token });
      setIni(r);
      setDia((d) => (r.dias.includes(d) ? d : r.dias[0]));
    } catch (e) {
      if (!sinSesion(e)) setError(e instanceof NinosError ? e.message : 'No se pudo cargar. Revisa el internet.');
    }
  };

  useEffect(() => {
    if (ses.token && ses.url) cargar();
  }, [ses.token]);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(''), 3500);
    return () => clearTimeout(t);
  }, [aviso]);

  const casaInfo = ini ? ini.casas.find((c) => c.casa === yo.casa) : null;
  const cuidadores = ini && dia && yo.casa ? (ini.cuidadores[dia] && ini.cuidadores[dia][yo.casa]) || [] : [];
  const quienFinal = sel === OTRA ? otro.trim() : sel;
  const lista = cuidadores.join('|');

  useEffect(() => {
    if (!ini || !yo.casa) return;
    if (yo.quien && cuidadores.includes(yo.quien)) setSel(yo.quien);
    else if (yo.quien) {
      setSel(OTRA);
      setOtro(yo.quien);
    } else setSel('');
  }, [ini, yo.casa, dia, lista]);

  const cargarDia = async (casa = yo.casa, d = dia) => {
    setCargandoDia(true);
    setError('');
    try {
      const r = await llamar(ses.url, { accion: 'reporteDia', token: ses.token, casa, fecha: d });
      const m = {};
      for (const x of r.reportes) m[x.nino] = x;
      setReportes(m);
      return true;
    } catch (e) {
      if (!sinSesion(e)) setError(e instanceof NinosError ? e.message : 'No se pudo cargar. Revisa el internet.');
      return false;
    } finally {
      setCargandoDia(false);
    }
  };

  const irALista = async () => {
    if (!yo.casa) return setErr('Escoge tu casa.');
    if (!quienFinal) return setErr('Escoge tu nombre.');
    setErr('');
    const y = { casa: yo.casa, quien: quienFinal };
    guardarYo(y);
    setYo(y);
    setReportes(null);
    setPaso('lista');
    await cargarDia(yo.casa, dia);
  };

  const abrirNino = (id) => {
    setKid(id);
    setB(borradorDe(reportes && reportes[id]));
    setErr('');
    setPaso('nino');
    window.scrollTo({ top: 0 });
  };

  const guardar = async () => {
    const e = validarReporte(b);
    if (e) return setErr(e);
    setErr('');
    setGuardando(true);
    try {
      const r = await llamar(ses.url, { accion: 'reporteGuardar', token: ses.token, fecha: dia, nino: kid, quien: yo.quien, reporte: paraEnviar(b) });
      setReportes((m) => ({ ...(m || {}), [kid]: r.reporte }));
      const n = casaInfo && casaInfo.ninos.find((x) => x.id === kid);
      setAviso(`Guardado el reporte de ${n ? n.nombre : 'el niño'}.`);
      setPaso('lista');
      window.scrollTo({ top: 0 });
    } catch (x) {
      if (!sinSesion(x)) setErr(x instanceof NinosError ? x.message : 'No se pudo guardar. Revisa el internet e intenta otra vez. Lo que escribiste sigue aquí.');
    } finally {
      setGuardando(false);
    }
  };

  const cab = (
    <div className="enc-cab">
      <span className="mark">
        <Casita />
      </span>
      <span>Reporte diario</span>
      {ses.token && paso !== 'casa' && (
        <button type="button" className="rc-cambiar" id="rc-cambiar" onClick={() => setPaso('casa')}>
          Cambiar casa
        </button>
      )}
    </div>
  );

  if (!ses.token || !ses.url) {
    return (
      <div className="enc-pub rc">
        {cab}
        <div className="enc-cuerpo">
          <Entrar
            url={ses.url}
            para="casas"
            titulo="Reporte diario de los niños"
            texto="Escribe la clave de las casas. Te la da la oficina. Este celular la va a recordar."
            mensaje={mensajeClave}
            onGuardar={(s) => guardarSesionRol('casas', s)}
            onEntrar={(s) => {
              setMensajeClave('');
              setSes(s);
            }}
          />
        </div>
      </div>
    );
  }

  if (!ini) {
    return (
      <div className="enc-pub rc">
        {cab}
        <div className="enc-cuerpo">
          {error ? (
            <div className="alert bad" role="alert">
              <span>{error}</span>
              <button className="mini solid" onClick={cargar}>
                Intentar otra vez
              </button>
            </div>
          ) : (
            <p className="hint" role="status">
              <span className="spin" aria-hidden="true" /> Cargando…
            </p>
          )}
        </div>
      </div>
    );
  }

  const ninos = casaInfo ? casaInfo.ninos : [];
  const hechos = reportes ? ninos.filter((n) => reportes[n.id]).length : 0;
  const esHoy = dia === ini.hoy;

  return (
    <div className="enc-pub rc">
      {cab}
      <div className="enc-cuerpo">
        {aviso && (
          <p className="rc-aviso" role="status">
            {aviso}
          </p>
        )}

        {paso === 'casa' && (
          <>
            <div className="enc-tarjeta">
              <h1>Reporte diario de los niños</h1>
              <p className="enc-nota">Un reporte por cada niño. Se pueden repartir los niños entre los que están hoy en la casa.</p>
            </div>
            <fieldset className="enc-tarjeta enc-preg">
              <legend>¿En qué casa estás?</legend>
              <div className="enc-nombres" id="rc-casas">
                {ini.casas.map((c) => (
                  <button
                    key={c.casa}
                    type="button"
                    className="enc-op"
                    aria-pressed={yo.casa === c.casa}
                    onClick={() => {
                      setYo((y) => ({ ...y, casa: c.casa, quien: quienFinal || y.quien }));
                      setErr('');
                    }}
                  >
                    {c.casa}
                  </button>
                ))}
              </div>
            </fieldset>
            {ini.dias.length > 1 && (
              <fieldset className="enc-tarjeta enc-preg">
                <legend>¿De qué día es el reporte?</legend>
                <div className="enc-ops">
                  {ini.dias.map((d, i) => (
                    <button key={d} type="button" className="enc-op" id={`rc-dia-${i}`} aria-pressed={dia === d} onClick={() => setDia(d)}>
                      <span className="enc-radio" aria-hidden="true" />
                      {i === 0 ? `Hoy, ${bonita(d).toLowerCase()}` : `Ayer, ${bonita(d).toLowerCase()} (se cierra a las ${ini.cierre}:00)`}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}
            {yo.casa && (
              <fieldset className="enc-tarjeta enc-preg">
                <legend>¿Quién eres?</legend>
                <select
                  className="enc-select"
                  id="rc-quien"
                  value={sel}
                  onChange={(e) => {
                    setSel(e.target.value);
                    setErr('');
                  }}
                  aria-label="Tu nombre"
                >
                  <option value="">Escoge tu nombre…</option>
                  {cuidadores.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                  <option value={OTRA}>Otra persona (no salgo en la lista)</option>
                </select>
                {sel === OTRA && (
                  <label className="campo rc-otro">
                    Tu nombre
                    <input id="rc-otro" value={otro} maxLength={60} onChange={(e) => setOtro(e.target.value)} autoComplete="name" />
                  </label>
                )}
                <p className="enc-nota">
                  {cuidadores.length ? `Salen los padres de casa de ${yo.casa} y los auxiliares que trabajan ${esHoy ? 'hoy' : 'ese día'} según el horario.` : `No hay nadie de ${yo.casa} en el horario ${esHoy ? 'hoy' : 'ese día'}. Escoge “Otra persona” y escribe tu nombre.`}
                </p>
              </fieldset>
            )}
            {err && (
              <p className="enc-falta" role="alert">
                {err}
              </p>
            )}
            <button type="button" className="enc-btn" id="rc-ver" onClick={irALista}>
              Ver los niños
            </button>
          </>
        )}

        {paso === 'lista' && (
          <>
            <div className="enc-tarjeta">
              <h1>{yo.casa}</h1>
              <p className="enc-nota">
                {bonita(dia)} · {yo.quien}
              </p>
              {reportes && (
                <div className="rc-prog">
                  <div className="rc-prog-txt">
                    <b id="rc-hechos">
                      {hechos} de {ninos.length} niños con reporte
                    </b>
                    {ninos.length > 0 && hechos === ninos.length && <span className="rc-listo">¡Completo!</span>}
                  </div>
                  <div className="rc-barra">
                    <span style={{ width: `${ninos.length ? (hechos * 100) / ninos.length : 0}%` }} />
                  </div>
                </div>
              )}
            </div>
            {error && (
              <div className="alert bad" role="alert">
                <span>{error}</span>
                <button className="mini solid" onClick={() => cargarDia()}>
                  Intentar otra vez
                </button>
              </div>
            )}
            {!reportes && !error && (
              <p className="hint" role="status">
                <span className="spin" aria-hidden="true" /> Cargando…
              </p>
            )}
            {reportes && (
              <div className="rc-ninos" id="rc-ninos">
                {ninos.map((n) => {
                  const r = reportes[n.id];
                  const c = r && !r.ausente ? colorDe(r.puntos) : null;
                  return (
                    <button key={n.id} type="button" className="rc-kid" data-id={n.id} onClick={() => abrirNino(n.id)}>
                      <span className={`rc-punto${r && r.ausente ? ' fuera' : ''}`} style={c ? { background: c.c } : undefined} aria-hidden="true" />
                      <b>{n.nombre}</b>
                      {r ? <span className="rc-estado">{r.ausente ? 'No estuvo' : `${r.puntos} pts · ${c.n}`}</span> : <span className="rc-falta">Falta</span>}
                    </button>
                  );
                })}
                {!ninos.length && <p className="hint">Esta casa no tiene niños en la lista. Avisa a la oficina.</p>}
              </div>
            )}
            <p className="enc-nota">Toca un niño para llenar su reporte o corregirlo. {esHoy ? `El de hoy se puede llenar hasta mañana a las ${ini.cierre}:00.` : `El de ayer se cierra hoy a las ${ini.cierre}:00.`}</p>
            <button type="button" className="enc-btn sec" id="rc-actualizar" disabled={cargandoDia} onClick={() => cargarDia()}>
              {cargandoDia ? 'Actualizando…' : 'Actualizar la lista'}
            </button>
          </>
        )}

        {paso === 'nino' && b && (
          <FormNino
            nombre={(ninos.find((n) => n.id === kid) || {}).nombre || ''}
            dia={dia}
            b={b}
            setB={(f) => {
              setB(f);
              setErr('');
            }}
            err={err}
            guardando={guardando}
            onGuardar={guardar}
            onVolver={() => {
              setPaso('lista');
              setErr('');
            }}
            casa={yo.casa}
          />
        )}
      </div>
    </div>
  );
}

function FormNino({ nombre, dia, b, setB, err, guardando, onGuardar, onVolver, casa }) {
  const c = b.puntos != null && !b.ausente ? colorDe(b.puntos) : null;
  const cambiar = (o) => setB({ ...b, ...o });
  const nums = useMemo(() => Array.from({ length: 11 }, (_, i) => 10 - i), []);
  return (
    <>
      <button type="button" className="enc-btn sec rc-volver" id="rc-volver" onClick={onVolver}>
        ← Lista de {casa}
      </button>
      <div className="enc-tarjeta">
        <h1 id="rc-nombre">{nombre}</h1>
        <p className="enc-nota">{bonita(dia)}</p>
        <label className="rc-check">
          <input type="checkbox" id="rc-aus" checked={b.ausente} onChange={(e) => cambiar({ ausente: e.target.checked, motivo: e.target.checked && !b.motivo ? MOTIVOS[0] : b.motivo })} />
          No estuvo en la casa este día
        </label>
      </div>

      {b.ausente ? (
        <fieldset className="enc-tarjeta enc-preg">
          <legend>¿Por qué no estuvo?</legend>
          <div className="enc-ops" id="rc-motivos">
            {MOTIVOS.map((m) => (
              <button key={m} type="button" className="enc-op" aria-pressed={b.motivo === m} onClick={() => cambiar({ motivo: m })}>
                <span className="enc-radio" aria-hidden="true" />
                {m}
              </button>
            ))}
          </div>
          {b.motivo === 'Otro' && (
            <label className="campo rc-otro">
              ¿Cuál?
              <input id="rc-otro-motivo" value={b.otroMotivo} maxLength={70} onChange={(e) => cambiar({ otroMotivo: e.target.value })} />
            </label>
          )}
        </fieldset>
      ) : (
        <>
          <fieldset className="enc-tarjeta enc-preg">
            <legend>Puntos del día</legend>
            <div className="rc-nums" id="rc-puntos">
              {nums.map((n) => {
                const col = colorDe(n);
                const on = b.puntos === n;
                return (
                  <button
                    key={n}
                    type="button"
                    className="rc-num"
                    aria-pressed={on}
                    aria-label={`${n} puntos, ${col.n}`}
                    style={on ? { background: col.c, color: col.tx, borderColor: col.c } : { borderColor: col.c }}
                    onClick={() => cambiar({ puntos: n })}
                  >
                    {n}
                  </button>
                );
              })}
            </div>
            {c ? (
              <div className="rc-color" id="rc-color" style={{ background: c.c, color: c.tx }}>
                <b>{c.n}</b>
                <span>{c.rango} puntos</span>
              </div>
            ) : (
              <p className="enc-nota">Toca los puntos que sacó. El color sale solo.</p>
            )}
            <div className="rc-escala" aria-hidden="true">
              {COLORES.map((x) => (
                <span key={x.k} style={{ background: x.c, color: x.tx }}>
                  {x.n}
                  <br />
                  {x.rango}
                </span>
              ))}
            </div>
          </fieldset>
          {b.puntos != null && b.puntos < 10 && (
            <label className="enc-tarjeta enc-preg rc-campo">
              <span className="rc-leg">¿Por qué perdió puntos?</span>
              <textarea id="rc-porque" rows={2} maxLength={400} value={b.porque} onChange={(e) => cambiar({ porque: e.target.value })} />
            </label>
          )}
          <label className="enc-tarjeta enc-preg rc-campo">
            <span className="rc-leg">Punto positivo del día</span>
            <textarea id="rc-positivo" rows={2} maxLength={600} value={b.positivo} onChange={(e) => cambiar({ positivo: e.target.value })} placeholder="Lo bueno que hizo" />
          </label>
          <label className="enc-tarjeta enc-preg rc-campo">
            <span className="rc-leg">Punto negativo del día{b.puntos === 10 && <span className="enc-opc"> · opcional</span>}</span>
            <textarea id="rc-negativo" rows={2} maxLength={600} value={b.negativo} onChange={(e) => cambiar({ negativo: e.target.value })} placeholder="Lo que tiene que mejorar" />
          </label>
          <label className="enc-tarjeta enc-preg rc-campo">
            <span className="rc-leg">
              Situación u observaciones especiales<span className="enc-opc"> · opcional</span>
            </span>
            <textarea id="rc-obs" rows={3} maxLength={1000} value={b.observacion} onChange={(e) => cambiar({ observacion: e.target.value })} />
          </label>
          <fieldset className="enc-tarjeta enc-preg">
            <legend>¿Recibió ficha de la escuela?</legend>
            <div className="enc-ops dos">
              <button type="button" className="enc-op" id="rc-ficha-no" aria-pressed={!b.tieneFicha} onClick={() => cambiar({ tieneFicha: false, ficha: '' })}>
                <span className="enc-radio" aria-hidden="true" />
                No
              </button>
              <button type="button" className="enc-op" id="rc-ficha-si" aria-pressed={b.tieneFicha} onClick={() => cambiar({ tieneFicha: true })}>
                <span className="enc-radio" aria-hidden="true" />
                Sí
              </button>
            </div>
            {b.tieneFicha && (
              <div className="enc-ops dos rc-fichas" id="rc-fichas">
                {FICHAS.map((f) => (
                  <button key={f} type="button" className="enc-op" aria-pressed={b.ficha === f} onClick={() => cambiar({ ficha: f })}>
                    <span className="enc-radio" aria-hidden="true" />
                    {f}
                  </button>
                ))}
              </div>
            )}
            {b.tieneFicha && <p className="enc-nota">Solo el tipo de ficha, no hace falta escribir el motivo.</p>}
          </fieldset>
        </>
      )}
      {err && (
        <p className="enc-falta" role="alert" id="rc-error">
          {err}
        </p>
      )}
      <button type="button" className="enc-btn" id="rc-guardar" disabled={guardando} onClick={onGuardar}>
        {guardando ? 'Guardando…' : `Guardar reporte de ${nombre.split(' ')[0] || 'este niño'}`}
      </button>
    </>
  );
}
