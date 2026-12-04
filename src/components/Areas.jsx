import { useState } from 'react';
import { AREA_CASAS, mesHoy, sumarMes, trabajaEn, nuevaPersonaArea, mismoNombreArea, nombreArea } from '../lib/personal.js';

const K_VACIAS = 'oficina-hacienda.areas.vacias';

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

export default function Areas({ personal, setPersonal }) {
  const ahora = mesHoy();
  const [vacias, setVacias] = useState(leerVacias);
  const [nueva, setNueva] = useState('');
  const [creando, setCreando] = useState(false);
  const [msg, setMsg] = useState('');
  const [nombres, setNombres] = useState({});
  const [renombrar, setRenombrar] = useState(null);
  const [quitar, setQuitar] = useState('');

  const activos = personal.filter((p) => trabajaEn(p, ahora));
  const casasTodas = activos.filter((p) => !p.area).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  const sincronizado = personal.some((p) => p.hor);
  const casas = casasTodas.filter((p) => !sincronizado || p.hor);
  const sueltas = sincronizado ? casasTodas.filter((p) => !p.hor) : [];
  const conGente = Array.from(new Set(activos.filter((p) => p.area).map((p) => p.area)));
  const areas = [...conGente, ...vacias.filter((v) => !conGente.some((a) => mismoNombreArea(a, v)))].sort((a, b) => a.localeCompare(b, 'es'));
  const deArea = (a) => activos.filter((p) => p.area === a).sort((x, y) => x.nombre.localeCompare(y.nombre, 'es'));

  const ponerVacias = (l) => {
    setVacias(l);
    guardarVacias(l);
  };
  const cambiar = (id, cambios) => setPersonal(personal.map((p) => (p.id === id ? { ...p, ...cambios } : p)));

  const crear = () => {
    const n = nombreArea(nueva);
    if (!n) return setMsg('Escribe el nombre del área.');
    if (mismoNombreArea(n, AREA_CASAS) || areas.some((a) => mismoNombreArea(a, n))) return setMsg(`Ya existe el área ${n}.`);
    ponerVacias([...vacias, n]);
    setNueva('');
    setCreando(false);
    setMsg(`Área ${n} creada. Ahora agrega a las personas.`);
  };

  const agregar = (area) => {
    const n = String(nombres[area] || '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!n) return;
    const igual = activos.find((p) => p.nombre.toLowerCase() === n.toLowerCase());
    if (igual) return setMsg(`Ya hay alguien que se llama ${igual.nombre} (en ${igual.area || AREA_CASAS}). Escribe también el apellido para diferenciarlos.`);
    setPersonal([...personal, nuevaPersonaArea(personal, n, area)]);
    setNombres({ ...nombres, [area]: '' });
    setMsg('');
  };

  const guardarNombre = () => {
    const n = nombreArea(renombrar.nuevo);
    const viejo = renombrar.area;
    setRenombrar(null);
    if (!n || n === viejo) return;
    if (mismoNombreArea(n, AREA_CASAS) || areas.some((a) => a !== viejo && mismoNombreArea(a, n))) return setMsg(`Ya existe el área ${n}.`);
    setPersonal(personal.map((p) => (p.area === viejo ? { ...p, area: n } : p)));
    ponerVacias(vacias.map((v) => (v === viejo ? n : v)));
  };

  const borrarArea = (a) => {
    if (deArea(a).length) return setMsg(`Para borrar ${a}, primero pasa a sus personas a otra área o márcalas como “Ya no trabaja”.`);
    ponerVacias(vacias.filter((v) => v !== a));
    setMsg(`Área ${a} borrada.`);
  };

  const salir = (p) => {
    if (p.aus && p.aus.length) cambiar(p.id, { hasta: sumarMes(ahora, -1) });
    else setPersonal(personal.filter((x) => x.id !== p.id));
    setQuitar('');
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
      <p className="hint">Todo el equipo, separado por área. Las personas de cada área salen en las encuestas y aquí en Control para anotar vacaciones y faltas. Solo las de Casas van en el horario, los acuerdos y el cambio de casa.</p>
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

      <details className="ar-area" data-area={AREA_CASAS} open={sueltas.length > 0 || undefined}>
        <summary>
          <b>{AREA_CASAS}</b> <span className="hint">{casasTodas.length} personas</span>
        </summary>
        <p className="hint">Auxiliares y padres de casa. Se agregan y se quitan en Horario → Personal y reglas.</p>
        <div className="ar-nombres">
          {casas.map((p) => (
            <span key={p.id} className="enc-chip">
              {p.nombre}
            </span>
          ))}
        </div>
        {sueltas.length > 0 && (
          <div className="ar-sueltas" id="ar-sueltas">
            <p className="hint">
              <b>No están entre los trabajadores de Horario:</b> están en la lista de personal (por ejemplo, porque tuvieron un acuerdo antes), pero no en Horario → Personal y reglas. Si trabajan en otra área, pásalos ahí; si ya no trabajan, márcalo.
            </p>
            <ul className="ar-lista">
              {sueltas.map((p) => (
                <li key={p.id}>
                  <b>{p.nombre}</b>
                  {quitar === p.id ? (
                    <span className="row-actions">
                      <button type="button" className="mini danger" onClick={() => (cambiar(p.id, { hasta: sumarMes(ahora, -1) }), setQuitar(''))}>
                        Sí, ya no trabaja
                      </button>
                      <button type="button" className="mini" onClick={() => setQuitar('')}>
                        No
                      </button>
                    </span>
                  ) : (
                    <span className="row-actions">
                      {areas.length > 0 ? (
                        <select className="mini" value="" onChange={(e) => e.target.value && cambiar(p.id, { area: e.target.value, fijo: false, casa: '' })} aria-label={`Pasar a ${p.nombre} a otra área`}>
                          <option value="">Pasar a otra área…</option>
                          {areas.map((x) => (
                            <option key={x} value={x}>
                              {x}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="hint">Crea un área para pasarlo</span>
                      )}
                      <button type="button" className="mini" onClick={() => setQuitar(p.id)}>
                        Ya no trabaja
                      </button>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </details>

      {areas.map((a) => {
        const gente = deArea(a);
        return (
          <details key={a} className="ar-area" data-area={a} open>
            <summary>
              {renombrar && renombrar.area === a ? (
                <input
                  className="ar-renombrar"
                  autoFocus
                  maxLength={40}
                  value={renombrar.nuevo}
                  onClick={(e) => e.preventDefault()}
                  onKeyUp={(e) => e.preventDefault()}
                  onChange={(e) => setRenombrar({ area: a, nuevo: e.target.value })}
                  onKeyDown={(e) => (e.key === 'Enter' ? (e.preventDefault(), guardarNombre()) : e.key === 'Escape' && setRenombrar(null))}
                  onBlur={guardarNombre}
                  aria-label="Nuevo nombre del área"
                />
              ) : (
                <b>{a}</b>
              )}{' '}
              <span className="hint">
                {gente.length} {gente.length === 1 ? 'persona' : 'personas'}
              </span>
            </summary>
            {gente.length > 0 && (
              <ul className="ar-lista">
                {gente.map((p) => (
                  <li key={p.id}>
                    <b>{p.nombre}</b>
                    {quitar === p.id ? (
                      <span className="row-actions">
                        <button type="button" className="mini danger" onClick={() => salir(p)}>
                          Sí, ya no trabaja
                        </button>
                        <button type="button" className="mini" onClick={() => setQuitar('')}>
                          No
                        </button>
                      </span>
                    ) : (
                      <span className="row-actions">
                        {areas.length > 1 && (
                          <select className="mini" value={a} onChange={(e) => cambiar(p.id, { area: e.target.value })} aria-label={`Área de ${p.nombre}`}>
                            {areas.map((x) => (
                              <option key={x} value={x}>
                                {x === a ? x : `Pasar a ${x}`}
                              </option>
                            ))}
                          </select>
                        )}
                        <button type="button" className="mini" onClick={() => setQuitar(p.id)}>
                          Ya no trabaja
                        </button>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <div className="ar-agregar">
              <input
                type="text"
                maxLength={60}
                value={nombres[a] || ''}
                onChange={(e) => setNombres({ ...nombres, [a]: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), agregar(a))}
                placeholder={`Agregar persona a ${a}`}
                aria-label={`Agregar persona a ${a}`}
              />
              <button type="button" className="mini solid" onClick={() => agregar(a)}>
                Agregar
              </button>
            </div>
            <div className="ar-opciones">
              <button type="button" className="enc-link" onClick={() => setRenombrar({ area: a, nuevo: a })}>
                Cambiar nombre
              </button>
              <button type="button" className="enc-link ar-borrar" onClick={() => borrarArea(a)}>
                Borrar área
              </button>
            </div>
          </details>
        );
      })}
    </section>
  );
}
