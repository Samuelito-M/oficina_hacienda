import { useState } from 'react';
import { AREA_CASAS, mesHoy, sumarMes, trabajaEn, nuevaPersonaArea, mismoNombreArea, nombreArea, sincronizarConHorario } from '../lib/personal.js';
import { normalizarConfig, normalizarHorario } from '../lib/horarioApp.js';
import { llamar, borrarSesion } from '../lib/ninos.js';
import { ROLES_CASAS, agregarACasas, sacarDeCasas, yaEsta } from '../lib/equipo.js';

const K_VACIAS = 'oficina-hacienda.areas.vacias';
const J = (x) => JSON.stringify(x);

function leerVacias() {
  try {
    const l = JSON.parse(localStorage.getItem(K_VACIAS) || '[]');
    return Array.isArray(l) ? l.filter((x) => typeof x === 'string' && x) : [];
  } catch {
    return [];
  }
}

function guardarVacias(l) {
  try {
    localStorage.setItem(K_VACIAS, JSON.stringify(l));
  } catch {
    return;
  }
}

const rolDe = (p) => (p.hor && p.hor.rol) || '';
const etiquetaRol = (p) => (rolDe(p) === 'padre' ? 'padre/madre de casa' : rolDe(p) === 'finde' ? 'solo fines de semana' : '');

