import { useEffect, useMemo, useState } from 'react';
import { llamar, leerConexion } from '../lib/ninos.js';
import { leerLinkEncuesta, valorTexto, CARITAS, fechaBonita, mezclar, encNormalizar, encEsPregunta, ENC_MAX_CORTA, ENC_MAX_PARRAFO } from '../lib/encuestas.js';
import { encPaginas, encSiguiente, encValor, encIncompleta, encPuntaje } from '../lib/encuestaNucleo.js';

const K_MIAS = 'oficina-hacienda.encuestas.mias';

function leerMias() {
  try {
    return JSON.parse(localStorage.getItem(K_MIAS) || '{}') || {};
  } catch {
    return {};
  }
}

function guardarMia(id, dato) {
  try {
    const m = leerMias();
    m[id] = dato;
    const llaves = Object.keys(m);
    while (llaves.length > 30) delete m[llaves.shift()];
    localStorage.setItem(K_MIAS, JSON.stringify(m));
  } catch {
    return;
  }
}

function colorVars(color) {
  if (!color) return undefined;
  return { '--accent': color, '--accent-ink': color, '--accent-soft': `${color}1f`, '--band': color };
}

function mensajeInvalido(p) {
  if (p.tipo === 'corta' && p.valida) {
    if (p.valida.msg) return p.valida.msg;
    const v = p.valida;
    if (v.t === 'numero')
      return v.min !== undefined && v.max !== undefined
        ? `Escribe un número entre ${v.min} y ${v.max}.`
        : v.min !== undefined
          ? `Escribe un número desde ${v.min}.`
          : v.max !== undefined
            ? `Escribe un número hasta ${v.max}.`
            : 'Escribe solo un número.';
    if (v.t === 'email') return 'Escribe un correo válido, por ejemplo nombre@gmail.com.';
    if (v.t === 'largo') return v.min !== undefined && v.max !== undefined ? `Debe tener entre ${v.min} y ${v.max} letras.` : v.min !== undefined ? `Debe tener al menos ${v.min} letras.` : `Debe tener máximo ${v.max} letras.`;
  }
  if (p.tipo === 'varias') {
    if (p.minSel && p.maxSel && p.minSel === p.maxSel) return `Escoge exactamente ${p.minSel}.`;
    if (p.minSel && p.maxSel) return `Escoge entre ${p.minSel} y ${p.maxSel}.`;
    if (p.minSel) return `Escoge al menos ${p.minSel}.`;
    if (p.maxSel) return `Escoge máximo ${p.maxSel}.`;
  }
  if (p.tipo === 'una' || p.tipo === 'varias') return 'Escribe tu respuesta en “Otro”.';
  return 'Esta respuesta no es válida.';
}

