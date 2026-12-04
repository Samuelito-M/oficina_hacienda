import { useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import qrcode from 'qrcode-generator';
import { llamar, borrarSesion } from '../lib/ninos.js';
import { descargar, nombreSeguro } from '../lib/archivos.js';
import { trabajaEn, mesDe, AREA_CASAS } from '../lib/personal.js';
import {
  PLANTILLAS,
  TIPOS_PREGUNTA,
  CARITAS,
  MAX_PREGUNTAS,
  MAX_OPCIONES,
  nuevaPregunta,
  problemasEncuesta,
  paraGuardar,
  estadoTexto,
  resumen,
  quienes,
  nombreDe,
  linkEncuesta,
  mensajeWhatsApp,
  fechaBonita,
  fechaHora,
  excelResultados
} from '../lib/encuestas.js';

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

function personasActivas(personal) {
  const mes = mesDe(new Date());
  return personal
    .filter((p) => trabajaEn(p, mes))
    .map((p) => ({ id: p.id, n: p.nombre, a: p.area || '' }))
    .sort((a, b) => a.n.localeCompare(b.n, 'es'));
}

function Qr({ texto, tam = 220 }) {
  const svg = useMemo(() => {
    try {
      const q = qrcode(0, 'M');
      q.addData(texto);
      q.make();
      return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
    } catch {
      return '';
    }
  }, [texto]);
  if (!svg) return null;
  return <div className="enc-qr" style={{ width: tam, height: tam }} role="img" aria-label="Código QR de la encuesta" dangerouslySetInnerHTML={{ __html: svg }} />;
}

export default function Encuestas({ con, personal, nube, avisar }) {
  const [vista, setVista] = useState('lista');
  const [lista, setLista] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [editando, setEditando] = useState(null);
  const [abierta, setAbierta] = useState(null);
  const [borrando, setBorrando] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const viejo = nube && nube.estado === 'ok' && nube.version > 0 && nube.version < 9;

  const falla = (err, otro) => {
    if (err && err.codigo === 'sesion') {
      borrarSesion();
      return;
    }
    if (err && err.message === 'Acción desconocida.') return setError('Falta actualizar el código de Google a la versión 9 para usar encuestas. Los pasos están en el README.');
    setError((err && err.message) || otro);
  };

  const cargar = async () => {
    setCargando(true);
    setError('');
    try {
      const r = await llamar(con.url, { accion: 'encuestas', token: con.token });
      setLista((r.encuestas || []).sort((a, b) => String(b.creada || '').localeCompare(String(a.creada || ''))));
    } catch (err) {
      falla(err, 'No se pudieron leer las encuestas.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  const borrar = async (e) => {
    setOcupado(true);
    try {
      await llamar(con.url, { accion: 'borrarEncuesta', token: con.token, id: e.id });
      setLista((l) => (l || []).filter((x) => x.id !== e.id));
      avisar(`Encuesta “${e.titulo}” borrada.`);
    } catch (err) {
      falla(err, 'No se pudo borrar. Revisa tu internet.');
    } finally {
      setOcupado(false);
      setBorrando('');
    }
  };

  const nueva = (pl) => {
    const base = pl.crear();
    setEditando({ ...base, personas: personasActivas(personal).map((p) => ({ id: p.id, n: p.n })), cierra: '', estado: 'borrador' });
    setVista('editar');
  };

  const guardar = async (e, estado) => {
    const datos = paraGuardar({ ...e, estado });
    const r = await llamar(con.url, { accion: 'guardarEncuesta', token: con.token, encuesta: datos });
    return r.encuesta;
  };

  const abrirResultados = (e) => {
    setAbierta(e);
    setVista('ver');
    window.scrollTo({ top: 0 });
  };

  if (vista === 'editar' && editando)
    return (
      <Editor
        inicial={editando}
        personal={personal}
        onCancelar={() => setVista(abierta && editando.id ? 'ver' : 'lista')}
        onGuardar={async (e, estado) => {
          try {
            const g = await guardar(e, estado);
            avisar(estado === 'abierta' ? 'Encuesta abierta. Ahora compártela con el link o el QR.' : 'Encuesta guardada.');
            await cargar();
            abrirResultados({ ...g, respuestas: e.respuestas || 0, abierta: estado === 'abierta' });
            return '';
          } catch (err) {
            if (err && err.codigo === 'sesion') borrarSesion();
            return err && err.message === 'Acción desconocida.' ? 'Falta actualizar el código de Google a la versión 9.' : (err && err.message) || 'No se pudo guardar. Revisa tu internet.';
          }
        }}
      />
    );

  if (vista === 'ver' && abierta)
    return (
      <Resultados
        con={con}
        inicial={abierta}
        avisar={avisar}
        falla={falla}
        onVolver={() => {
          setVista('lista');
          setAbierta(null);
          cargar();
        }}
        onEditar={(e, n) => {
          setEditando({ ...e, respuestas: n });
          setVista('editar');
        }}
        onEstado={async (e, estado) => {
          const g = await guardar(e, estado);
          avisar(estado === 'cerrada' ? 'Encuesta cerrada. Ya nadie más puede responder.' : 'Encuesta abierta otra vez.');
          return g;
        }}
        onBorrada={() => {
          avisar('Encuesta borrada.');
          setVista('lista');
          setAbierta(null);
          cargar();
        }}
      />
    );

  return (
    <div className="enc" id="enc-lista">
      {viejo && <div className="alert warn">Para usar encuestas falta actualizar el código de Google a la versión 9. Los pasos están en el README.</div>}
      {error && (
        <div className="alert warn" role="alert">
          {error}
          <button type="button" className="mini" onClick={cargar}>
            Intentar otra vez
          </button>
        </div>
      )}

      <div className="enc-nueva">
        <h3>Crear una encuesta</h3>
        <p className="hint">Escoge un modelo para empezar. Después puedes cambiar todo.</p>
        <div className="enc-plantillas">
          {PLANTILLAS.map((pl) => (
            <button key={pl.k} type="button" className="enc-plantilla" data-plantilla={pl.k} onClick={() => nueva(pl)}>
              <b>{pl.n}</b>
              <span>{pl.d}</span>
            </button>
          ))}
        </div>
      </div>

      <h3 className="enc-sub">Mis encuestas</h3>
      {cargando && !lista && <p className="hint">Cargando…</p>}
      {lista && !lista.length && <p className="hint">Todavía no hay encuestas. Crea la primera arriba.</p>}
      <ul className="enc-lista">
        {(lista || []).map((e) => {
          const est = estadoTexto(e);
          return (
            <li key={e.id}>
              <button type="button" className="enc-item" onClick={() => abrirResultados(e)} data-id={e.id}>
                <span className="enc-item-t">
                  <b>{e.titulo}</b>
                  <span className="hint">
                    {e.anonima ? 'Anónima' : 'Con nombre'}
                    {e.cierra ? ` · hasta el ${fechaBonita(e.cierra)}` : ''}
                  </span>
                </span>
                <span className={`enc-estado ${est.k}`}>{est.t}</span>
                <span className="enc-cuenta">
                  <b>{e.anonima || !e.personas.length ? e.respuestas : `${Math.min(e.respuestas, e.personas.length)} de ${e.personas.length}`}</b>
                  <span>{e.respuestas === 1 ? 'respuesta' : 'respuestas'}</span>
                </span>
              </button>
              {borrando === e.id ? (
                <div className="enc-seguro enc-item-borrar" role="group" aria-label="Confirmar borrar">
                  <span>
                    ¿Borrar “{e.titulo}”{e.respuestas ? ` y sus ${e.respuestas} ${e.respuestas === 1 ? 'respuesta' : 'respuestas'}` : ''}? No se puede deshacer.
                  </span>
                  <button type="button" className="mini enc-peligro" data-borrar-si={e.id} disabled={ocupado} onClick={() => borrar(e)}>
                    {ocupado ? 'Borrando…' : 'Sí, borrar'}
                  </button>
                  <button type="button" className="mini" onClick={() => setBorrando('')}>
                    No
                  </button>
                </div>
              ) : (
                <button type="button" className="enc-tacho" data-borrar={e.id} aria-label={`Borrar la encuesta ${e.titulo}`} title="Borrar encuesta" onClick={() => setBorrando(e.id)}>
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6" />
                  </svg>
                  <span>Borrar</span>
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Editor({ inicial, personal, onCancelar, onGuardar }) {
  const [e, setE] = useState(inicial);
  const [errores, setErrores] = useState([]);
  const [guardando, setGuardando] = useState(false);
  const todos = useMemo(() => {
    const base = personasActivas(personal);
    const extra = (inicial.personas || []).filter((p) => !base.some((b) => b.id === p.id)).map((p) => ({ ...p, a: 'Otros' }));
    return [...base, ...extra];
  }, [personal]);
  const grupos = useMemo(() => {
    const m = new Map([[AREA_CASAS, []]]);
    for (const p of todos) {
      const a = p.a || AREA_CASAS;
      if (!m.has(a)) m.set(a, []);
      m.get(a).push(p);
    }
    return Array.from(m.entries())
      .filter(([, l]) => l.length)
      .sort((x, y) => (x[0] === AREA_CASAS ? -1 : y[0] === AREA_CASAS ? 1 : x[0].localeCompare(y[0], 'es')));
  }, [todos]);
  const cambiar = (k, v) => setE((x) => ({ ...x, [k]: v }));
  const cambiarP = (i, cambio) => setE((x) => ({ ...x, preguntas: x.preguntas.map((p, j) => (j === i ? { ...p, ...cambio } : p)) }));
  const mover = (i, d) =>
    setE((x) => {
      const l = [...x.preguntas];
      const j = i + d;
      if (j < 0 || j >= l.length) return x;
      [l[i], l[j]] = [l[j], l[i]];
      return { ...x, preguntas: l };
    });
  const quitarP = (i) => setE((x) => ({ ...x, preguntas: x.preguntas.filter((_, j) => j !== i) }));
  const enLista = (id) => e.personas.some((p) => p.id === id);
  const tocarPersona = (p) => cambiar('personas', enLista(p.id) ? e.personas.filter((x) => x.id !== p.id) : [...e.personas, p].sort((a, b) => a.n.localeCompare(b.n, 'es')));

  const enviar = async (estado) => {
    const pr = problemasEncuesta(e);
    if (!e.anonima && !e.personas.length) pr.push('Escoge al menos una persona que pueda responder.');
    setErrores(pr);
    if (pr.length) return;
    setGuardando(true);
    const msg = await onGuardar(e, estado);
    setGuardando(false);
    if (msg) setErrores([msg]);
  };

  const yaAbierta = inicial.id && inicial.estado === 'abierta';

  return (
    <div className="enc enc-editor" id="enc-editor">
      <div className="enc-cab-ed">
        <h3>{inicial.id ? 'Editar encuesta' : 'Nueva encuesta'}</h3>
        <button type="button" className="mini" onClick={onCancelar}>
          Cancelar
        </button>
      </div>
      {inicial.respuestas > 0 && (
        <div className="alert warn">
          Esta encuesta ya tiene {inicial.respuestas} {inicial.respuestas === 1 ? 'respuesta' : 'respuestas'}. Si cambias o quitas opciones, las respuestas a esas opciones ya no se cuentan.
        </div>
      )}

      <div className="enc-caja">
        <label className="enc-campo">
          <span>Título</span>
          <input id="enc-e-titulo" type="text" maxLength={120} value={e.titulo} onChange={(ev) => cambiar('titulo', ev.target.value)} placeholder="Ej: Almuerzo navideño" />
        </label>
        <label className="enc-campo">
          <span>Mensaje de inicio (opcional)</span>
          <textarea id="enc-e-intro" rows={2} maxLength={500} value={e.intro} onChange={(ev) => cambiar('intro', ev.target.value)} placeholder="Unas palabras para quien responde" />
        </label>
        <div className="enc-campo">
          <span>¿Quién responde?</span>
          <div className="seg" role="group" aria-label="Tipo de encuesta">
            <button type="button" id="enc-e-nombre" aria-pressed={!e.anonima} onClick={() => cambiar('anonima', false)}>
              Con nombre
            </button>
            <button type="button" id="enc-e-anonima" aria-pressed={e.anonima} onClick={() => cambiar('anonima', true)}>
              Anónima
            </button>
          </div>
          <p className="hint">
            {e.anonima
              ? 'No se guarda quién respondió. Cada persona puede responder una vez desde su celular, pero no se puede controlar del todo.'
              : 'Cada persona escoge su nombre. Una respuesta por persona: si responde otra vez, se reemplaza. Puedes ver quién falta.'}
          </p>
        </div>
        {!e.anonima && (
          <div className="enc-campo">
            <span>
              Personas ({e.personas.length})
              <button type="button" className="enc-link" onClick={() => cambiar('personas', e.personas.length === todos.length ? [] : todos.map((p) => ({ id: p.id, n: p.n })))}>
                {e.personas.length === todos.length ? 'Quitar todas' : 'Marcar todas'}
              </button>
            </span>
            {grupos.map(([area, gente]) => {
              const todosMarcados = gente.every((p) => enLista(p.id));
              return (
                <div key={area} className="enc-grupo-caja" data-area={area}>
                  <span className="enc-grupo">
                    {area}
                    {grupos.length > 1 && (
                      <button
                        type="button"
                        className="enc-link"
                        onClick={() => {
                          const ids = new Set(gente.map((p) => p.id));
                          const sin = e.personas.filter((x) => !ids.has(x.id));
                          cambiar('personas', todosMarcados ? sin : [...sin, ...gente.map((p) => ({ id: p.id, n: p.n }))].sort((a, b) => a.n.localeCompare(b.n, 'es')));
                        }}
                      >
                        {todosMarcados ? 'Quitar' : 'Marcar'} {area}
                      </button>
                    )}
                  </span>
                  <div className="enc-chips">
                    {gente.map((p) => (
                      <button key={p.id} type="button" className="enc-chip" aria-pressed={enLista(p.id)} data-id={p.id} onClick={() => tocarPersona({ id: p.id, n: p.n })}>
                        {p.n}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
            <p className="hint">Para agregar a alguien o crear un área, usa “Equipo por áreas”, abajo en esta página.</p>
          </div>
        )}
        <label className="enc-campo enc-corto">
          <span>Fecha límite (opcional)</span>
          <input id="enc-e-cierra" type="date" value={e.cierra} onChange={(ev) => cambiar('cierra', ev.target.value)} />
        </label>
      </div>

      <h3 className="enc-sub">Preguntas</h3>
      {e.preguntas.map((p, i) => (
        <div className="enc-caja enc-p" key={p.id} data-i={i}>
          <div className="enc-p-cab">
            <span className="enc-num">{i + 1}</span>
            <select
              value={p.tipo}
              aria-label="Tipo de pregunta"
              className="enc-p-tipo"
              onChange={(ev) => cambiarP(i, { tipo: ev.target.value, opciones: ev.target.value === 'una' || ev.target.value === 'varias' ? (p.opciones.length >= 2 ? p.opciones : ['', '']) : [] })}
            >
              {TIPOS_PREGUNTA.map((t) => (
                <option key={t.k} value={t.k}>
                  {t.n}
                </option>
              ))}
            </select>
            <span className="enc-p-mov">
              <button type="button" className="mini" onClick={() => mover(i, -1)} disabled={i === 0} aria-label="Subir">
                ↑
              </button>
              <button type="button" className="mini" onClick={() => mover(i, 1)} disabled={i === e.preguntas.length - 1} aria-label="Bajar">
                ↓
              </button>
              <button type="button" className="mini" onClick={() => quitarP(i)} disabled={e.preguntas.length === 1} aria-label="Quitar pregunta">
                ✕
              </button>
            </span>
          </div>
          <input type="text" className="enc-p-texto" maxLength={300} value={p.texto} onChange={(ev) => cambiarP(i, { texto: ev.target.value })} placeholder="Escribe la pregunta" aria-label={`Pregunta ${i + 1}`} />
          {(p.tipo === 'una' || p.tipo === 'varias') && (
            <div className="enc-opciones">
              {p.opciones.map((o, j) => (
                <div className="enc-opcion" key={j}>
                  <span className={p.tipo === 'una' ? 'enc-radio' : 'enc-check'} aria-hidden="true" />
                  <input type="text" maxLength={100} value={o} onChange={(ev) => cambiarP(i, { opciones: p.opciones.map((x, k) => (k === j ? ev.target.value : x)) })} placeholder={`Opción ${j + 1}`} aria-label={`Opción ${j + 1}`} />
                  <button type="button" className="h-x" onClick={() => cambiarP(i, { opciones: p.opciones.filter((_, k) => k !== j) })} disabled={p.opciones.length <= 2} aria-label="Quitar opción">
                    ✕
                  </button>
                </div>
              ))}
              {p.opciones.length < MAX_OPCIONES && (
                <button type="button" className="enc-link" onClick={() => cambiarP(i, { opciones: [...p.opciones, ''] })}>
                  + Agregar opción
                </button>
              )}
            </div>
          )}
          {p.tipo === 'sino' && <p className="hint">Opciones: Sí / No</p>}
          {p.tipo === 'escala' && <p className="hint">Responden con caritas del 1 al 5: {CARITAS.join(' ')}</p>}
          {p.tipo === 'texto' && <p className="hint">Escriben su respuesta con sus palabras.</p>}
          <label className="ct-chk enc-oblig">
            <input type="checkbox" checked={p.obligatoria} onChange={(ev) => cambiarP(i, { obligatoria: ev.target.checked })} /> Obligatoria
          </label>
        </div>
      ))}
      {e.preguntas.length < MAX_PREGUNTAS && (
        <button type="button" className="dl ghost enc-mas" id="enc-e-mas" onClick={() => setE((x) => ({ ...x, preguntas: [...x.preguntas, nuevaPregunta('una')] }))}>
          + Agregar pregunta
        </button>
      )}

      <p className="hint">No pidas datos delicados (cédulas, diagnósticos, temas de los niños): el link lo puede abrir cualquiera que lo tenga.</p>
      {errores.length > 0 && (
        <div className="alert bad" role="alert" id="enc-e-errores">
          {errores.map((x) => (
            <span key={x}>{x}</span>
          ))}
        </div>
      )}
      <div className="enc-botones">
        {!yaAbierta && (
          <button type="button" className="dl ghost" id="enc-e-borrador" disabled={guardando} onClick={() => enviar(inicial.estado === 'cerrada' ? 'cerrada' : 'borrador')}>
            Guardar sin abrir
          </button>
        )}
        <button type="button" className="dl" id="enc-e-abrir" disabled={guardando} onClick={() => enviar('abierta')}>
          {guardando ? 'Guardando…' : yaAbierta ? 'Guardar cambios' : 'Guardar y abrir'}
        </button>
      </div>
    </div>
  );
}

function Resultados({ con, inicial, avisar, falla, onVolver, onEditar, onEstado, onBorrada }) {
  const [e, setE] = useState(inicial);
  const [resp, setResp] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [borrar, setBorrar] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [imp, setImp] = useState('');
  const linkRef = useRef(null);

  const cargar = async () => {
    setCargando(true);
    setError('');
    try {
      const r = await llamar(con.url, { accion: 'resultados', token: con.token, id: inicial.id });
      setE(r.encuesta);
      setResp(r.respuestas || []);
    } catch (err) {
      if (err && err.codigo === 'sesion') return falla(err);
      setError((err && err.message) || 'No se pudieron leer las respuestas.');
    } finally {
      setCargando(false);
    }
  };
  useEffect(() => {
    cargar();
  }, []);

  useEffect(() => {
    if (!imp) return;
    document.body.dataset.imp = imp;
    const fin = () => {
      delete document.body.dataset.imp;
      setImp('');
    };
    window.addEventListener('afterprint', fin);
    const t = setTimeout(() => window.print(), 60);
    return () => {
      clearTimeout(t);
      window.removeEventListener('afterprint', fin);
      delete document.body.dataset.imp;
    };
  }, [imp]);

  const link = linkEncuesta(location.href, con.url, e.id);
  const est = estadoTexto(e);
  const abiertaAhora = est.k === 'abierta';
  const r = resp || [];
  const res = useMemo(() => resumen(e, r), [e, resp]);
  const q = useMemo(() => quienes(e, r), [e, resp]);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(link);
      avisar('Link copiado. Pégalo en WhatsApp o donde quieras.');
    } catch {
      linkRef.current?.select();
      avisar('Selecciona el link y cópialo.');
    }
  };

  const cambiarEstado = async (estado) => {
    setOcupado(true);
    try {
      const g = await onEstado(e, estado);
      setE({ ...g, abierta: estado === 'abierta' && (!g.cierra || g.cierra >= new Date().toISOString().slice(0, 10)) });
    } catch (err) {
      if (err && err.codigo === 'sesion') return falla(err);
      setError((err && err.message) || 'No se pudo cambiar.');
    } finally {
      setOcupado(false);
    }
  };

  const quitar = async () => {
    setOcupado(true);
    try {
      await llamar(con.url, { accion: 'borrarEncuesta', token: con.token, id: e.id });
      onBorrada();
    } catch (err) {
      if (err && err.codigo === 'sesion') return falla(err);
      setError((err && err.message) || 'No se pudo borrar.');
      setOcupado(false);
    }
  };

  const excel = async () => {
    const bytes = await excelResultados(e, r, JSZip);
    descargar(new Blob([bytes], { type: XLSX }), `${nombreSeguro(`Encuesta ${e.titulo}`)}.xlsx`, XLSX);
  };

  return (
    <div className="enc enc-res" id="enc-res">
      <div className="enc-cab-ed enc-no-imp">
        <button type="button" className="mini" onClick={onVolver} id="enc-volver">
          ← Todas las encuestas
        </button>
        <button type="button" className="mini" onClick={cargar} disabled={cargando}>
          {cargando ? 'Actualizando…' : 'Actualizar'}
        </button>
      </div>

      <div className="enc-caja enc-titulo-res">
        <div>
          <h3 id="enc-r-titulo">{e.titulo}</h3>
          <p className="hint">
            {e.anonima ? 'Anónima' : 'Con nombre'}
            {e.cierra ? ` · se puede responder hasta el ${fechaBonita(e.cierra)}` : ''}
          </p>
        </div>
        <span className={`enc-estado ${est.k}`} id="enc-r-estado">
          {est.t}
        </span>
      </div>
      {error && (
        <div className="alert warn" role="alert">
          {error}
        </div>
      )}

      {abiertaAhora && (
        <div className="enc-caja enc-compartir enc-no-imp" id="enc-compartir">
          <div className="enc-comp-txt">
            <h4>Comparte la encuesta</h4>
            <p className="hint">Manda el link por WhatsApp o muestra el QR para que lo escaneen con la cámara del celular.</p>
            <input ref={linkRef} id="enc-link" className="enc-link-in" type="text" readOnly value={link} onFocus={(ev) => ev.target.select()} aria-label="Link de la encuesta" />
            <div className="enc-botones">
              <button type="button" className="dl" id="enc-copiar" onClick={copiar}>
                Copiar link
              </button>
              <a className="dl ghost" id="enc-wa" href={`https://wa.me/?text=${encodeURIComponent(mensajeWhatsApp(e, link))}`} target="_blank" rel="noopener noreferrer">
                Mandar por WhatsApp
              </a>
              <button type="button" className="dl ghost" onClick={() => setImp('qr')}>
                Imprimir QR
              </button>
            </div>
          </div>
          <Qr texto={link} />
        </div>
      )}
      {e.estado === 'borrador' && <div className="alert warn enc-no-imp">Esta encuesta todavía no está abierta. Ábrela para poder compartirla.</div>}

      <div className="enc-r-num" id="enc-r-num">
        <div>
          <b>{resp ? r.length : '…'}</b>
          <span>{r.length === 1 ? 'respuesta' : 'respuestas'}</span>
        </div>
        {!e.anonima && e.personas.length > 0 && (
          <div>
            <b>{resp ? q.faltan.length : '…'}</b>
            <span>{q.faltan.length === 1 ? 'falta' : 'faltan'}</span>
          </div>
        )}
      </div>

      {!e.anonima && resp && q.faltan.length > 0 && (
        <div className="enc-caja" id="enc-faltan">
          <h4>Todavía no responden</h4>
          <div className="enc-chips">
            {q.faltan.map((p) => (
              <span key={p.id} className="enc-chip">
                {p.n}
              </span>
            ))}
          </div>
        </div>
      )}

      {resp &&
        res.map((x, i) => (
          <div className="enc-caja enc-rp" key={x.p.id} data-p={x.p.id}>
            <h4>
              <span className="enc-num">{i + 1}</span> {x.p.texto}
            </h4>
            <p className="hint">
              {x.total} {x.total === 1 ? 'respuesta' : 'respuestas'}
              {x.promedio != null ? ` · promedio ${x.promedio} de 5 ${CARITAS[Math.round(x.promedio) - 1] || ''}` : ''}
              {x.p.tipo === 'varias' ? ' · podían escoger varias' : ''}
            </p>
            {x.p.tipo !== 'texto' && (
              <ul className="enc-barras">
                {x.opciones.map((o) => (
                  <li key={o.o} className={x.ganadoras.includes(o.o) ? 'gana' : ''}>
                    <span className="enc-b-n">{x.p.tipo === 'escala' ? `${CARITAS[o.o - 1]} ${o.o}` : o.o}</span>
                    <span className="enc-b-barra">
                      <span style={{ width: `${o.pct}%` }} />
                    </span>
                    <span className="enc-b-v">
                      <b>{o.n}</b> · {o.pct}%
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {x.p.tipo === 'texto' &&
              (x.textos.length ? (
                <ul className="enc-textos">
                  {x.textos.map((t, j) => (
                    <li key={j}>
                      {!e.anonima && <b>{nombreDe(e, t.persona)}: </b>}
                      {t.t}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="hint">Nadie escribió todavía.</p>
              ))}
          </div>
        ))}

      {resp && !e.anonima && r.length > 0 && (
        <details className="enc-caja enc-quien">
          <summary>Ver qué respondió cada persona</summary>
          <div className="ct-tabla">
            <table>
              <thead>
                <tr>
                  <th>Persona</th>
                  {e.preguntas.map((p, i) => (
                    <th key={p.id} title={p.texto}>
                      {i + 1}
                    </th>
                  ))}
                  <th>Cuándo</th>
                </tr>
              </thead>
              <tbody>
                {r.map((x) => (
                  <tr key={x.persona + x.fecha}>
                    <td>{nombreDe(e, x.persona)}</td>
                    {e.preguntas.map((p) => {
                      const v = x.respuestas[p.id];
                      return <td key={p.id}>{v == null ? '–' : Array.isArray(v) ? v.join(', ') : p.tipo === 'escala' ? `${CARITAS[v - 1]} ${v}` : String(v)}</td>;
                    })}
                    <td className="hint">{fechaHora(x.fecha)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}

      <div className="enc-botones enc-no-imp">
        <button type="button" className="dl ghost" id="enc-excel" onClick={excel} disabled={!resp}>
          Descargar Excel
        </button>
        <button type="button" className="dl ghost" onClick={() => setImp('res')} disabled={!resp}>
          Imprimir resultados
        </button>
      </div>

      <div className="enc-caja enc-acciones enc-no-imp">
        <h4>Opciones</h4>
        <div className="enc-botones">
          <button type="button" className="mini" id="enc-editar" onClick={() => onEditar(e, r.length)}>
            Editar
          </button>
          {e.estado !== 'abierta' && (
            <button type="button" className="mini solid" id="enc-abrir" disabled={ocupado} onClick={() => cambiarEstado('abierta')}>
              {e.estado === 'borrador' ? 'Abrir encuesta' : 'Abrir otra vez'}
            </button>
          )}
          {e.estado === 'abierta' && (
            <button type="button" className="mini" id="enc-cerrar" disabled={ocupado} onClick={() => cambiarEstado('cerrada')}>
              Cerrar encuesta
            </button>
          )}
          {!borrar ? (
            <button type="button" className="mini enc-peligro" onClick={() => setBorrar(true)}>
              Borrar
            </button>
          ) : (
            <span className="enc-seguro">
              ¿Borrar la encuesta y todas sus respuestas?
              <button type="button" className="mini enc-peligro" id="enc-borrar-si" disabled={ocupado} onClick={quitar}>
                Sí, borrar
              </button>
              <button type="button" className="mini" onClick={() => setBorrar(false)}>
                No
              </button>
            </span>
          )}
        </div>
        {e.estado === 'abierta' && est.k === 'cerrada' && <p className="hint">Ya pasó la fecha límite. Para recibir más respuestas, edítala y cambia la fecha.</p>}
      </div>

      {imp === 'qr' && (
        <div className="enc-hoja-qr" aria-hidden="true">
          <h2>{e.titulo}</h2>
          {e.intro && <p>{e.intro}</p>}
          <Qr texto={link} tam={420} />
          <p className="enc-hoja-pie">Escanea el código con la cámara de tu celular y responde.{e.cierra ? ` Hasta el ${fechaBonita(e.cierra)}.` : ''}</p>
        </div>
      )}
    </div>
  );
}