export default function Areas({ personal, setPersonal, con, nube, vivo }) {
  const ahora = mesHoy();
  const [vacias, setVacias] = useState(leerVacias);
  const [nueva, setNueva] = useState('');
  const [creando, setCreando] = useState(false);
  const [msg, setMsg] = useState('');
  const [nombres, setNombres] = useState({});
  const [rolNuevo, setRolNuevo] = useState('aux');
  const [renombrar, setRenombrar] = useState(null);
  const [elegido, setElegido] = useState('');
  const [quitar, setQuitar] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  const activos = personal.filter((p) => trabajaEn(p, ahora));
  const casasTodas = activos.filter((p) => !p.area).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  const sincronizado = personal.some((p) => p.hor);
  const casas = casasTodas.filter((p) => !sincronizado || p.hor);
  const sueltas = sincronizado ? casasTodas.filter((p) => !p.hor) : [];
  const conGente = Array.from(new Set(activos.filter((p) => p.area).map((p) => p.area)));
  const areas = [...conGente, ...vacias.filter((v) => !conGente.some((a) => mismoNombreArea(a, v)))].sort((a, b) => a.localeCompare(b, 'es'));
  const deArea = (a) => activos.filter((p) => p.area === a).sort((x, y) => x.nombre.localeCompare(y.nombre, 'es'));
  const viejo = nube && nube.estado === 'ok' && nube.version > 0 && nube.version < 10;

  const ponerVacias = (l) => {
    setVacias(l);
    guardarVacias(l);
  };
  const cambiar = (id, cambios) => setPersonal(personal.map((p) => (p.id === id ? { ...p, ...cambios } : p)));
  const aviso = (t) => setMsg(t);

  const conHorario = async (hacer) => {
    const v = vivo && vivo.current;
    if (v && (v.sinGuardar || v.configSucia)) {
      aviso('Tienes cambios sin guardar en Horario. Guárdalos primero y vuelve a intentar.');
      return false;
    }
    if (!con || !con.token || !con.url) {
      aviso('Entra con la clave para cambiar el personal de Casas.');
      return false;
    }
    setOcupado(true);
    try {
      const r = await llamar(con.url, { accion: 'horario', mes: ahora, token: con.token });
      const d = r.datos || {};
      const config = normalizarConfig(d.config);
      const horario = normalizarHorario(d.horario);
      const res = hacer(config, horario);
      if (!res) return false;
      if (res.horario && horario && J(res.horario.dias) !== J(horario.dias)) await llamar(con.url, { accion: 'guardarHorario', mes: ahora, horario: res.horario, token: con.token });
      if (J(res.config) !== J(config)) await llamar(con.url, { accion: 'guardarConfig', config: res.config, token: con.token });
      window.dispatchEvent(new CustomEvent('oficina-horario-externo', { detail: { config: res.config, horario: res.horario, clave: ahora } }));
      const base = res.personal || personal;
      setPersonal(sincronizarConHorario(base, res.config));
      if (res.aviso) aviso(res.aviso);
      return true;
    } catch (err) {
      if (err && err.codigo === 'sesion') borrarSesion();
      aviso(err && err.message ? `No se pudo: ${err.message}` : 'No se pudo. Revisa tu internet.');
      return false;
    } finally {
      setOcupado(false);
    }
  };

  const crear = () => {
    const n = nombreArea(nueva);
    if (!n) return aviso('Escribe el nombre del área.');
    if (mismoNombreArea(n, AREA_CASAS) || areas.some((a) => mismoNombreArea(a, n))) return aviso(`Ya existe el área ${n}.`);
    ponerVacias([...vacias, n]);
    setNueva('');
    setCreando(false);
    aviso(`Área ${n} creada. Ahora agrega a las personas.`);
  };

  const agregar = async (area) => {
    const n = String(nombres[area] || '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!n) return;
    const igual = activos.find((p) => p.nombre.toLowerCase() === n.toLowerCase());
    if (igual) return aviso(`Ya hay alguien que se llama ${igual.nombre} (en ${igual.area || AREA_CASAS}). Escribe también el apellido para diferenciarlos.`);
    if (area === AREA_CASAS) {
      const ok = await conHorario((config, horario) => {
        if (yaEsta(config, n)) {
          aviso(`${n} ya está en el horario.`);
          return null;
        }
        const r = agregarACasas(config, n, rolNuevo);
        return { config: r.config, horario, aviso: `${n} agregado a Casas. Ya sale en Horario para armar el horario.` };
      });
      if (ok) setNombres({ ...nombres, [area]: '' });
      return;
    }
    setPersonal([...personal, nuevaPersonaArea(personal, n, area)]);
    setNombres({ ...nombres, [area]: '' });
    aviso('');
  };

  const moverA = async (p, destino) => {
    const desdeCasas = !p.area;
    const enHorario = desdeCasas && !!p.hor;
    if (destino.startsWith('casas:')) {
      const rol = destino.slice(6);
      await conHorario((config, horario) => {
        const r = agregarACasas(config, p.nombre, rol, p.id);
        const lista = personal.map((x) => {
          if (x.id !== p.id) return x;
          const { area, ...resto } = x;
          return { ...resto, id: r.id, fijo: rol === 'padre' };
        });
        return { config: r.config, horario, personal: lista, aviso: `${p.nombre} pasó a Casas. Ya sale en Horario.` };
      });
    } else if (enHorario) {
      await conHorario((config, horario) => {
        const r = sacarDeCasas(config, horario, p.id, ahora);
        return {
          config: r.config,
          horario: r.horario,
          personal: personal.map((x) => (x.id === p.id ? { ...x, area: destino, fijo: false, casa: '' } : x)),
          aviso: `${p.nombre} pasó a ${destino}. Ya no sale en el horario desde este mes; los meses anteriores quedan igual.`
        };
      });
    } else {
      cambiar(p.id, { area: destino, fijo: false, casa: '' });
      aviso(`${p.nombre} pasó a ${destino}.`);
    }
    setElegido('');
  };

  const yaNoTrabaja = async (p) => {
    if (!p.area && p.hor) {
      await conHorario((config, horario) => {
        const r = sacarDeCasas(config, horario, p.id, ahora);
        return { config: r.config, horario: r.horario, aviso: `${p.nombre} ya no sale desde este mes. Los meses anteriores quedan igual.` };
      });
    } else {
      if (p.aus && p.aus.length) cambiar(p.id, { hasta: sumarMes(ahora, -1) });
      else setPersonal(personal.filter((x) => x.id !== p.id));
      aviso(`${p.nombre} ya no sale en la lista.`);
    }
    setElegido('');
    setQuitar(false);
  };

  const guardarNombre = () => {
    const n = nombreArea(renombrar.nuevo);
    const viejoN = renombrar.area;
    setRenombrar(null);
    if (!n || n === viejoN) return;
    if (mismoNombreArea(n, AREA_CASAS) || areas.some((a) => a !== viejoN && mismoNombreArea(a, n))) return aviso(`Ya existe el área ${n}.`);
    setPersonal(personal.map((p) => (p.area === viejoN ? { ...p, area: n } : p)));
    ponerVacias(vacias.map((v) => (v === viejoN ? n : v)));
  };

  const borrarArea = (a) => {
    if (deArea(a).length) return aviso(`Para borrar ${a}, primero pasa a sus personas a otra área o márcalas como “Ya no trabaja”.`);
    ponerVacias(vacias.filter((v) => v !== a));
    aviso(`Área ${a} borrada.`);
  };

  const Chip = ({ p, suelta }) => (
    <button type="button" className={`ar-chip${elegido === p.id ? ' on' : ''}${suelta ? ' suelta' : ''}`} aria-expanded={elegido === p.id} data-id={p.id} onClick={() => (setElegido(elegido === p.id ? '' : p.id), setQuitar(false), setMsg(''))}>
      {p.nombre}
      {etiquetaRol(p) && <small> · {etiquetaRol(p)}</small>}
    </button>
  );

  const Panel = ({ p }) => {
    const desde = p.area || AREA_CASAS;
    const opciones = [...(p.area || !p.hor ? ROLES_CASAS.map((r) => ({ v: `casas:${r.k}`, n: `${AREA_CASAS} (${r.n.toLowerCase()})` })) : []), ...areas.filter((a) => a !== p.area).map((a) => ({ v: a, n: a }))];
    return (
      <div className="ar-panel" id="ar-panel" role="group" aria-label={`Opciones de ${p.nombre}`}>
        <b>{p.nombre}</b>
        <span className="hint">
          {desde}
          {etiquetaRol(p) ? ` · ${etiquetaRol(p)}` : ''}
          {!p.area && !p.hor && sincronizado ? ' · no está en el horario' : ''}
        </span>
        <div className="ar-panel-acc">
          {opciones.length > 0 ? (
            <select className="mini" value="" disabled={ocupado} onChange={(e) => e.target.value && moverA(p, e.target.value)} aria-label={`Cambiar de área a ${p.nombre}`} id="ar-mover">
              <option value="">Cambiar de área…</option>
              {opciones.map((o) => (
                <option key={o.v} value={o.v}>
                  {o.n}
                </option>
              ))}
            </select>
          ) : (
            <span className="hint">Crea otra área para poder pasarla.</span>
          )}
          {quitar ? (
            <span className="row-actions">
              <button type="button" className="mini danger" id="ar-baja-si" disabled={ocupado} onClick={() => yaNoTrabaja(p)}>
                Sí, ya no trabaja
              </button>
              <button type="button" className="mini" onClick={() => setQuitar(false)}>
                No
              </button>
            </span>
          ) : (
            <button type="button" className="mini" id="ar-baja" disabled={ocupado} onClick={() => setQuitar(true)}>
              Ya no trabaja
            </button>
          )}
          <button type="button" className="mini" onClick={() => setElegido('')}>
            Cerrar
          </button>
        </div>
        {!p.area && p.hor && <p className="hint">En Casas, “Ya no trabaja” y “Cambiar de área” también la quitan del horario desde este mes. Los meses anteriores quedan igual.</p>}
      </div>
    );
  };

  const tarjeta = (area, gente, extra) => {
    const esCasas = area === AREA_CASAS;
    const sel = [...gente, ...(extra || [])].find((p) => p.id === elegido);
    return (
      <div key={area} className="ar-area" data-area={area}>
        <div className="ar-area-cab">
          {renombrar && renombrar.area === area ? (
            <input
              className="ar-renombrar"
              autoFocus
              maxLength={40}
              value={renombrar.nuevo}
              onChange={(e) => setRenombrar({ area, nuevo: e.target.value })}
              onKeyDown={(e) => (e.key === 'Enter' ? (e.preventDefault(), guardarNombre()) : e.key === 'Escape' && setRenombrar(null))}
              onBlur={guardarNombre}
              aria-label="Nuevo nombre del área"
            />
          ) : (
            <b className="ar-area-n">{area}</b>
          )}
          <span className="hint">
            {gente.length + (extra || []).length} {gente.length + (extra || []).length === 1 ? 'persona' : 'personas'}
          </span>
          {!esCasas && (
            <span className="ar-opciones">
              <button type="button" className="enc-link" onClick={() => setRenombrar({ area, nuevo: area })}>
                Cambiar nombre
              </button>
              <button type="button" className="enc-link ar-borrar" onClick={() => borrarArea(area)}>
                Borrar área
              </button>
            </span>
          )}
        </div>
        {esCasas && <p className="hint">Auxiliares y padres de casa: los que van en el horario. Lo que cambies aquí también cambia en Horario → Personal y reglas.</p>}
        <div className="ar-nombres">
          {gente.map((p) => (
            <Chip key={p.id} p={p} />
          ))}
          {!gente.length && <span className="hint">Todavía no hay nadie.</span>}
        </div>
        {extra && extra.length > 0 && (
          <div className="ar-sueltas" id="ar-sueltas">
            <span className="hint">
              <b>En la lista pero no en el horario</b> (por ejemplo, porque tuvieron un acuerdo antes). Tócalos para ponerlos en el horario, pasarlos a otra área o quitarlos.
            </span>
            <div className="ar-nombres">
              {extra.map((p) => (
                <Chip key={p.id} p={p} suelta />
              ))}
            </div>
          </div>
        )}
        {sel && <Panel p={sel} />}
        <div className="ar-agregar">
          <input
            type="text"
            maxLength={60}
            value={nombres[area] || ''}
            onChange={(e) => setNombres({ ...nombres, [area]: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), agregar(area))}
            placeholder={`Agregar persona a ${area}`}
            aria-label={`Agregar persona a ${area}`}
          />
          {esCasas && (
            <select value={rolNuevo} onChange={(e) => setRolNuevo(e.target.value)} aria-label="Puesto" className="ar-rol">
              {ROLES_CASAS.map((r) => (
                <option key={r.k} value={r.k}>
                  {r.n}
                </option>
              ))}
            </select>
          )}
          <button type="button" className="mini solid" disabled={ocupado} onClick={() => agregar(area)}>
            {ocupado && esCasas ? 'Guardando…' : 'Agregar'}
          </button>
        </div>
      </div>
    );
  };

  return (
    <section className="ar" id="areas" aria-labelledby="t-areas">
      <div className="ar-cab">
        <h3 id="t-areas">Equipo por áreas</h3>
        {!creando && (
          <button type="button" className="mini solid" id="ar-crear" onClick={() => (setCreando(true), setMsg(''))}>
            + Crear área
          </button>
        )}
      </div>
      <p className="hint">
        Todo el equipo, separado por área. Toca un nombre para cambiarlo de área o marcar que ya no trabaja. Todas las áreas salen en las encuestas y aquí en Control; solo Casas va en el horario, los acuerdos y el cambio de casa.
      </p>
      {viejo && <div className="alert warn">Falta actualizar el código de Google a la versión 10. Mientras tanto, las áreas pueden no guardarse en Google.</div>}
      {creando && (
        <div className="ar-nueva">
          <input
            id="ar-nombre"
            type="text"
            maxLength={40}
            autoFocus
            value={nueva}
            onChange={(e) => setNueva(e.target.value)}
            onKeyDown={(e) => (e.key === 'Enter' ? (e.preventDefault(), crear()) : e.key === 'Escape' && setCreando(false))}
            placeholder="Nombre del área, ej: Cocina"
            aria-label="Nombre del área"
          />
          <button type="button" className="mini solid" id="ar-crear-ok" onClick={crear}>
            Crear
          </button>
          <button type="button" className="mini" onClick={() => setCreando(false)}>
            Cancelar
          </button>
        </div>
      )}
      {msg && (
        <p className="ar-msg" role="status">
          {msg}
        </p>
      )}
      {tarjeta(AREA_CASAS, casas, sueltas)}
      {areas.map((a) => tarjeta(a, deArea(a)))}
    </section>
  );
}
