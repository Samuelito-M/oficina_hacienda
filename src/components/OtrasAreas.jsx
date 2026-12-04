import { useState } from 'react';
import { mesHoy, sumarMes, trabajaEn, nuevaPersonaArea } from '../lib/personal.js';

const AREAS = ['Cocina', 'Limpieza', 'Lavandería', 'Mantenimiento', 'Oficina', 'Chofer', 'Guardia', 'Escuela'];

export default function OtrasAreas({ personal, setPersonal, abierto = false }) {
  const [n, setN] = useState('');
  const [a, setA] = useState('');
  const [msg, setMsg] = useState('');
  const [quitar, setQuitar] = useState('');
  const ahora = mesHoy();
  const lista = personal.filter((p) => p.area && trabajaEn(p, ahora)).sort((x, y) => x.area.localeCompare(y.area, 'es') || x.nombre.localeCompare(y.nombre, 'es'));
  const agregar = () => {
    const nombre = n.replace(/\s+/g, ' ').trim();
    if (!nombre) return setMsg('Escribe el nombre.');
    const igual = personal.find((p) => p.nombre.toLowerCase() === nombre.toLowerCase() && trabajaEn(p, ahora));
    if (igual) return setMsg(`Ya hay alguien que se llama ${igual.nombre}${igual.area ? ` (${igual.area})` : ' en el horario'}. Escribe también el apellido para diferenciarlos.`);
    setPersonal([...personal, nuevaPersonaArea(personal, nombre, a)]);
    setN('');
    setMsg(`${nombre} agregado. Ya sale en las encuestas y en Control de personal.`);
  };
  const cambiar = (id, cambios) => setPersonal(personal.map((p) => (p.id === id ? { ...p, ...cambios } : p)));
  return (
    <details className="box oa" id="otras-areas" open={abierto || undefined}>
      <summary>
        Equipo de otras áreas <span>{lista.length} personas</span>
      </summary>
      <div className="box-body">
        <p className="hint">
          Personas del equipo que no trabajan con los niños (cocina, limpieza, mantenimiento, oficina…). Salen en las encuestas y en Control de personal (para anotar sus vacaciones), pero no en el horario, los acuerdos ni el cambio de casa.
        </p>
        {lista.length > 0 && (
          <ul className="oa-lista">
            {lista.map((p) => (
              <li key={p.id}>
                <b>{p.nombre}</b>
                <input className="oa-area" value={p.area} list="oa-areas" maxLength={40} onChange={(e) => cambiar(p.id, { area: e.target.value.slice(0, 40) || 'Otra área' })} aria-label={`Área de ${p.nombre}`} />
                {quitar === p.id ? (
                  <span className="row-actions">
                    <button
                      type="button"
                      className="mini danger"
                      onClick={() => {
                        if (p.aus && p.aus.length) cambiar(p.id, { hasta: sumarMes(ahora, -1) });
                        else setPersonal(personal.filter((x) => x.id !== p.id));
                        setQuitar('');
                      }}
                    >
                      Sí, quitar
                    </button>
                    <button type="button" className="mini" onClick={() => setQuitar('')}>
                      No
                    </button>
                  </span>
                ) : (
                  <button type="button" className="mini" onClick={() => setQuitar(p.id)}>
                    Ya no trabaja
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        <div className="oa-nuevo">
          <input id="oa-nombre" type="text" maxLength={60} value={n} onChange={(e) => setN(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), agregar())} placeholder="Nombre" aria-label="Nombre" />
          <input id="oa-area" type="text" maxLength={40} list="oa-areas" value={a} onChange={(e) => setA(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), agregar())} placeholder="Área, ej: Cocina" aria-label="Área" />
          <button type="button" className="mini solid" id="oa-ok" onClick={agregar}>
            Agregar
          </button>
        </div>
        <datalist id="oa-areas">
          {AREAS.map((x) => (
            <option key={x} value={x} />
          ))}
        </datalist>
        {msg && <p className="hint">{msg}</p>}
      </div>
    </details>
  );
}