function Pregunta({ p, v, poner, error, quiz, semilla }) {
  const ops = useMemo(() => (p.mezclar && p.opciones ? mezclar(p.opciones, p.id + semilla) : p.opciones || []), [p, semilla]);
  const esOtro = v && typeof v === 'object' && !Array.isArray(v);
  return (
    <fieldset className={`enc-tarjeta enc-preg${error ? ' falta' : ''}`} id={`enc-${p.id}`} data-tipo={p.tipo}>
      <legend>
        {p.texto}
        {p.obligatoria && (
          <span className="enc-req" aria-label="obligatoria">
            {' '}
            *
          </span>
        )}
        {quiz && p.puntos ? <span className="enc-opc"> · {p.puntos === 1 ? '1 punto' : `${p.puntos} puntos`}</span> : null}
      </legend>
      {p.ayuda && <p className="enc-ayuda">{p.ayuda}</p>}

      {p.tipo === 'corta' && (
        <input
          type={p.valida && p.valida.t === 'email' ? 'email' : 'text'}
          inputMode={p.valida && p.valida.t === 'numero' ? 'decimal' : undefined}
          className="enc-input"
          maxLength={ENC_MAX_CORTA}
          value={v || ''}
          onChange={(ev) => poner(ev.target.value)}
          placeholder="Tu respuesta"
          aria-label={p.texto}
        />
      )}
      {p.tipo === 'parrafo' && <textarea rows={4} maxLength={ENC_MAX_PARRAFO} value={v || ''} onChange={(ev) => poner(ev.target.value)} placeholder="Tu respuesta" aria-label={p.texto} />}

      {(p.tipo === 'una' || p.tipo === 'sino') && (
        <div className={`enc-ops${p.tipo === 'sino' ? ' dos' : ''}`}>
          {ops.map((o) => (
            <button key={o} type="button" className="enc-op" aria-pressed={v === o} onClick={() => poner(v === o && !p.obligatoria ? '' : o)}>
              <span className="enc-radio" aria-hidden="true" />
              {o}
            </button>
          ))}
          {p.otro && (
            <div className={`enc-op enc-otro${esOtro ? ' on' : ''}`}>
              <button type="button" className="enc-otro-b" aria-pressed={!!esOtro} onClick={() => poner(esOtro ? '' : { otro: '' })}>
                <span className="enc-radio" aria-hidden="true" />
                Otro:
              </button>
              <input type="text" maxLength={200} value={esOtro ? v.otro : ''} onFocus={() => !esOtro && poner({ otro: '' })} onChange={(ev) => poner({ otro: ev.target.value })} aria-label="Otro, escribe tu respuesta" placeholder="Escribe aquí" />
            </div>
          )}
        </div>
      )}

      {p.tipo === 'varias' &&
        (() => {
          const l = Array.isArray(v) ? v : [];
          const otro = l.find((x) => x && typeof x === 'object');
          const sinOtro = l.filter((x) => typeof x === 'string');
          return (
            <>
              <p className="enc-nota">{p.minSel || p.maxSel ? mensajeInvalido(p) : 'Puedes escoger varias.'}</p>
              <div className="enc-ops">
                {ops.map((o) => {
                  const on = l.includes(o);
                  return (
                    <button key={o} type="button" className="enc-op" aria-pressed={on} onClick={() => poner(on ? l.filter((x) => x !== o) : [...l, o])}>
                      <span className="enc-check" aria-hidden="true" />
                      {o}
                    </button>
                  );
                })}
                {p.otro && (
                  <div className={`enc-op enc-otro${otro ? ' on' : ''}`}>
                    <button type="button" className="enc-otro-b" aria-pressed={!!otro} onClick={() => poner(otro ? sinOtro : [...sinOtro, { otro: '' }])}>
                      <span className="enc-check" aria-hidden="true" />
                      Otro:
                    </button>
                    <input type="text" maxLength={200} value={otro ? otro.otro : ''} onChange={(ev) => poner([...sinOtro, { otro: ev.target.value }])} aria-label="Otro, escribe tu respuesta" placeholder="Escribe aquí" />
                  </div>
                )}
              </div>
            </>
          );
        })()}

      {p.tipo === 'lista' && (
        <select className="enc-select" value={typeof v === 'string' ? v : ''} onChange={(ev) => poner(ev.target.value)} aria-label={p.texto}>
          <option value="">Toca aquí y escoge…</option>
          {ops.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      )}

      {p.tipo === 'escala' &&
        (() => {
          const s = p.escala || { de: 1, a: 5 };
          const nums = [];
          for (let i = s.de; i <= s.a; i++) nums.push(i);
          return (
            <>
              <div className="enc-escala" style={{ gridTemplateColumns: `repeat(${nums.length}, 1fr)` }}>
                {nums.map((n) => (
                  <button key={n} type="button" className="enc-cara" aria-pressed={v === n} aria-label={`${n}`} onClick={() => poner(v === n && !p.obligatoria ? '' : n)}>
                    {s.caras && <span aria-hidden="true">{CARITAS[n - 1]}</span>}
                    <b>{n}</b>
                  </button>
                ))}
              </div>
              {(s.izq || s.der || s.caras) && (
                <div className="enc-escala-txt">
                  <span>{s.izq || (s.caras ? 'Muy mal' : '')}</span>
                  <span>{s.der || (s.caras ? 'Muy bien' : '')}</span>
                </div>
              )}
            </>
          );
        })()}

      {p.tipo === 'estrellas' && (
        <div className="enc-estrellas" role="radiogroup" aria-label={p.texto}>
          {Array.from({ length: p.estrellas || 5 }, (_, i) => i + 1).map((n) => (
            <button key={n} type="button" className={`enc-estrella${v >= n ? ' on' : ''}`} role="radio" aria-checked={v === n} aria-label={`${n} de ${p.estrellas || 5}`} onClick={() => poner(v === n && !p.obligatoria ? '' : n)}>
              ★
            </button>
          ))}
        </div>
      )}

      {(p.tipo === 'cuadricula' || p.tipo === 'cuadricula_varias') && (
        <div className="enc-cuad">
          {p.filas.map((f) => {
            const obj = v && typeof v === 'object' ? v : {};
            const x = obj[f];
            return (
              <div key={f} className="enc-cuad-fila">
                <span className="enc-cuad-f">{f}</span>
                <div className="enc-cuad-cols">
                  {p.columnas.map((c) => {
                    const on = p.tipo === 'cuadricula' ? x === c : Array.isArray(x) && x.includes(c);
                    return (
                      <button
                        key={c}
                        type="button"
                        className="enc-chip-op"
                        aria-pressed={on}
                        onClick={() => {
                          const nuevo = { ...obj };
                          if (p.tipo === 'cuadricula') nuevo[f] = on ? undefined : c;
                          else nuevo[f] = on ? x.filter((y) => y !== c) : [...(Array.isArray(x) ? x : []), c];
                          if (nuevo[f] === undefined || (Array.isArray(nuevo[f]) && !nuevo[f].length)) delete nuevo[f];
                          poner(nuevo);
                        }}
                      >
                        {c}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {p.tipo === 'fecha' && <input type="date" className="enc-input enc-corto-in" value={v || ''} onChange={(ev) => poner(ev.target.value)} aria-label={p.texto} />}
      {p.tipo === 'hora' && <input type="time" className="enc-input enc-corto-in" value={v || ''} onChange={(ev) => poner(ev.target.value)} aria-label={p.texto} />}

      {error && <p className="enc-falta">{error}</p>}
    </fieldset>
  );
}

export function Formulario({ encuesta, previa = false, onEnviar, mia, onCerrar }) {
  const e = useMemo(() => encNormalizar(encuesta), [encuesta]);
  const pags = useMemo(() => encPaginas(e), [e]);
  const [semilla] = useState(() => Math.random().toString(36).slice(2));
  const [persona, setPersona] = useState('');
  const [r, setR] = useState({});
  const [pag, setPag] = useState(0);
  const [hist, setHist] = useState([]);
  const [errores, setErrores] = useState({});
  const [estado, setEstado] = useState('lista');
  const [mensaje, setMensaje] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [enviadas, setEnviadas] = useState(null);
  const quiz = e.ajustes.cuestionario;

  const actual = pags[pag] || pags[0];
  const items = useMemo(() => (e.ajustes.mezclar ? mezclar(actual.items, actual.id + semilla) : actual.items), [actual, semilla, e.ajustes.mezclar]);
  const proxima = encSiguiente(e, pags, pag, r);
  const nombre = persona ? (e.personas.find((p) => p.id === persona) || {}).n : '';

  const subir = (id) => {
    const el = document.getElementById(id);
    if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const poner = (id, v) => {
    setR((x) => ({ ...x, [id]: v }));
    if (errores[id]) setErrores((x) => ({ ...x, [id]: '' }));
  };

  const elegir = (id) => {
    setPersona(id);
    if (errores.persona) setErrores((x) => ({ ...x, persona: '' }));
    if (mia && mia.p && mia.p[id] && !Object.keys(r).length) setR(mia.p[id]);
  };

  const revisar = () => {
    const err = {};
    if (pag === 0 && !e.anonima && !persona) err.persona = 'Escoge tu nombre.';
    for (const p of actual.items) {
      if (!encEsPregunta(p)) continue;
      const val = encValor(p, r[p.id]);
      if (val === null) err[p.id] = mensajeInvalido(p);
      else if (p.obligatoria && encIncompleta(p, val)) err[p.id] = p.tipo === 'cuadricula' || p.tipo === 'cuadricula_varias' ? 'Responde una opción en cada fila.' : 'Esta pregunta es obligatoria.';
    }
    setErrores(err);
    const primero = Object.keys(err)[0];
    if (primero) subir(primero === 'persona' ? 'enc-quien' : `enc-${primero}`);
    return !primero;
  };

  const siguiente = () => {
    if (!revisar()) return;
    setHist((h) => [...h, pag]);
    setPag(proxima);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const atras = () => {
    setErrores({});
    setPag(hist[hist.length - 1] || 0);
    setHist((h) => h.slice(0, -1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const enviar = async () => {
    if (!revisar()) return;
    const visitadas = new Set([...hist, pag]);
    const limpio = {};
    for (const i of visitadas)
      for (const p of pags[i].items) {
        if (!encEsPregunta(p)) continue;
        const val = encValor(p, r[p.id]);
        if (val !== undefined && val !== null) limpio[p.id] = val;
      }
    if (previa) {
      setEnviadas(limpio);
      const pts = quiz && e.ajustes.verPuntaje ? encPuntaje(e, limpio) : null;
      setResultado(pts);
      setEstado('gracias');
      return;
    }
    setEnviando(true);
    setMensaje('');
    try {
      const res = await onEnviar({ persona: e.anonima ? '' : persona, respuestas: limpio });
      setResultado(res && res.total ? { puntos: res.puntos, total: res.total } : null);
      setEnviadas(limpio);
      setEstado('gracias');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err.codigo === 'cerrada') {
        setEstado('error');
        setMensaje('Esta encuesta se cerró mientras respondías. ¡Gracias de todas formas!');
      } else if (err.codigo === 'ya') {
        setEstado('error');
        setMensaje(`${nombre || 'Esta persona'} ya respondió esta encuesta. Solo se puede responder una vez.`);
      } else
        setMensaje(err.codigo === 'falta' || err.codigo === 'invalida' ? 'Revisa tus respuestas: falta una o no es válida.' : err.codigo === 'persona' ? 'Escoge tu nombre de la lista.' : 'No se pudo enviar. Revisa tu internet e intenta otra vez.');
    } finally {
      setEnviando(false);
    }
  };

  const otraVez = () => {
    setEstado('lista');
    setPag(0);
    setHist([]);
    setErrores({});
    if (previa) {
      setR({});
      setPersona('');
    }
  };

  return (
    <div className="enc-pub" style={colorVars(e.ajustes.color)}>
      <header className="enc-cab">
        <span className="mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 11l9-7 9 7" />
            <path d="M5 10v10h14V10" />
          </svg>
        </span>
        <span>Hacienda of Hope</span>
        {previa && (
          <button type="button" className="enc-cerrar-previa" onClick={onCerrar} id="enc-previa-cerrar">
            Cerrar vista previa
          </button>
        )}
      </header>
      <main className="enc-cuerpo">
        {previa && <p className="enc-aviso-previa">Vista previa: así la ven los trabajadores. Nada de lo que respondas aquí se guarda.</p>}
        {estado === 'error' && (
          <div className="enc-tarjeta enc-fin" role="alert">
            <p className="enc-gran">🙏</p>
            <p>{mensaje}</p>
          </div>
        )}
        {estado === 'gracias' && (
          <div className="enc-tarjeta enc-fin" id="enc-gracias">
            <p className="enc-gran">✅</p>
            <h1>¡Gracias{nombre ? `, ${nombre}` : ''}!</h1>
            <p className="enc-conf">{e.ajustes.confirmacion || 'Tu respuesta quedó guardada.'}</p>
            {e.ajustes.verRespuestas && enviadas && (
              <div className="enc-mias" id="enc-mias">
                <h2>{e.ajustes.tituloRespuestas || 'Tus respuestas'}</h2>
                <dl>
                  {e.preguntas
                    .filter((p) => encEsPregunta(p) && enviadas[p.id] !== undefined && valorTexto(p, enviadas[p.id]))
                    .map((p) => (
                      <div key={p.id}>
                        <dt>{p.texto}</dt>
                        <dd>{valorTexto(p, enviadas[p.id])}</dd>
                      </div>
                    ))}
                </dl>
              </div>
            )}
            {resultado && resultado.total ? (
              <p className="enc-puntaje" id="enc-puntaje">
                Tu puntaje: <b>{resultado.puntos}</b> de {resultado.total}
              </p>
            ) : null}
            {previa ? (
              <button type="button" className="enc-btn sec" onClick={otraVez}>
                Probar otra vez
              </button>
            ) : (
              !e.anonima &&
              e.ajustes.editar && (
                <>
                  <p className="enc-nota">Si cambias de opinión, puedes responder otra vez y se reemplaza tu respuesta.</p>
                  <button type="button" className="enc-btn sec" onClick={otraVez}>
                    Cambiar mi respuesta
                  </button>
                </>
              )
            )}
          </div>
        )}
        {estado === 'lista' && (
          <form
            className="enc-form"
            onSubmit={(ev) => {
              ev.preventDefault();
              if (proxima === -1) enviar();
              else siguiente();
            }}
            noValidate
          >
            <div className="enc-tarjeta enc-portada">
              <h1 id="enc-titulo">{e.titulo}</h1>
              {pag === 0 && e.intro && <p className="enc-intro">{e.intro}</p>}
              {pag === 0 && (
                <p className="enc-nota">
                  {e.anonima ? '🔒 Es anónima: no se guarda quién respondió.' : 'Escoge tu nombre y responde.'}
                  {e.cierra ? ` Puedes responder hasta el ${fechaBonita(e.cierra)}.` : ''}
                  {e.preguntas.some((p) => p.obligatoria) ? ' * = obligatoria.' : ''}
                </p>
              )}
              {pag === 0 && mia && e.anonima && <p className="enc-ya">Desde este celular ya se respondió esta encuesta. ¡Gracias!</p>}
              {e.ajustes.progreso && pags.length > 1 && (
                <div className="enc-progreso" aria-label={`Página ${hist.length + 1}`}>
                  <span style={{ width: `${proxima === -1 ? 100 : Math.round(((hist.length + 1) * 100) / Math.max(hist.length + 2, pags.length))}%` }} />
                </div>
              )}
            </div>

            {actual.sec && (actual.sec.texto || actual.sec.ayuda) && (
              <div className="enc-tarjeta enc-seccion-cab">
                {actual.sec.texto && <h2>{actual.sec.texto}</h2>}
                {actual.sec.ayuda && <p className="enc-ayuda">{actual.sec.ayuda}</p>}
              </div>
            )}

            {pag === 0 && !e.anonima && (
              <fieldset className={`enc-tarjeta enc-preg${errores.persona ? ' falta' : ''}`} id="enc-quien">
                <legend>
                  ¿Quién eres?<span className="enc-req"> *</span>
                </legend>
                <select id="enc-persona" className="enc-select" value={persona} onChange={(ev) => elegir(ev.target.value)} aria-label="Escoge tu nombre">
                  <option value="">Toca aquí y escoge tu nombre…</option>
                  {[...e.personas]
                    .sort((a, b) => a.n.localeCompare(b.n, 'es'))
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.n}
                      </option>
                    ))}
                </select>
                {errores.persona && <p className="enc-falta">{errores.persona}</p>}
                {mia && mia.p && persona && mia.p[persona] && (
                  <p className="enc-ya">
                    {nombre} ya respondió desde este celular.{e.ajustes.editar ? ' Si mandas otra vez, se cambia su respuesta.' : ''}
                  </p>
                )}
              </fieldset>
            )}

            {items.map((p) =>
              p.tipo === 'titulo' ? (
                <div key={p.id} className="enc-tarjeta enc-bloque" id={`enc-${p.id}`}>
                  {p.texto && <h3>{p.texto}</h3>}
                  {p.ayuda && <p className="enc-ayuda">{p.ayuda}</p>}
                </div>
              ) : (
                <Pregunta key={p.id} p={p} v={r[p.id]} poner={(v) => poner(p.id, v)} error={errores[p.id]} quiz={quiz} semilla={semilla} />
              )
            )}
            {mensaje && (
              <p className="enc-falta" role="alert">
                {mensaje}
              </p>
            )}
            <div className="enc-nav">
              {hist.length > 0 && (
                <button type="button" className="enc-btn sec" id="enc-atras" onClick={atras}>
                  Atrás
                </button>
              )}
              <button type="submit" className="enc-btn" id={proxima === -1 ? 'enc-enviar' : 'enc-siguiente'} disabled={enviando}>
                {enviando ? 'Enviando…' : proxima === -1 ? 'Enviar respuesta' : 'Siguiente'}
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}

export default function EncuestaPublica() {
  const [link] = useState(() => leerLinkEncuesta(location.hash));
  const url = (link && link.url) || leerConexion().url;
  const [estado, setEstado] = useState('cargando');
  const [mensaje, setMensaje] = useState('');
  const [e, setE] = useState(null);
  const [mia, setMia] = useState(null);

  useEffect(() => {
    document.title = 'Encuesta · Hacienda of Hope';
    if (!link || !link.id || !url) {
      setEstado('error');
      setMensaje('Este link de encuesta no está completo. Pide que te lo manden otra vez.');
      return;
    }
    llamar(url, { accion: 'encuestaVer', id: link.id })
      .then((res) => {
        setE(res.encuesta);
        const m = leerMias()[link.id];
        setMia(m && typeof m === 'object' && m.p ? m : null);
        setEstado('lista');
      })
      .catch((err) => {
        setEstado('error');
        setMensaje(err.codigo === 'cerrada' ? 'Esta encuesta ya está cerrada. ¡Gracias!' : err.codigo === 'no-existe' ? 'Esta encuesta ya no existe.' : 'No pude abrir la encuesta. Revisa tu internet e intenta otra vez.');
      });
  }, []);

  if (estado === 'lista' && e)
    return (
      <Formulario
        encuesta={e}
        mia={mia}
        onEnviar={async ({ persona, respuestas }) => {
          const res = await llamar(url, { accion: 'encuestaResponder', id: e.id, persona, respuestas });
          const dato = { cuando: Date.now(), p: { ...((mia && mia.p) || {}), ...(persona ? { [persona]: respuestas } : {}) } };
          guardarMia(e.id, dato);
          setMia(dato);
          return res;
        }}
      />
    );

  return (
    <div className="enc-pub">
      <header className="enc-cab">
        <span className="mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 11l9-7 9 7" />
            <path d="M5 10v10h14V10" />
          </svg>
        </span>
        <span>Hacienda of Hope</span>
      </header>
      <main className="enc-cuerpo">
        {estado === 'cargando' && <p className="enc-nota">Abriendo la encuesta…</p>}
        {estado === 'error' && (
          <div className="enc-tarjeta enc-fin" role="alert">
            <p className="enc-gran">🙏</p>
            <p>{mensaje}</p>
          </div>
        )}
      </main>
    </div>
  );
}
