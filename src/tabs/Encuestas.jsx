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
  COLORES,
  ENC_MAX_ITEMS,
  ENC_MAX_OPCIONES,
  ENC_MAX_FILAS,
  nuevaPregunta,
  nuevoTitulo,
  nuevaSeccion,
  cambiarTipo,
  duplicarPregunta,
  nombreTipo,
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
  excelResultados,
  valorTexto,
  etiquetaCategoria,
  encNormalizar,
  encEsPregunta,
  encConOpciones,
  encPuntaje
} from '../lib/encuestas.js';
import { Formulario } from '../components/EncuestaPublica.jsx';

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

const hoyLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export default function Encuestas({ con, personal, nube, avisar }) {
  const [vista, setVista] = useState('lista');
  const [lista, setLista] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [editando, setEditando] = useState(null);
  const [abierta, setAbierta] = useState(null);
  const [borrando, setBorrando] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const viejo = nube && nube.estado === 'ok' && nube.version > 0 && nube.version < 10;

  const falla = (err, otro) => {
    if (err && err.codigo === 'sesion') {
      borrarSesion();
      return;
    }
    if (err && err.message === 'Acción desconocida.') return setError('Falta actualizar el código de Google a la versión 10 para usar encuestas. Los pasos están en el README.');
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
    setAbierta(null);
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
        version={nube && nube.estado === 'ok' ? nube.version : 0}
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
            return err && err.message === 'Acción desconocida.' ? 'Falta actualizar el código de Google a la versión 10.' : (err && err.message) || 'No se pudo guardar. Revisa tu internet.';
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
          setEditando({ ...encNormalizar(e), respuestas: n });
          setVista('editar');
        }}
        onCopiar={(e) => {
          const c = JSON.parse(JSON.stringify(encNormalizar(e)));
          delete c.id;
          delete c.creada;
          delete c.abierta;
          setEditando({ ...c, titulo: `Copia de ${e.titulo}`.slice(0, 150), estado: 'borrador', respuestas: 0 });
          setAbierta(null);
          setVista('editar');
          window.scrollTo({ top: 0 });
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
      {viejo && <div className="alert warn">Para usar las encuestas nuevas falta actualizar el código de Google a la versión 10. Los pasos están en el README.</div>}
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

function ListaTextos({ valores, onCambiar, max, etiqueta, nuevo, marcador = 'radio' }) {
  return (
    <div className="enc-opciones">
      {valores.map((o, j) => (
        <div className="enc-opcion" key={j}>
          {marcador && (
            <span className={marcador === 'radio' ? 'enc-radio' : marcador === 'check' ? 'enc-check' : 'enc-num-op'} aria-hidden="true">
              {marcador === 'num' ? j + 1 : null}
            </span>
          )}
          <input type="text" maxLength={150} value={o} onChange={(ev) => onCambiar(valores.map((x, k) => (k === j ? ev.target.value : x)))} placeholder={`${etiqueta} ${j + 1}`} aria-label={`${etiqueta} ${j + 1}`} />
          <button type="button" className="enc-mini-b" onClick={() => j > 0 && onCambiar(valores.map((x, k) => (k === j - 1 ? valores[j] : k === j ? valores[j - 1] : x)))} disabled={j === 0} aria-label="Subir">
            ↑
          </button>
          <button type="button" className="enc-mini-b" onClick={() => onCambiar(valores.filter((_, k) => k !== j))} disabled={valores.length <= 1} aria-label={`Quitar ${etiqueta.toLowerCase()}`}>
            ✕
          </button>
        </div>
      ))}
      {valores.length < max && (
        <button type="button" className="enc-link" onClick={() => onCambiar([...valores, `${nuevo} ${valores.length + 1}`])}>
          + Agregar {etiqueta.toLowerCase()}
        </button>
      )}
    </div>
  );
}

function destinosDe(items) {
  const secs = items.filter((p) => p.tipo === 'seccion');
  return [{ v: '', n: 'Continuar con la siguiente sección' }, ...secs.map((s, i) => ({ v: s.id, n: `Ir a la sección ${i + 2}${s.texto ? `: ${s.texto.slice(0, 40)}` : ''}` })), { v: 'enviar', n: 'Enviar el formulario' }];
}

function EditorPregunta({ p, n, total, cambiar, quiz, destinos, onDuplicar, onQuitar, onMover }) {
  const set = (c) => cambiar({ ...p, ...c });
  const [verAyuda, setVerAyuda] = useState(!!p.ayuda);
  const [verIr, setVerIr] = useState(!!p.ir);
  const conOps = encConOpciones(p.tipo);
  const val = p.valida || { t: '' };
  return (
    <div className="enc-p-ed">
      <div className="enc-p-fila">
        <textarea className="enc-p-texto" rows={1} maxLength={300} value={p.texto} onChange={(ev) => set({ texto: ev.target.value.replace(/\n/g, ' ') })} placeholder="Escribe la pregunta" aria-label={`Pregunta ${n}`} />
        <select value={p.tipo} aria-label="Tipo de pregunta" className="enc-p-tipo" onChange={(ev) => cambiar(cambiarTipo(p, ev.target.value))}>
          {TIPOS_PREGUNTA.map((t) => (
            <option key={t.k} value={t.k}>
              {t.i} {t.n}
            </option>
          ))}
        </select>
      </div>
      {verAyuda ? <textarea className="enc-p-ayuda" rows={2} maxLength={1000} value={p.ayuda || ''} onChange={(ev) => set({ ayuda: ev.target.value })} placeholder="Descripción o ayuda (opcional)" aria-label="Descripción de la pregunta" /> : null}

      {conOps && (
        <>
          <ListaTextos valores={p.opciones} onCambiar={(opciones) => set({ opciones })} max={ENC_MAX_OPCIONES} etiqueta="Opción" nuevo="Opción" marcador={p.tipo === 'una' ? 'radio' : p.tipo === 'varias' ? 'check' : 'num'} />
          {(p.tipo === 'una' || p.tipo === 'varias') && (
            <label className="enc-chk">
              <input type="checkbox" checked={!!p.otro} onChange={(ev) => set({ otro: ev.target.checked })} /> Agregar “Otro” para que escriban su propia respuesta
            </label>
          )}
        </>
      )}
      {p.tipo === 'sino' && <p className="hint">Opciones: Sí / No</p>}

      {p.tipo === 'varias' && (
        <div className="enc-fila-cfg">
          <span>Pueden escoger:</span>
          <label>
            mínimo{' '}
            <select value={p.minSel || 0} onChange={(ev) => set({ minSel: +ev.target.value })}>
              {Array.from({ length: (p.opciones || []).length + 1 }, (_, i) => (
                <option key={i} value={i}>
                  {i || '—'}
                </option>
              ))}
            </select>
          </label>
          <label>
            máximo{' '}
            <select value={p.maxSel || 0} onChange={(ev) => set({ maxSel: +ev.target.value })}>
              {Array.from({ length: (p.opciones || []).length + (p.otro ? 2 : 1) }, (_, i) => (
                <option key={i} value={i}>
                  {i || '—'}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {p.tipo === 'escala' && (
        <div className="enc-escala-cfg">
          <label>
            Desde{' '}
            <select value={p.escala.de} onChange={(ev) => set({ escala: { ...p.escala, de: +ev.target.value, caras: p.escala.caras && +ev.target.value === 1 && p.escala.a === 5 } })}>
              <option value={0}>0</option>
              <option value={1}>1</option>
            </select>
          </label>
          <label>
            hasta{' '}
            <select value={p.escala.a} onChange={(ev) => set({ escala: { ...p.escala, a: +ev.target.value, caras: p.escala.caras && p.escala.de === 1 && +ev.target.value === 5 } })}>
              {[2, 3, 4, 5, 6, 7, 8, 9, 10].map((x) => (
                <option key={x} value={x}>
                  {x}
                </option>
              ))}
            </select>
          </label>
          <input type="text" maxLength={40} value={p.escala.izq || ''} onChange={(ev) => set({ escala: { ...p.escala, izq: ev.target.value } })} placeholder={`Texto para ${p.escala.de} (opcional)`} aria-label="Texto del número más bajo" />
          <input type="text" maxLength={40} value={p.escala.der || ''} onChange={(ev) => set({ escala: { ...p.escala, der: ev.target.value } })} placeholder={`Texto para ${p.escala.a} (opcional)`} aria-label="Texto del número más alto" />
          {p.escala.de === 1 && p.escala.a === 5 && (
            <label className="enc-chk">
              <input type="checkbox" checked={!!p.escala.caras} onChange={(ev) => set({ escala: { ...p.escala, caras: ev.target.checked } })} /> Con caritas {CARITAS.join(' ')}
            </label>
          )}
        </div>
      )}

      {p.tipo === 'estrellas' && (
        <label className="enc-fila-cfg">
          Número de estrellas{' '}
          <select value={p.estrellas || 5} onChange={(ev) => set({ estrellas: +ev.target.value })}>
            {[3, 4, 5, 6, 7, 8, 9, 10].map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
          <span className="enc-estrellas-mini">{'★'.repeat(p.estrellas || 5)}</span>
        </label>
      )}

      {(p.tipo === 'cuadricula' || p.tipo === 'cuadricula_varias') && (
        <div className="enc-cuad-cfg">
          <div>
            <b>Filas</b>
            <ListaTextos valores={p.filas} onCambiar={(filas) => set({ filas })} max={ENC_MAX_FILAS} etiqueta="Fila" nuevo="Fila" marcador="num" />
          </div>
          <div>
            <b>Columnas</b>
            <ListaTextos valores={p.columnas} onCambiar={(columnas) => set({ columnas })} max={ENC_MAX_FILAS} etiqueta="Columna" nuevo="Columna" marcador={p.tipo === 'cuadricula' ? 'radio' : 'check'} />
          </div>
        </div>
      )}

      {p.tipo === 'corta' && (
        <div className="enc-fila-cfg">
          <label>
            Validar respuesta{' '}
            <select value={val.t || ''} onChange={(ev) => set({ valida: ev.target.value ? { t: ev.target.value } : undefined })}>
              <option value="">No</option>
              <option value="numero">Que sea un número</option>
              <option value="email">Que sea un correo</option>
              <option value="largo">Cantidad de letras</option>
            </select>
          </label>
          {(val.t === 'numero' || val.t === 'largo') && (
            <>
              <input type="number" className="enc-num-in" value={val.min ?? ''} onChange={(ev) => set({ valida: { ...val, min: ev.target.value === '' ? undefined : +ev.target.value } })} placeholder="mínimo" aria-label="Mínimo" />
              <input type="number" className="enc-num-in" value={val.max ?? ''} onChange={(ev) => set({ valida: { ...val, max: ev.target.value === '' ? undefined : +ev.target.value } })} placeholder="máximo" aria-label="Máximo" />
            </>
          )}
          {val.t && <input type="text" maxLength={120} value={val.msg || ''} onChange={(ev) => set({ valida: { ...val, msg: ev.target.value } })} placeholder="Mensaje si se equivocan (opcional)" aria-label="Mensaje de error" />}
        </div>
      )}
      {(p.tipo === 'fecha' || p.tipo === 'hora') && <p className="hint">{p.tipo === 'fecha' ? 'Escogen una fecha del calendario.' : 'Escogen una hora.'}</p>}

      {(p.tipo === 'una' || p.tipo === 'lista') && destinos.length > 2 && verIr && (
        <div className="enc-ir">
          <b>Ir a una sección según la respuesta</b>
          {p.opciones.map((o) => (
            <label key={o} className="enc-ir-fila">
              <span>{o || '(opción vacía)'}</span>
              <select value={(p.ir && p.ir[o]) || ''} onChange={(ev) => set({ ir: { ...(p.ir || {}), [o]: ev.target.value } })}>
                {destinos.map((d) => (
                  <option key={d.v} value={d.v}>
                    {d.n}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      )}

      {quiz && ['una', 'lista', 'sino', 'varias', 'corta'].includes(p.tipo) && (
        <div className="enc-quiz-cfg">
          <label>
            Puntos <input type="number" min={0} max={100} className="enc-num-in" value={p.puntos || 0} onChange={(ev) => set({ puntos: Math.max(0, Math.min(100, Math.round(+ev.target.value || 0))) })} aria-label="Puntos" />
          </label>
          {(p.tipo === 'una' || p.tipo === 'lista' || p.tipo === 'sino') && (
            <label>
              Respuesta correcta{' '}
              <select value={p.correcta || ''} onChange={(ev) => set({ correcta: ev.target.value || undefined })}>
                <option value="">—</option>
                {p.opciones.filter(Boolean).map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </label>
          )}
          {p.tipo === 'varias' && (
            <div className="enc-correctas">
              <span>Respuestas correctas:</span>
              {p.opciones.filter(Boolean).map((o) => {
                const l = Array.isArray(p.correcta) ? p.correcta : [];
                return (
                  <label key={o} className="enc-chk">
                    <input type="checkbox" checked={l.includes(o)} onChange={(ev) => set({ correcta: ev.target.checked ? [...l, o] : l.filter((x) => x !== o) })} /> {o}
                  </label>
                );
              })}
            </div>
          )}
          {p.tipo === 'corta' && (
            <input
              type="text"
              value={Array.isArray(p.correcta) ? p.correcta.join(', ') : ''}
              onChange={(ev) =>
                set({
                  correcta: ev.target.value
                    .split(',')
                    .map((x) => x.trim())
                    .filter(Boolean)
                })
              }
              placeholder="Respuestas aceptadas, separadas por coma"
              aria-label="Respuestas correctas"
            />
          )}
        </div>
      )}

      <div className="enc-p-pie">
        <span className="enc-p-mas">
          <button type="button" className="enc-link" onClick={() => setVerAyuda(!verAyuda)}>
            {verAyuda ? 'Quitar descripción' : '+ Descripción'}
          </button>
          {conOps && (
            <label className="enc-chk">
              <input type="checkbox" checked={!!p.mezclar} onChange={(ev) => set({ mezclar: ev.target.checked })} /> Mezclar opciones
            </label>
          )}
          {(p.tipo === 'una' || p.tipo === 'lista') && destinos.length > 2 && (
            <label className="enc-chk">
              <input
                type="checkbox"
                checked={verIr}
                onChange={(ev) => {
                  setVerIr(ev.target.checked);
                  if (!ev.target.checked) set({ ir: undefined });
                }}
              />{' '}
              Ir a sección según respuesta
            </label>
          )}
        </span>
        <span className="enc-p-acc">
          <button type="button" className="enc-mini-b" onClick={() => onMover(-1)} disabled={n === 1 && total === 1} aria-label="Subir">
            ↑
          </button>
          <button type="button" className="enc-mini-b" onClick={() => onMover(1)} aria-label="Bajar">
            ↓
          </button>
          <button type="button" className="enc-mini-b" onClick={onDuplicar} aria-label="Duplicar pregunta" title="Duplicar">
            ⧉
          </button>
          <button type="button" className="enc-mini-b enc-peligro" onClick={onQuitar} aria-label="Borrar pregunta" title="Borrar">
            🗑
          </button>
          <label className="enc-switch">
            <input type="checkbox" checked={!!p.obligatoria} onChange={(ev) => set({ obligatoria: ev.target.checked })} />
            <span>Obligatoria</span>
          </label>
        </span>
      </div>
    </div>
  );
}

function Editor({ inicial, personal, version = 0, onCancelar, onGuardar }) {
  const [e, setE] = useState(() => ({ ...inicial, ajustes: { editar: true, progreso: false, mezclar: false, confirmacion: '', color: '', cuestionario: false, verPuntaje: true, verRespuestas: false, tituloRespuestas: '', irPrimera: '', ...(inicial.ajustes || {}) } }));
  const [errores, setErrores] = useState([]);
  const [guardando, setGuardando] = useState(false);
  const [tab, setTab] = useState('preguntas');
  const [activo, setActivo] = useState(() => ((inicial.preguntas || [])[0] || {}).id || '');
  const [previa, setPrevia] = useState(null);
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
  const ajuste = (k, v) => setE((x) => ({ ...x, ajustes: { ...x.ajustes, [k]: v } }));
  const items = e.preguntas;
  const ponerItem = (i, nuevo) => setE((x) => ({ ...x, preguntas: x.preguntas.map((p, j) => (j === i ? nuevo : p)) }));
  const mover = (i, d) =>
    setE((x) => {
      const l = [...x.preguntas];
      const j = i + d;
      if (j < 0 || j >= l.length) return x;
      [l[i], l[j]] = [l[j], l[i]];
      return { ...x, preguntas: l };
    });
  const quitar = (i) => {
    setE((x) => ({ ...x, preguntas: x.preguntas.filter((_, j) => j !== i) }));
    const sig = items[i + 1] || items[i - 1];
    setActivo(sig ? sig.id : '');
  };
  const insertar = (nuevo) => {
    const i = items.findIndex((p) => p.id === activo);
    const pos = i < 0 ? items.length : i + 1;
    setE((x) => ({ ...x, preguntas: [...x.preguntas.slice(0, pos), nuevo, ...x.preguntas.slice(pos)] }));
    setActivo(nuevo.id);
    setTimeout(() => {
      const el = document.querySelector(`[data-item="${nuevo.id}"]`);
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const t = el && el.querySelector('textarea, input[type=text]');
      if (t) t.focus();
    }, 50);
  };
  const enLista = (id) => e.personas.some((p) => p.id === id);
  const tocarPersona = (p) => cambiar('personas', enLista(p.id) ? e.personas.filter((x) => x.id !== p.id) : [...e.personas, p].sort((a, b) => a.n.localeCompare(b.n, 'es')));
  const destinos = destinosDe(items);
  const hayItems = items.length < ENC_MAX_ITEMS;

  const enviar = async (estado) => {
    const pr = problemasEncuesta(e);
    if (!e.anonima && !e.personas.length) pr.push('Escoge al menos una persona que pueda responder (en Configuración).');
    setErrores(pr);
    if (pr.length) return;
    setGuardando(true);
    const msg = await onGuardar(e, estado);
    setGuardando(false);
    if (msg) setErrores([msg]);
  };

  const verPrevia = () => {
    const pr = problemasEncuesta(e);
    if (pr.length) {
      setErrores(pr);
      return;
    }
    setErrores([]);
    setPrevia({ ...paraGuardar({ ...e, estado: 'abierta' }), id: e.id || 'evistaprevia1' });
  };

  const yaAbierta = inicial.id && inicial.estado === 'abierta';
  let numPregunta = 0;
  let numSeccion = 1;
  const primeraSeccion = items.findIndex((p) => p.tipo === 'seccion');

  if (previa)
    return (
      <div className="enc-previa" id="enc-previa">
        <Formulario encuesta={previa} previa onCerrar={() => setPrevia(null)} />
      </div>
    );

  return (
    <div className="enc enc-editor" id="enc-editor" style={e.ajustes.color ? { '--enc-color': e.ajustes.color } : undefined}>
      <div className="enc-cab-ed">
        <h3>{inicial.id ? 'Editar encuesta' : 'Nueva encuesta'}</h3>
        <span className="enc-botones">
          <button type="button" className="mini" id="enc-e-previa" onClick={verPrevia}>
            👁 Vista previa
          </button>
          <button type="button" className="mini" onClick={onCancelar}>
            Cancelar
          </button>
        </span>
      </div>
      {inicial.respuestas > 0 && (
        <div className="alert warn">
          Esta encuesta ya tiene {inicial.respuestas} {inicial.respuestas === 1 ? 'respuesta' : 'respuestas'}. Si cambias o quitas opciones, las respuestas a esas opciones ya no se cuentan.
        </div>
      )}

      <div className="enc-caja enc-cabecera">
        <input id="enc-e-titulo" className="enc-e-titulo" type="text" maxLength={150} value={e.titulo} onChange={(ev) => cambiar('titulo', ev.target.value)} placeholder="Título de la encuesta" aria-label="Título" />
        <textarea id="enc-e-intro" rows={2} maxLength={2000} value={e.intro} onChange={(ev) => cambiar('intro', ev.target.value)} placeholder="Descripción (opcional)" aria-label="Descripción" />
      </div>

      <div className="seg enc-tabs" role="tablist" aria-label="Partes del editor">
        <button type="button" role="tab" id="enc-tab-preguntas" aria-selected={tab === 'preguntas'} aria-pressed={tab === 'preguntas'} onClick={() => setTab('preguntas')}>
          Preguntas
        </button>
        <button type="button" role="tab" id="enc-tab-config" aria-selected={tab === 'config'} aria-pressed={tab === 'config'} onClick={() => setTab('config')}>
          Configuración
        </button>
      </div>

      {tab === 'config' && (
        <div className="enc-config" id="enc-config">
          <div className="enc-caja">
            <h4>¿Quién responde?</h4>
            <div className="seg" role="group" aria-label="Tipo de encuesta">
              <button type="button" id="enc-e-nombre" aria-pressed={!e.anonima} onClick={() => cambiar('anonima', false)}>
                Con nombre
              </button>
              <button type="button" id="enc-e-anonima" aria-pressed={e.anonima} onClick={() => cambiar('anonima', true)}>
                Anónima
              </button>
            </div>
            <p className="hint">{e.anonima ? 'No se guarda quién respondió.' : 'Cada persona escoge su nombre de una lista. Una respuesta por persona y puedes ver quién falta.'}</p>
            {!e.anonima && (
              <>
                <label className="enc-chk">
                  <input type="checkbox" id="enc-e-editar" checked={e.ajustes.editar} onChange={(ev) => ajuste('editar', ev.target.checked)} /> Pueden cambiar su respuesta después de enviarla
                </label>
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
              </>
            )}
          </div>

          <div className="enc-caja">
            <h4>Fecha límite</h4>
            <label className="enc-campo enc-corto">
              <input id="enc-e-cierra" type="date" value={e.cierra} onChange={(ev) => cambiar('cierra', ev.target.value)} aria-label="Fecha límite" />
            </label>
            <p className="hint">Opcional. Después de ese día ya no se puede responder.</p>
          </div>

          <div className="enc-caja">
            <h4>Presentación</h4>
            <label className="enc-chk">
              <input type="checkbox" id="enc-e-progreso" checked={e.ajustes.progreso} onChange={(ev) => ajuste('progreso', ev.target.checked)} /> Mostrar barra de avance (si hay secciones)
            </label>
            <label className="enc-chk">
              <input type="checkbox" checked={e.ajustes.mezclar} onChange={(ev) => ajuste('mezclar', ev.target.checked)} /> Mezclar el orden de las preguntas
            </label>
            <label className="enc-campo">
              <span>Mensaje al terminar</span>
              <textarea id="enc-e-confirmacion" rows={2} maxLength={500} value={e.ajustes.confirmacion} onChange={(ev) => ajuste('confirmacion', ev.target.value)} placeholder="Tu respuesta quedó guardada." />
            </label>
            <label className="enc-chk">
              <input type="checkbox" id="enc-e-verresp" checked={e.ajustes.verRespuestas} onChange={(ev) => ajuste('verRespuestas', ev.target.checked)} /> Al terminar, mostrarle lo que escogió
            </label>
            {e.ajustes.verRespuestas && (
              <>
                <label className="enc-campo">
                  <span>Título de lo que escogió</span>
                  <input type="text" id="enc-e-tituloresp" maxLength={60} value={e.ajustes.tituloRespuestas} onChange={(ev) => ajuste('tituloRespuestas', ev.target.value)} placeholder="Tus respuestas" />
                </label>
                <p className="hint">Por ejemplo “Tu plato”. Al enviar, cada persona ve sus respuestas debajo de este título.</p>
                {version > 0 && version < 12 && <div className="alert warn">Falta actualizar el código de Google a la versión 12 para que esta opción se guarde. Los pasos están en el README.</div>}
              </>
            )}
            <div className="enc-campo">
              <span>Color</span>
              <div className="enc-colores">
                {COLORES.map((c) => (
                  <button key={c.k || 'normal'} type="button" className="enc-color" aria-pressed={e.ajustes.color === c.k} title={c.n} aria-label={c.n} style={{ background: c.k || '#a8742a' }} onClick={() => ajuste('color', c.k)} />
                ))}
              </div>
            </div>
          </div>

          <div className="enc-caja">
            <h4>Cuestionario</h4>
            <label className="enc-chk">
              <input type="checkbox" id="enc-e-quiz" checked={e.ajustes.cuestionario} onChange={(ev) => ajuste('cuestionario', ev.target.checked)} /> Convertir en cuestionario (con puntos y respuestas correctas)
            </label>
            {e.ajustes.cuestionario && (
              <>
                <label className="enc-chk">
                  <input type="checkbox" checked={e.ajustes.verPuntaje} onChange={(ev) => ajuste('verPuntaje', ev.target.checked)} /> Mostrar el puntaje al terminar
                </label>
                <p className="hint">En cada pregunta de opción, casillas, desplegable, sí/no o respuesta corta vas a poder poner los puntos y la respuesta correcta.</p>
              </>
            )}
          </div>
        </div>
      )}

      {tab === 'preguntas' && (
        <div className="enc-items" id="enc-items">
          {items.map((p, i) => {
            const esActivo = p.id === activo;
            if (p.tipo === 'seccion') numSeccion++;
            const num = encEsPregunta(p) ? ++numPregunta : 0;
            const antesDePrimera = i === primeraSeccion && (
              <div className="enc-ir-primera" key={`ir-${p.id}`}>
                <span>Después de la sección 1</span>
                <select value={e.ajustes.irPrimera || ''} onChange={(ev) => ajuste('irPrimera', ev.target.value)} aria-label="Después de la sección 1">
                  {destinos.map((d) => (
                    <option key={d.v} value={d.v}>
                      {d.n}
                    </option>
                  ))}
                </select>
              </div>
            );
            return (
              <div key={p.id} className="enc-item-wrap">
                {antesDePrimera}
                <div className={`enc-caja enc-p${esActivo ? ' activo' : ''}${p.tipo === 'seccion' ? ' es-seccion' : ''}${p.tipo === 'titulo' ? ' es-titulo' : ''}`} data-item={p.id} data-i={i} onClick={() => !esActivo && setActivo(p.id)}>
                  {p.tipo === 'seccion' && <span className="enc-sec-tag">Sección {numSeccion}</span>}
                  {!esActivo ? (
                    <div className="enc-p-resumen">
                      {num > 0 && <span className="enc-num">{num}</span>}
                      <span className="enc-p-r-t">
                        <b>
                          {p.texto || (p.tipo === 'seccion' ? 'Sección sin título' : p.tipo === 'titulo' ? 'Título y descripción' : 'Pregunta sin texto')}
                          {p.obligatoria && <span className="enc-req"> *</span>}
                        </b>
                        <span className="hint">
                          {encEsPregunta(p) ? nombreTipo(p.tipo) : p.tipo === 'titulo' ? 'Título y descripción' : 'Divide la encuesta en partes'}
                          {encConOpciones(p.tipo) ? ` · ${p.opciones.filter(Boolean).slice(0, 4).join(', ')}${p.opciones.length > 4 ? '…' : ''}` : ''}
                        </span>
                      </span>
                      <span className="enc-editar-tag">Editar</span>
                    </div>
                  ) : p.tipo === 'titulo' || p.tipo === 'seccion' ? (
                    <div className="enc-p-ed">
                      <input
                        type="text"
                        className="enc-p-texto"
                        maxLength={300}
                        value={p.texto}
                        onChange={(ev) => ponerItem(i, { ...p, texto: ev.target.value })}
                        placeholder={p.tipo === 'seccion' ? 'Título de la sección (opcional)' : 'Título'}
                        aria-label="Título"
                      />
                      <textarea className="enc-p-ayuda" rows={2} maxLength={1000} value={p.ayuda || ''} onChange={(ev) => ponerItem(i, { ...p, ayuda: ev.target.value })} placeholder="Descripción (opcional)" aria-label="Descripción" />
                      {p.tipo === 'seccion' && (
                        <label className="enc-fila-cfg">
                          Después de esta sección{' '}
                          <select value={p.ir || ''} onChange={(ev) => ponerItem(i, { ...p, ir: ev.target.value })}>
                            {destinos
                              .filter((d) => d.v !== p.id)
                              .map((d) => (
                                <option key={d.v} value={d.v}>
                                  {d.n}
                                </option>
                              ))}
                          </select>
                        </label>
                      )}
                      <div className="enc-p-pie">
                        <span />
                        <span className="enc-p-acc">
                          <button type="button" className="enc-mini-b" onClick={() => mover(i, -1)} disabled={i === 0} aria-label="Subir">
                            ↑
                          </button>
                          <button type="button" className="enc-mini-b" onClick={() => mover(i, 1)} disabled={i === items.length - 1} aria-label="Bajar">
                            ↓
                          </button>
                          <button type="button" className="enc-mini-b enc-peligro" onClick={() => quitar(i)} aria-label="Borrar" title="Borrar">
                            🗑
                          </button>
                        </span>
                      </div>
                    </div>
                  ) : (
                    <EditorPregunta
                      p={p}
                      n={num}
                      total={items.length}
                      quiz={e.ajustes.cuestionario}
                      destinos={destinos}
                      cambiar={(nuevo) => ponerItem(i, nuevo)}
                      onDuplicar={() => {
                        if (!hayItems) return;
                        const c = duplicarPregunta(p);
                        setE((x) => ({ ...x, preguntas: [...x.preguntas.slice(0, i + 1), c, ...x.preguntas.slice(i + 1)] }));
                        setActivo(c.id);
                      }}
                      onQuitar={() => (items.filter(encEsPregunta).length > 1 ? quitar(i) : setErrores(['La encuesta necesita al menos una pregunta.']))}
                      onMover={(d) => mover(i, d)}
                    />
                  )}
                </div>
              </div>
            );
          })}
          {hayItems && (
            <div className="enc-agregar" id="enc-agregar">
              <button type="button" className="dl ghost" id="enc-e-mas" onClick={() => insertar(nuevaPregunta('una'))}>
                + Pregunta
              </button>
              <button type="button" className="dl ghost" id="enc-e-titulo-b" onClick={() => insertar(nuevoTitulo())}>
                + Título y descripción
              </button>
              <button type="button" className="dl ghost" id="enc-e-seccion" onClick={() => insertar(nuevaSeccion())}>
                + Sección
              </button>
            </div>
          )}
        </div>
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

function ResumenPregunta({ x, i, e }) {
  const p = x.p;
  return (
    <div className="enc-caja enc-rp" data-p={p.id}>
      <h4>
        <span className="enc-num">{i + 1}</span> {p.texto}
      </h4>
      <p className="hint">
        {x.total} {x.total === 1 ? 'respuesta' : 'respuestas'}
        {x.promedio != null
          ? ` · promedio ${x.promedio} de ${p.tipo === 'estrellas' ? p.estrellas || 5 : p.escala.a}${p.tipo === 'escala' && p.escala.caras ? ` ${CARITAS[Math.round(x.promedio) - 1] || ''}` : p.tipo === 'estrellas' ? ' ★' : ''}`
          : ''}
        {p.tipo === 'varias' ? ' · podían escoger varias' : ''}
        {x.aciertos != null ? ` · ${x.aciertos} ${x.aciertos === 1 ? 'respondió' : 'respondieron'} bien` : ''}
      </p>
      {x.opciones.length > 0 && (
        <ul className="enc-barras">
          {x.opciones.map((o) => (
            <li key={o.o} className={`${x.ganadoras.includes(o.o) ? 'gana' : ''}${p.correcta !== undefined && (Array.isArray(p.correcta) ? p.correcta.includes(o.o) : p.correcta === o.o) ? ' correcta' : ''}`}>
              <span className="enc-b-n">{etiquetaCategoria(p, o.o)}</span>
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
      {x.otros.length > 0 && (
        <ul className="enc-textos">
          {x.otros.map((t, j) => (
            <li key={j}>
              <i>Otro: </i>
              {!e.anonima && <b>{nombreDe(e, t.persona)}: </b>}
              {t.t}
            </li>
          ))}
        </ul>
      )}
      {x.filas.length > 0 && (
        <div className="ct-tabla">
          <table className="enc-tabla-cuad">
            <thead>
              <tr>
                <th />
                {p.columnas.map((c) => (
                  <th key={c}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {x.filas.map((f) => (
                <tr key={f.f}>
                  <th>{f.f}</th>
                  {f.cols.map((c) => (
                    <td key={c.c} className={c.n && c.n === f.max ? 'gana' : ''}>
                      {c.n}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {['corta', 'parrafo', 'fecha', 'hora'].includes(p.tipo) &&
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
          <p className="hint">Nadie respondió todavía.</p>
        ))}
    </div>
  );
}

function Resultados({ con, inicial, avisar, falla, onVolver, onEditar, onEstado, onBorrada, onCopiar }) {
  const [e, setE] = useState(() => encNormalizar(inicial));
  const [resp, setResp] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [imp, setImp] = useState('');
  const [tab, setTab] = useState('resumen');
  const [indice, setIndice] = useState(0);
  const linkRef = useRef(null);

  const cargar = async () => {
    setCargando(true);
    setError('');
    try {
      const r = await llamar(con.url, { accion: 'resultados', token: con.token, id: inicial.id });
      setE(encNormalizar(r.encuesta));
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
  const quiz = e.ajustes && e.ajustes.cuestionario;
  const puntajes = useMemo(() => (quiz ? r.map((x) => encPuntaje(e, x.respuestas)) : []), [e, resp]);
  const promedioPts = puntajes.length ? Math.round((puntajes.reduce((a, b) => a + b.puntos, 0) / puntajes.length) * 10) / 10 : null;
  const totalPts = puntajes.length ? puntajes[0].total : 0;
  const actual = r[Math.min(indice, r.length - 1)];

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
      setE(encNormalizar({ ...g, abierta: estado === 'abierta' && (!g.cierra || g.cierra >= hoyLocal()) }));
    } catch (err) {
      if (err && err.codigo === 'sesion') return falla(err);
      setError((err && err.message) || 'No se pudo cambiar.');
    } finally {
      setOcupado(false);
    }
  };

  const accion = async (datos, despues) => {
    setOcupado(true);
    try {
      await llamar(con.url, { ...datos, token: con.token });
      await despues();
    } catch (err) {
      if (err && err.codigo === 'sesion') return falla(err);
      setError(err && err.message === 'Acción desconocida.' ? 'Falta actualizar el código de Google a la versión 10.' : (err && err.message) || 'No se pudo. Revisa tu internet.');
    } finally {
      setOcupado(false);
      setConfirmar('');
    }
  };

  const excel = async () => {
    const bytes = await excelResultados(e, r, JSZip);
    descargar(new Blob([bytes], { type: XLSX }), `${nombreSeguro(`Encuesta ${e.titulo}`)}.xlsx`, XLSX);
  };

  const Confirmar = ({ k, texto, si, onSi }) =>
    confirmar === k ? (
      <span className="enc-seguro">
        {texto}
        <button type="button" className="mini enc-peligro" id={`enc-${k}-si`} disabled={ocupado} onClick={onSi}>
          {si}
        </button>
        <button type="button" className="mini" onClick={() => setConfirmar('')}>
          No
        </button>
      </span>
    ) : null;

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
            {quiz ? ' · Cuestionario' : ''}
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
        {quiz && promedioPts != null && (
          <div>
            <b id="enc-r-promedio">
              {promedioPts} / {totalPts}
            </b>
            <span>puntaje promedio</span>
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

      {resp && r.length > 0 && (
        <div className="seg enc-tabs enc-no-imp" role="tablist" aria-label="Ver respuestas">
          <button type="button" role="tab" id="enc-tab-resumen" aria-selected={tab === 'resumen'} aria-pressed={tab === 'resumen'} onClick={() => setTab('resumen')}>
            Resumen
          </button>
          <button type="button" role="tab" id="enc-tab-individual" aria-selected={tab === 'individual'} aria-pressed={tab === 'individual'} onClick={() => setTab('individual')}>
            Una por una
          </button>
          <button type="button" role="tab" id="enc-tab-todas" aria-selected={tab === 'todas'} aria-pressed={tab === 'todas'} onClick={() => setTab('todas')}>
            Todas juntas
          </button>
        </div>
      )}

      {resp && tab === 'todas' && r.length > 0 && (
        <div className="ct-tabla enc-todas" id="enc-todas">
          <table>
            <thead>
              <tr>
                {!e.anonima && <th>Persona</th>}
                {e.preguntas.filter(encEsPregunta).map((p) => (
                  <th key={p.id}>{p.texto}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(e.anonima ? r : [...r].sort((a, b) => nombreDe(e, a.persona).localeCompare(nombreDe(e, b.persona), 'es'))).map((x, j) => (
                <tr key={j}>
                  {!e.anonima && <th scope="row">{nombreDe(e, x.persona)}</th>}
                  {e.preguntas.filter(encEsPregunta).map((p) => (
                    <td key={p.id}>{valorTexto(p, x.respuestas[p.id]) || '–'}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {resp && (tab === 'resumen' || imp) && res.map((x, i) => <ResumenPregunta key={x.p.id} x={x} i={i} e={e} />)}

      {resp && tab === 'individual' && !imp && actual && (
        <div className="enc-caja enc-indiv" id="enc-indiv">
          <div className="enc-indiv-nav">
            <button type="button" className="mini" onClick={() => setIndice(Math.max(0, indice - 1))} disabled={indice === 0} aria-label="Anterior">
              ←
            </button>
            {e.anonima ? (
              <span id="enc-indiv-n">
                Respuesta {Math.min(indice, r.length - 1) + 1} de {r.length}
              </span>
            ) : (
              <select value={Math.min(indice, r.length - 1)} onChange={(ev) => setIndice(+ev.target.value)} aria-label="Escoger respuesta" id="enc-indiv-sel">
                {r.map((x, j) => (
                  <option key={j} value={j}>
                    {nombreDe(e, x.persona)}
                  </option>
                ))}
              </select>
            )}
            <button type="button" className="mini" onClick={() => setIndice(Math.min(r.length - 1, indice + 1))} disabled={indice >= r.length - 1} aria-label="Siguiente">
              →
            </button>
          </div>
          <p className="hint">
            {fechaHora(actual.fecha)}
            {quiz && puntajes[Math.min(indice, r.length - 1)] ? ` · Puntaje ${puntajes[Math.min(indice, r.length - 1)].puntos} de ${totalPts}` : ''}
          </p>
          <dl className="enc-indiv-lista">
            {e.preguntas.filter(encEsPregunta).map((p) => {
              const v = actual.respuestas[p.id];
              const pts = quiz && puntajes[Math.min(indice, r.length - 1)];
              const bien = pts && pts.bien[p.id];
              return (
                <div key={p.id}>
                  <dt>
                    {p.texto}
                    {pts && p.id in pts.bien ? <span className={bien ? 'enc-bien' : 'enc-mal'}>{bien ? ' ✓' : ' ✗'}</span> : null}
                  </dt>
                  <dd>{valorTexto(p, v) || <span className="hint">Sin respuesta</span>}</dd>
                </div>
              );
            })}
          </dl>
          <div className="enc-botones">
            {confirmar === 'resp' ? (
              <Confirmar
                k="resp"
                texto="¿Borrar esta respuesta?"
                si="Sí, borrar"
                onSi={() => accion({ accion: 'borrarRespuesta', id: e.id, fecha: actual.fecha, persona: actual.persona }, async () => (await cargar(), setIndice(Math.max(0, indice - 1)), avisar('Respuesta borrada.')))}
              />
            ) : (
              <button type="button" className="mini enc-peligro" id="enc-borrar-resp" onClick={() => setConfirmar('resp')}>
                Borrar esta respuesta
              </button>
            )}
          </div>
        </div>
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
          <button type="button" className="mini" id="enc-copia" onClick={() => onCopiar(e)}>
            Hacer una copia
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
        </div>
        <div className="enc-botones">
          {r.length > 0 &&
            (confirmar === 'todas' ? (
              <Confirmar
                k="todas"
                texto={`¿Borrar las ${r.length} respuestas? La encuesta se queda.`}
                si="Sí, borrar respuestas"
                onSi={() => accion({ accion: 'borrarRespuestas', id: e.id }, async () => (await cargar(), avisar('Respuestas borradas.')))}
              />
            ) : (
              <button type="button" className="mini enc-peligro" id="enc-borrar-todas" onClick={() => setConfirmar('todas')}>
                Borrar todas las respuestas
              </button>
            ))}
          {confirmar === 'borrar' ? (
            <Confirmar k="borrar" texto="¿Borrar la encuesta y todas sus respuestas?" si="Sí, borrar" onSi={() => accion({ accion: 'borrarEncuesta', id: e.id }, async () => onBorrada())} />
          ) : (
            <button type="button" className="mini enc-peligro" id="enc-borrar" onClick={() => setConfirmar('borrar')}>
              Borrar encuesta
            </button>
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
