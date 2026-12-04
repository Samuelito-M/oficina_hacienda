import { useEffect, useState } from 'react';
import { llamar, leerConexion } from '../lib/ninos.js';
import { leerLinkEncuesta, CARITAS, fechaBonita, MAX_TEXTO_RESPUESTA } from '../lib/encuestas.js';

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

export default function EncuestaPublica() {
  const [link] = useState(() => leerLinkEncuesta(location.hash));
  const url = (link && link.url) || leerConexion().url;
  const [estado, setEstado] = useState('cargando');
  const [mensaje, setMensaje] = useState('');
  const [e, setE] = useState(null);
  const [persona, setPersona] = useState('');
  const [r, setR] = useState({});
  const [falta, setFalta] = useState('');
  const [enviando, setEnviando] = useState(false);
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

  const elegir = (id) => {
    setPersona(id);
    if (falta === 'persona') setFalta('');
    if (mia && mia.p[id] && !Object.keys(r).length) setR(mia.p[id]);
  };

  const poner = (id, v) => {
    setR((x) => ({ ...x, [id]: v }));
    if (falta === id) setFalta('');
  };

  const enviar = async () => {
    if (!e.anonima && !persona) {
      setFalta('persona');
      document.getElementById('enc-quien')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    const sin = e.preguntas.find((p) => {
      const v = r[p.id];
      return p.obligatoria && (v == null || v === '' || (Array.isArray(v) && !v.length));
    });
    if (sin) {
      setFalta(sin.id);
      document.getElementById(`enc-${sin.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setEnviando(true);
    try {
      const limpio = {};
      for (const p of e.preguntas) {
        const v = r[p.id];
        if (v == null || v === '' || (Array.isArray(v) && !v.length)) continue;
        limpio[p.id] = p.tipo === 'texto' ? String(v).trim() : v;
      }
      await llamar(url, { accion: 'encuestaResponder', id: e.id, persona: e.anonima ? '' : persona, respuestas: limpio });
      const dato = { cuando: Date.now(), p: { ...((mia && mia.p) || {}), ...(e.anonima ? {} : { [persona]: limpio }) } };
      guardarMia(e.id, dato);
      setMia(dato);
      setEstado('gracias');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err.codigo === 'cerrada') {
        setEstado('error');
        setMensaje('Esta encuesta se cerró mientras respondías. ¡Gracias de todas formas!');
      } else setMensaje(err.codigo === 'falta' ? 'Falta responder una pregunta.' : err.codigo === 'persona' ? 'Escoge tu nombre de la lista.' : 'No se pudo enviar. Revisa tu internet e intenta otra vez.');
    } finally {
      setEnviando(false);
    }
  };

  const nombre = e && persona ? (e.personas.find((p) => p.id === persona) || {}).n : '';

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
        {estado === 'gracias' && (
          <div className="enc-tarjeta enc-fin" id="enc-gracias">
            <p className="enc-gran">✅</p>
            <h1>¡Gracias{nombre ? `, ${nombre}` : ''}!</h1>
            <p>Tu respuesta quedó guardada.</p>
            {!e.anonima && (
              <>
                <p className="enc-nota">Si cambias de opinión, puedes responder otra vez y se reemplaza tu respuesta.</p>
                <button type="button" className="enc-btn sec" onClick={() => setEstado('lista')}>
                  Cambiar mi respuesta
                </button>
              </>
            )}
          </div>
        )}
        {estado === 'lista' && e && (
          <form
            className="enc-form"
            onSubmit={(ev) => {
              ev.preventDefault();
              enviar();
            }}
            noValidate
          >
            <div className="enc-tarjeta">
              <h1 id="enc-titulo">{e.titulo}</h1>
              {e.intro && <p className="enc-intro">{e.intro}</p>}
              <p className="enc-nota">
                {e.anonima ? '🔒 Es anónima: no se guarda quién respondió.' : 'Escoge tu nombre y responde.'}
                {e.cierra ? ` Puedes responder hasta el ${fechaBonita(e.cierra)}.` : ''}
              </p>
              {mia && e.anonima && <p className="enc-ya">Desde este celular ya se respondió esta encuesta. ¡Gracias!</p>}
            </div>

            {!e.anonima && (
              <fieldset className={`enc-tarjeta enc-preg${falta === 'persona' ? ' falta' : ''}`} id="enc-quien">
                <legend>¿Quién eres?</legend>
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
                {falta === 'persona' && <p className="enc-falta">Escoge tu nombre.</p>}
                {mia && persona && mia.p[persona] && <p className="enc-ya">{nombre} ya respondió desde este celular. Si mandas otra vez, se cambia su respuesta.</p>}
              </fieldset>
            )}

            {e.preguntas.map((p, i) => (
              <fieldset key={p.id} className={`enc-tarjeta enc-preg${falta === p.id ? ' falta' : ''}`} id={`enc-${p.id}`} data-tipo={p.tipo}>
                <legend>
                  <span className="enc-num">{i + 1}</span> {p.texto}
                  {!p.obligatoria && <span className="enc-opc"> (opcional)</span>}
                </legend>
                {(p.tipo === 'una' || p.tipo === 'sino') && (
                  <div className={`enc-ops${p.tipo === 'sino' ? ' dos' : ''}`}>
                    {p.opciones.map((o) => (
                      <button key={o} type="button" className="enc-op" aria-pressed={r[p.id] === o} onClick={() => poner(p.id, r[p.id] === o && !p.obligatoria ? '' : o)}>
                        <span className="enc-radio" aria-hidden="true" />
                        {o}
                      </button>
                    ))}
                  </div>
                )}
                {p.tipo === 'varias' && (
                  <>
                    <p className="enc-nota">Puedes escoger varias.</p>
                    <div className="enc-ops">
                      {p.opciones.map((o) => {
                        const l = Array.isArray(r[p.id]) ? r[p.id] : [];
                        const on = l.includes(o);
                        return (
                          <button key={o} type="button" className="enc-op" aria-pressed={on} onClick={() => poner(p.id, on ? l.filter((x) => x !== o) : [...l, o])}>
                            <span className="enc-check" aria-hidden="true" />
                            {o}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
                {p.tipo === 'escala' && (
                  <>
                    <div className="enc-escala">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button key={n} type="button" className="enc-cara" aria-pressed={r[p.id] === n} aria-label={`${n} de 5`} onClick={() => poner(p.id, n)}>
                          <span aria-hidden="true">{CARITAS[n - 1]}</span>
                          <b>{n}</b>
                        </button>
                      ))}
                    </div>
                    <div className="enc-escala-txt">
                      <span>Muy mal</span>
                      <span>Muy bien</span>
                    </div>
                  </>
                )}
                {p.tipo === 'texto' && <textarea rows={3} maxLength={MAX_TEXTO_RESPUESTA} value={r[p.id] || ''} onChange={(ev) => poner(p.id, ev.target.value)} placeholder="Escribe aquí…" aria-label={p.texto} />}
                {falta === p.id && <p className="enc-falta">Falta responder esta pregunta.</p>}
              </fieldset>
            ))}
            {mensaje && (
              <p className="enc-falta" role="alert">
                {mensaje}
              </p>
            )}
            <button type="submit" className="enc-btn" id="enc-enviar" disabled={enviando}>
              {enviando ? 'Enviando…' : 'Enviar respuesta'}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
