import { useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import { NinosError, llamar } from '../lib/ninos.js';
import { crearExcel } from '../lib/excel.js';
import { descargar, MIME, nombreSeguro } from '../lib/archivos.js';
import {
  COLORES,
  COLUMNAS_EXCEL,
  avisos,
  textoSalida,
  textoSalud,
  textoMens,
  bonita,
  clave,
  colorDe,
  corto,
  diaCorto,
  diaSemana,
  diasDe,
  diasEntre,
  filasExcel,
  guardarEnMapa,
  lunesDe,
  nombreMes,
  nombreRango,
  parseDia,
  porColor,
  porFicha,
  promedio,
  rango,
  semanas,
  sumarDias
} from '../lib/reportes.js';

const FILTROS = [
  ['todo', 'Todo'],
  ['positivo', 'Positivos'],
  ['negativo', 'Negativos'],
  ['porque', 'Por qué perdió puntos'],
  ['observacion', 'Observaciones'],
  ['motivoRojo', 'Motivo del rojo'],
  ['salida', 'Salidas'],
  ['salud', 'Enfermos'],
  ['menstruacion', 'Menstruación'],
  ['ficha', 'Fichas de la escuela']
];
const SEMANA = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const MAX_ATRAS = 730;

const estiloColor = (c) => ({ background: c.c, color: c.tx, borderColor: c.c });

function Chip({ k, r, d, onAbrir }) {
  if (!r)
    return (
      <button type="button" className="rp-chip falta" onClick={() => onAbrir(d, k.id)}>
        {k.nombre} · falta
      </button>
    );
  if (r.ausente)
    return (
      <button type="button" className="rp-chip fuera" onClick={() => onAbrir(d, k.id)}>
        {k.nombre} · no estuvo
      </button>
    );
  const c = colorDe(r.puntos);
  return (
    <button type="button" className="rp-chip" style={estiloColor(c)} onClick={() => onAbrir(d, k.id)} aria-label={`${k.nombre}: ${r.puntos} puntos, ${c.n}${r.ficha ? ', ficha' : ''}`}>
      {k.nombre} · {r.puntos}
      {r.ficha ? ' · ficha' : ''}
    </button>
  );
}

function Tarjeta({ d, r, onBorrar }) {
  const c = r.ausente ? null : colorDe(r.puntos);
  const [seguro, setSeguro] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const [error, setError] = useState('');
  const borrar = async () => {
    setBorrando(true);
    setError('');
    const e = await onBorrar(d, r.nino, r.turno || '');
    if (e) {
      setError(e);
      setBorrando(false);
      setSeguro(false);
    }
  };
  return (
    <article className="rp-rep" style={{ borderLeftColor: c ? c.c : 'var(--line)' }}>
      <h4>
        <span>{bonita(d)}</span>
        {r.turno === 'manana' && <span className="rp-rep-turno">Turno mañana</span>}
        <span className="rp-rep-pts">{r.ausente ? `No estuvo · ${r.motivo || ''}` : `${r.puntos} pts · ${c.n}`}</span>
        {r.ficha && <span className="rp-rep-ficha">Ficha {r.ficha.toLowerCase()}</span>}
      </h4>
      {!r.ausente && (
        <>
          {r.porque && (
            <p>
              <b>Perdió puntos:</b> {r.porque}
            </p>
          )}
          <p>
            <b>Positivo:</b> {r.positivo || '—'}
          </p>
          <p>
            <b>Negativo:</b> {r.negativo || '—'}
          </p>
          {r.motivoRojo && (
            <p className="rp-rojo">
              <b>Motivo del rojo:</b> {r.motivoRojo}
            </p>
          )}
          {r.observacion && (
            <p>
              <b>Observación:</b> {r.observacion}
            </p>
          )}
          {r.salida && (
            <p>
              <b>Salió de la casa:</b> {textoSalida(r.salida)}
            </p>
          )}
          {r.enfermo && (
            <p className={r.enfermo === 'si' ? 'rp-salud' : undefined}>
              <b>¿Estuvo enfermo?</b> {textoSalud(r)}
            </p>
          )}
          {r.menstruacion && (
            <p>
              <b>Menstruación:</b> {textoMens(r)}
            </p>
          )}
        </>
      )}
      <p className="hint">Llenó: {r.quien || '—'}</p>
      {onBorrar && (
        <div className="rp-borrar rp-no-imp">
          {!seguro ? (
            <button type="button" className="rp-borrar-btn" data-borrar-rep={`${d}|${r.nino}`} onClick={() => setSeguro(true)}>
              Borrar este reporte
            </button>
          ) : (
            <div className="rp-borrar-seguro" role="alert">
              <span>¿Borrar el reporte de este día? No se puede deshacer.</span>
              <button type="button" className="mini rp-borrar-si" disabled={borrando} onClick={borrar}>
                {borrando ? 'Borrando…' : 'Sí, borrar'}
              </button>
              <button type="button" className="mini" disabled={borrando} onClick={() => setSeguro(false)}>
                Cancelar
              </button>
            </div>
          )}
          {error && (
            <p className="err-txt" role="alert">
              {error}
            </p>
          )}
        </div>
      )}
    </article>
  );
}

function Barras({ lista }) {
  const cuenta = porColor(lista);
  const max = Math.max(1, ...cuenta.map((x) => x.n));
  return (
    <div className="rp-barras">
      {cuenta.map((x) => (
        <div key={x.c.k}>
          <span>{x.c.n}</span>
          <i style={{ width: `${(x.n * 100) / max}%`, background: x.c.c }} />
          <em>{x.n}</em>
        </div>
      ))}
    </div>
  );
}

function Celda({ r, d, hoy, onAbrir, id }) {
  if (d > hoy) return <td />;
  if (!r)
    return (
      <td className="vac">
        <button type="button" onClick={() => onAbrir(d, id)}>
          {d === hoy ? '…' : 'falta'}
        </button>
      </td>
    );
  if (r.ausente)
    return (
      <td className="vac">
        <button type="button" onClick={() => onAbrir(d, id)}>
          no estuvo
        </button>
      </td>
    );
  const c = colorDe(r.puntos);
  return (
    <td style={estiloColor(c)}>
      <button type="button" onClick={() => onAbrir(d, id)} aria-label={`${bonita(d)}: ${r.puntos} puntos, ${c.n}${r.ficha ? `, ficha ${r.ficha.toLowerCase()}` : ''}`}>
        {r.puntos}
        {r.ficha ? ' •' : ''}
      </button>
    </td>
  );
}

function TablaSemanas({ filas, mapa, hoy, onAbrir, ini, fin }) {
  return (
    <div className="rp-scroll">
      <table className="rp-wk">
        <thead>
          <tr>
            <th>{filas[0] && filas[0].titulo ? 'Niño' : 'Semana'}</th>
            {filas[0] && filas[0].titulo ? filas[0].dias.map((d) => <th key={d}>{`${diaSemana(d)} ${parseDia(d).getDate()}`}</th>) : SEMANA.map((d) => <th key={d}>{d}</th>)}
            <th>Prom.</th>
          </tr>
        </thead>
        <tbody>
          {filas.map((f) => (
            <tr key={f.key}>
              <td>{f.cabeza}</td>
              {f.dias.map((d) => (d < ini || d > fin ? <td key={d} /> : <Celda key={d} r={mapa.get(clave(d, f.id))} d={d} hoy={hoy} id={f.id} onAbrir={onAbrir} />))}
              <td className="rp-prom">
                {promedio(
                  f.dias
                    .filter((d) => d >= ini && d <= fin)
                    .map((d) => [d, mapa.get(clave(d, f.id))])
                    .filter(([, r]) => r)
                ) ?? '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Reportes({ url, token, onSinSesion, puedeBorrar = false, avisar = null }) {
  const [base, setBase] = useState(null);
  const [mapa, setMapa] = useState(() => new Map());
  const [mapaM, setMapaM] = useState(() => new Map());
  const [turnoNino, setTurnoNino] = useState('');
  const [cargadoDesde, setCargadoDesde] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [vista, setVista] = useState('hoy');
  const [modal, setModal] = useState(null);
  const [informe, setInforme] = useState(null);
  const [ninoSel, setNinoSel] = useState('');
  const [periodo, setPeriodo] = useState('semana');
  const [semOff, setSemOff] = useState(0);
  const [mes, setMes] = useState('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [filtro, setFiltro] = useState('todo');
  const [diaSel, setDiaSel] = useState('');
  const [casaSel, setCasaSel] = useState('');
  const [perCasa, setPerCasa] = useState('semana');
  const [semCasa, setSemCasa] = useState(0);
  const [mesCasa, setMesCasa] = useState('');
  const [diaHoy, setDiaHoy] = useState('');
  const [bajando, setBajando] = useState(false);
  const pidiendo = useRef(false);
  const volverA = useRef(null);

  const fallo = (e) => {
    if (e instanceof NinosError && e.codigo === 'sesion') onSinSesion(e.message);
    else setError(e instanceof NinosError ? e.message : 'No se pudo cargar. Revisa el internet.');
  };

  const cargar = async () => {
    if (pidiendo.current) return;
    pidiendo.current = true;
    setCargando(true);
    setError('');
    try {
      const r = await llamar(url, { accion: 'reportesVer', token, ...(cargadoDesde ? { desde: cargadoDesde } : {}) });
      setBase({
        hoy: r.hoy,
        abiertos: r.abiertos || [],
        cierre: r.cierre || 9,
        ninos: r.ninos || [],
        casas: r.casas || [],
        rol: r.rol || '',
        manana: r.manana && Array.isArray(r.manana.ninos) ? r.manana : { casa: 'Casa Esther', cierre: 16, abierta: false, ninos: [] }
      });
      setMapa(
        guardarEnMapa(
          new Map(),
          (r.reportes || []).filter((x) => x.turno !== 'manana')
        )
      );
      setMapaM(
        guardarEnMapa(
          new Map(),
          (r.reportes || []).filter((x) => x.turno === 'manana')
        )
      );
      setCargadoDesde(r.desde);
      setDiaHoy((d) => d || r.hoy);
      setMes((m) => m || r.hoy.slice(0, 7));
      setMesCasa((m) => m || r.hoy.slice(0, 7));
      setDesde((d) => d || sumarDias(r.hoy, -29));
      setHasta((h) => h || r.hoy);
      setCasaSel((c) => c || (r.casas || [])[0] || '');
      setNinoSel((n) => n || ((r.ninos || [])[0] || {}).id || '');
    } catch (e) {
      fallo(e);
    } finally {
      pidiendo.current = false;
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
  }, [token]);

  const hoy = base ? base.hoy : '';
  const limite = hoy ? sumarDias(hoy, -MAX_ATRAS) : '';

  const ninos = useMemo(() => {
    const m = new Map();
    if (!base) return m;
    for (const n of base.ninos) m.set(n.id, { ...n });
    for (const n of base.manana.ninos) if (!m.has(n.id)) m.set(n.id, { ...n, casa: n.casa || '', soloManana: true });
    for (const r of mapa.values()) if (!m.has(r.nino)) m.set(r.nino, { id: r.nino, nombre: r.nombre || r.nino, casa: r.casa || '', fuera: true });
    for (const r of mapaM.values()) if (!m.has(r.nino)) m.set(r.nino, { id: r.nino, nombre: r.nombre || r.nino, casa: '', fuera: true, soloManana: true });
    return m;
  }, [base, mapa, mapaM]);

  const [ini, fin] = hoy ? rango(periodo, { hoy, semOff, mes, desde: desde < limite ? limite : desde, hasta }) : ['', ''];
  const finV = fin > hoy ? hoy : fin;
  const largo = ini ? diasEntre(ini, fin) + 1 : 0;
  const semHasta = periodo === 'semana' && semOff < 8 ? hoy : finV;
  const [iniC, finC] = hoy ? (perCasa === 'semana' ? rango('semana', { hoy, semOff: semCasa }) : rango('mes', { hoy, mes: mesCasa })) : ['', ''];

  let necesario = '';
  if (hoy) {
    if (informe) necesario = informe.ini;
    else if (vista === 'nino') necesario = [sumarDias(ini, -largo), sumarDias(lunesDe(semHasta), -49)].sort()[0];
    else if (vista === 'casa') necesario = iniC;
    else if (vista === 'hoy') necesario = diaHoy;
    if (necesario && necesario < limite) necesario = limite;
  }

  useEffect(() => {
    if (!base || !cargadoDesde || !necesario || necesario >= cargadoDesde || pidiendo.current) return;
    pidiendo.current = true;
    setCargando(true);
    const hastaP = sumarDias(cargadoDesde, -1);
    const desdeP = necesario < sumarDias(hastaP, -399) ? sumarDias(hastaP, -399) : necesario;
    llamar(url, { accion: 'reportesVer', token, desde: desdeP, hasta: hastaP })
      .then((r) => {
        setMapa((m) =>
          guardarEnMapa(
            m,
            (r.reportes || []).filter((x) => x.turno !== 'manana')
          )
        );
        setMapaM((m) =>
          guardarEnMapa(
            m,
            (r.reportes || []).filter((x) => x.turno === 'manana')
          )
        );
        setCargadoDesde(r.desde < cargadoDesde ? r.desde : desdeP);
      })
      .catch(fallo)
      .finally(() => {
        pidiendo.current = false;
        setCargando(false);
      });
  }, [necesario, cargadoDesde, base]);

  useEffect(() => {
    if (!modal) return;
    const tecla = (e) => {
      if (e.key === 'Escape') cerrarModal();
    };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  }, [modal]);

  const borrarRep = async (d, id, turno = '') => {
    try {
      await llamar(url, { accion: 'borrarReporte', token, fecha: d, nino: id, ...(turno === 'manana' ? { turno } : {}) });
      (turno === 'manana' ? setMapaM : setMapa)((m) => {
        const n = new Map(m);
        n.delete(clave(d, id));
        return n;
      });
      if (avisar) avisar('Reporte borrado.');
      return '';
    } catch (e) {
      if (e instanceof NinosError && e.codigo === 'sesion') {
        onSinSesion(e.message);
        return '';
      }
      return e instanceof NinosError ? e.message : 'No se pudo borrar. Revisa el internet.';
    }
  };
  const borrarSi = puedeBorrar && base && base.rol === 'oficina' ? borrarRep : undefined;

  const abrir = (d, id, turno = '') => {
    volverA.current = document.activeElement;
    setModal({ d, id, turno });
  };
  const cerrarModal = () => {
    setModal(null);
    if (volverA.current && volverA.current.focus) volverA.current.focus();
  };
  const verHistoria = (id, d, turno = '') => {
    setModal(null);
    setNinoSel(id);
    setTurnoNino(turno);
    setPeriodo('semana');
    setSemOff(Math.max(0, Math.round(diasEntre(lunesDe(d), lunesDe(hoy)) / 7)));
    setDiaSel(d);
    setVista('nino');
    setInforme(null);
    window.scrollTo({ top: 0 });
  };

  if (!base) {
    return (
      <div className="rp">
        {error ? (
          <div className="alert bad" role="alert">
            <span>{error}</span>
            <button className="mini solid" onClick={cargar}>
              Intentar otra vez
            </button>
          </div>
        ) : (
          <p className="hint" role="status">
            <span className="spin" aria-hidden="true" /> Cargando los reportes…
          </p>
        )}
      </div>
    );
  }

  const casas = base.casas;
  const ninosDeCasa = (c) => [...ninos.values()].filter((n) => !n.fuera && n.casa === c);
  const nombreDe = (id) => (ninos.get(id) || {}).nombre || id;
  const mapaDe = (t) => (t === 'manana' ? mapaM : mapa);
  const lista = (id, a, b, t = '') => diasDe(mapaDe(t), id, a, b > hoy ? hoy : b);
  const etiquetaManana = `${base.manana.casa} · mañana`;
  const ninosManana = base.manana.ninos.map((n) => ({ ...(ninos.get(n.id) || n), casa: etiquetaManana }));
  const diaSemanaHabil = (d) => ![0, 6].includes(parseDia(d).getDay());
  const avisosLista = [
    ...avisos(mapa, base.ninos, hoy, base.abiertos),
    ...avisos(mapaM, ninosManana, hoy, [])
      .filter((a) => a.tipo !== 'falta' || diaSemanaHabil(a.d))
      .map((a) => ({ ...a, turno: 'manana', txt: a.tipo === 'falta' ? 'No tiene reporte de la mañana de ayer' : `${a.txt} (mañana)` }))
  ];
  const nAvisos = avisosLista.filter((a) => a.tipo !== 'falta').length;

  const bajarExcel = async (nombre, hojas) => {
    setBajando(true);
    try {
      const out = await crearExcel(hojas, JSZip);
      descargar(out, nombreSeguro(`${nombre}.xlsx`), MIME.xlsx);
    } catch (e) {
      console.error(e);
      setError('No se pudo armar el Excel.');
    } finally {
      setBajando(false);
    }
  };

  const imprimir = () => {
    document.body.dataset.imp = 'reporte';
    const quitar = () => {
      delete document.body.dataset.imp;
      window.removeEventListener('afterprint', quitar);
    };
    window.addEventListener('afterprint', quitar);
    window.print();
    setTimeout(quitar, 1500);
  };

  const barraArriba = (
    <div className="rp-arriba rp-no-imp">
      <nav className="seg seg-wrap rp-tabs" aria-label="Partes de los reportes">
        {[
          ['hoy', 'Hoy'],
          ['nino', 'Por niño'],
          ['casa', 'Por casa'],
          ['avisos', 'Avisos']
        ].map(([k, t]) => (
          <button
            key={k}
            type="button"
            id={`rp-tab-${k}`}
            aria-pressed={vista === k && !informe}
            onClick={() => {
              setVista(k);
              setInforme(null);
            }}
          >
            {t}
            {k === 'avisos' && nAvisos > 0 && <span className="rp-n">{nAvisos}</span>}
          </button>
        ))}
      </nav>
      <button type="button" className="mini" id="rp-actualizar" onClick={cargar} disabled={cargando}>
        {cargando ? 'Cargando…' : 'Actualizar'}
      </button>
    </div>
  );

  let cuerpo = null;

  if (informe) {
    cuerpo = (
      <Informe
        inf={informe}
        mapa={mapaDe(informe.turno)}
        ninos={ninos}
        hoy={hoy}
        lista={(id, a, b) => lista(id, a, b, informe.turno)}
        nombreDe={nombreDe}
        onVolver={() => setInforme(null)}
        onImprimir={imprimir}
        onExcel={bajarExcel}
        bajando={bajando}
        onAbrir={(d, id) => abrir(d, id, informe.turno)}
      />
    );
  } else if (vista === 'hoy') {
    const ayer = sumarDias(hoy, -1);
    const grupos = [];
    for (const c of casas) {
      grupos.push({ c, ks: ninosDeCasa(c), m: mapa, turno: '' });
      if (c === base.manana.casa && ninosManana.length) grupos.push({ c: etiquetaManana, ks: ninosManana, m: mapaM, turno: 'manana' });
    }
    if (ninosManana.length && !casas.includes(base.manana.casa)) grupos.push({ c: etiquetaManana, ks: ninosManana, m: mapaM, turno: 'manana' });
    const cierra = diaHoy === hoy ? `Se puede llenar hasta mañana a las ${base.cierre}:00.` : base.abiertos.includes(diaHoy) ? `Se cierra hoy a las ${base.cierre}:00.` : 'Ya se cerró. Lo que falta quedó sin reporte.';
    cuerpo = (
      <>
        <div className="rp-fila">
          <div className="seg" role="group" aria-label="Día">
            <button type="button" id="rp-hoy-hoy" aria-pressed={diaHoy === hoy} onClick={() => setDiaHoy(hoy)}>
              Hoy
            </button>
            <button type="button" id="rp-hoy-ayer" aria-pressed={diaHoy === ayer} onClick={() => setDiaHoy(ayer)}>
              Ayer
            </button>
          </div>
          <label className="rp-fecha">
            <span className="sr">Otro día</span>
            <input type="date" id="rp-hoy-fecha" value={diaHoy} min={limite} max={hoy} onChange={(e) => e.target.value && setDiaHoy(e.target.value)} />
          </label>
          <span className="hint">
            {bonita(diaHoy)} · {cierra}
          </span>
        </div>
        <div className="rp-grid">
          {grupos.map(({ c, ks, m: mapa, turno }) => {
            const n = ks.filter((k) => mapa.get(clave(diaHoy, k.id))).length;
            const quien = [
              ...new Set(
                ks
                  .map((k) => mapa.get(clave(diaHoy, k.id)))
                  .filter(Boolean)
                  .map((r) => r.quien)
              )
            ];
            return (
              <article className="rp-card" key={c} data-casa={c}>
                <div className="rp-card-cab">
                  <h3>{c}</h3>
                  <b className={n === ks.length ? 'rp-ok' : 'rp-pend'}>
                    {n} de {ks.length}
                  </b>
                </div>
                <div className="rp-prog">
                  <span style={{ width: `${ks.length ? (n * 100) / ks.length : 0}%` }} />
                </div>
                <div className="rp-chips">
                  {ks.map((k) => (
                    <Chip key={k.id} k={k} r={mapa.get(clave(diaHoy, k.id))} d={diaHoy} onAbrir={(d, id) => abrir(d, id, turno)} />
                  ))}
                </div>
                <p className="hint">
                  {quien.length ? `Llenaron: ${quien.join(', ')}` : 'Nadie ha llenado todavía.'}
                  {turno === 'manana' && diaHoy === hoy ? ` Se llena hasta las ${base.manana.cierre}:00.` : ''}
                </p>
              </article>
            );
          })}
        </div>
        <p className="hint">Toca un niño para ver su reporte de ese día.</p>
      </>
    );
  } else if (vista === 'nino') {
    const k = ninos.get(ninoSel) || [...ninos.values()][0];
    if (!k) cuerpo = <p className="hint">Todavía no hay niños en la lista.</p>;
    else {
      const enMan = base.manana.ninos.some((n) => n.id === k.id) || [...mapaM.values()].some((r) => r.nino === k.id);
      const soloMan = !!k.soloManana;
      const tN = soloMan ? 'manana' : enMan ? turnoNino : '';
      const mapa = mapaDe(tN);
      const lista = (id, a, b) => diasDe(mapa, id, a, b > hoy ? hoy : b);
      const l = lista(k.id, ini, finV);
      const p = promedio(l);
      const pAnt = promedio(lista(k.id, sumarDias(ini, -largo), sumarDias(ini, -1)));
      const tend = p != null && pAnt != null ? Math.round((p - pAnt) * 10) / 10 : null;
      const queAnt = periodo === 'semana' ? 'la semana anterior' : periodo === 'mes' ? 'el mes anterior' : `los ${largo} días anteriores`;
      const fichas = porFicha(l);
      const celdas = [];
      const calFin = sumarDias(lunesDe(fin), 6);
      for (let d = lunesDe(ini); d <= calFin; d = sumarDias(d, 1)) {
        if (d < ini || d > fin) {
          celdas.push(<span key={d} className="rp-vacio" />);
          continue;
        }
        const r = mapa.get(clave(d, k.id));
        const c = r && !r.ausente ? colorDe(r.puntos) : null;
        const dn = parseDia(d).getDate();
        celdas.push(
          <button
            key={d}
            type="button"
            className={`${diaSel === d ? 'sel' : ''}`}
            style={c ? estiloColor(c) : undefined}
            disabled={d > hoy}
            onClick={() => setDiaSel(diaSel === d ? '' : d)}
            aria-label={`${bonita(d)}${r ? (r.ausente ? ', no estuvo' : `, ${r.puntos} puntos`) : ', sin reporte'}`}
            aria-pressed={diaSel === d}
          >
            <b className={dn === 1 || d === ini ? 'm' : ''}>{dn === 1 || d === ini ? corto(d) : dn}</b>
            {r ? (r.ausente ? '—' : r.puntos) : ''}
          </button>
        );
      }
      const sems = semanas(mapa, k.id, semHasta, 8);
      const det = diaSel ? l.filter(([d]) => d === diaSel) : [...l].reverse();
      const grupos = [];
      for (const it of det) {
        const lu = lunesDe(it[0]);
        let g = grupos[grupos.length - 1];
        if (!g || g.l !== lu) grupos.push((g = { l: lu, items: [] }));
        g.items.push(it);
      }
      const texto = (r) =>
        filtro === 'ficha'
          ? r.ficha
            ? `Ficha ${r.ficha.toLowerCase()}`
            : ''
          : filtro === 'salida'
            ? textoSalida(r.salida)
            : filtro === 'salud'
              ? r.enfermo === 'si'
                ? `Enfermo: ${textoSalud(r).replace(/^Sí: /, '')}`
                : ''
              : filtro === 'menstruacion'
                ? r.menstruacion === 'si'
                  ? 'Tuvo la menstruación'
                  : ''
                : r[filtro] || '';
      const meses = Array.from({ length: 12 }, (_, i) => {
        const d = parseDia(`${hoy.slice(0, 7)}-01`);
        d.setMonth(d.getMonth() - i);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      });
      const grupoCasas = [...casas, ...new Set([...ninos.values()].filter((n) => !n.fuera && !n.soloManana && n.casa && !casas.includes(n.casa)).map((n) => n.casa))];
      const fuera = [...ninos.values()].filter((n) => n.fuera);
      const soloManana = [...ninos.values()].filter((n) => n.soloManana && !n.fuera);
      cuerpo = (
        <>
          <div className="rp-fila rp-controles">
            <label className="campo">
              Niño
              <select
                id="rp-nino"
                value={k.id}
                onChange={(e) => {
                  setNinoSel(e.target.value);
                  setDiaSel('');
                }}
              >
                {grupoCasas.map((c) => (
                  <optgroup key={c} label={c}>
                    {ninosDeCasa(c).map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.nombre}
                      </option>
                    ))}
                  </optgroup>
                ))}
                {soloManana.length > 0 && (
                  <optgroup label={`Solo ${etiquetaManana}`}>
                    {soloManana.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.nombre}
                      </option>
                    ))}
                  </optgroup>
                )}
                {fuera.length > 0 && (
                  <optgroup label="Ya no están en la lista">
                    {fuera.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.nombre}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </label>
            {enMan && !soloMan && (
              <div className="campo">
                Reporte
                <div className="seg" role="group" aria-label="Qué reporte">
                  <button
                    type="button"
                    id="rp-t-dia"
                    aria-pressed={tN !== 'manana'}
                    onClick={() => {
                      setTurnoNino('');
                      setDiaSel('');
                    }}
                  >
                    Del día
                  </button>
                  <button
                    type="button"
                    id="rp-t-manana"
                    aria-pressed={tN === 'manana'}
                    onClick={() => {
                      setTurnoNino('manana');
                      setDiaSel('');
                    }}
                  >
                    De la mañana
                  </button>
                </div>
              </div>
            )}
            <div className="campo">
              Ver
              <div className="seg" role="group" aria-label="Periodo">
                {[
                  ['semana', 'Semana'],
                  ['mes', 'Mes'],
                  ['rango', 'Fechas']
                ].map(([v, t]) => (
                  <button
                    key={v}
                    type="button"
                    id={`rp-p-${v}`}
                    aria-pressed={periodo === v}
                    onClick={() => {
                      setPeriodo(v);
                      setDiaSel('');
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            {periodo === 'semana' && (
              <div className="rp-fila">
                <button
                  type="button"
                  className="mini"
                  id="rp-sem-ant"
                  onClick={() => {
                    setSemOff(semOff + 1);
                    setDiaSel('');
                  }}
                  disabled={sumarDias(ini, -7) < limite}
                >
                  ← Anterior
                </button>
                <button
                  type="button"
                  className="mini"
                  id="rp-sem-sig"
                  disabled={semOff === 0}
                  onClick={() => {
                    setSemOff(Math.max(0, semOff - 1));
                    setDiaSel('');
                  }}
                >
                  Siguiente →
                </button>
              </div>
            )}
            {periodo === 'mes' && (
              <label className="campo">
                Mes
                <select
                  id="rp-mes"
                  value={mes}
                  onChange={(e) => {
                    setMes(e.target.value);
                    setDiaSel('');
                  }}
                >
                  {meses.map((m) => (
                    <option key={m} value={m}>
                      {nombreMes(m)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {periodo === 'rango' && (
              <>
                <label className="campo">
                  Desde
                  <input type="date" id="rp-desde" value={desde} min={limite} max={hoy} onChange={(e) => e.target.value && (setDesde(e.target.value), setDiaSel(''))} />
                </label>
                <label className="campo">
                  Hasta
                  <input type="date" id="rp-hasta" value={hasta} min={limite} max={hoy} onChange={(e) => e.target.value && (setHasta(e.target.value), setDiaSel(''))} />
                </label>
              </>
            )}
            <button type="button" className="dl ghost" id="rp-informe" onClick={() => setInforme({ tipo: 'nino', id: k.id, ini, fin, periodo, turno: tN })}>
              {periodo === 'semana' ? 'Informe semanal' : periodo === 'mes' ? 'Informe mensual' : 'Informe de estas fechas'}
            </button>
          </div>
          <div className="rp-dos">
            <div className="rp-col">
              <article className="rp-card">
                <h3>
                  {k.nombre} · {tN === 'manana' ? etiquetaManana : k.casa}
                </h3>
                <p className="hint">{nombreRango(periodo, ini, fin)}</p>
                <div className="rp-kpis">
                  <div>
                    <b id="rp-promedio">{p ?? '—'}</b>
                    <span>promedio de puntos</span>
                  </div>
                  <div>
                    <b className={tend != null && tend <= -1 ? 'rp-mal' : tend != null && tend >= 1 ? 'rp-bien' : ''}>{tend == null ? '—' : `${tend > 0 ? '▲' : tend < 0 ? '▼' : '='} ${Math.abs(tend)}`}</b>
                    <span>frente a {queAnt}</span>
                  </div>
                  <div>
                    <b>{fichas.reduce((a, x) => a + x.n, 0)}</b>
                    <span>fichas de la escuela</span>
                  </div>
                </div>
                <div className={`rp-cal${periodo === 'semana' ? ' grande' : ''}`} id="rp-cal">
                  {SEMANA.map((d) => (
                    <span key={d} className="rp-dn">
                      {d}
                    </span>
                  ))}
                  {celdas}
                </div>
                <p className="hint">Toca un día para ver solo ese reporte. “—” es que no estuvo en la casa.</p>
              </article>
              <article className="rp-card">
                <h3>Semana por semana</h3>
                <p className="hint">Las últimas 8 semanas. Toca una para ver sus reportes.</p>
                <div className="rp-sems" id="rp-sems">
                  {sems.map((s) => {
                    const pr = promedio(s.lista);
                    const nf = s.lista.filter(([, r]) => r.ficha).length;
                    return (
                      <button
                        key={s.l}
                        type="button"
                        className={`rp-semrow${periodo === 'semana' && s.l === ini ? ' on' : ''}`}
                        onClick={() => {
                          setPeriodo('semana');
                          setSemOff(Math.round(diasEntre(s.l, lunesDe(hoy)) / 7));
                          setDiaSel('');
                        }}
                      >
                        <span>
                          {corto(s.l)} – {corto(s.f)}
                        </span>
                        <span className="rp-dots" aria-hidden="true">
                          {s.dias.map((d) => {
                            const r = mapa.get(clave(d, k.id));
                            if (!r || d > hoy) return <i key={d} className="d0" />;
                            if (r.ausente) return <i key={d} className="dx" />;
                            return <i key={d} style={{ background: colorDe(r.puntos).c }} />;
                          })}
                        </span>
                        <b>{pr ?? '—'}</b>
                        <span className="hint">{nf ? `${nf} ficha${nf > 1 ? 's' : ''}` : ''}</span>
                      </button>
                    );
                  })}
                </div>
              </article>
              <article className="rp-card">
                <h3>Días por color</h3>
                <Barras lista={l} />
                <h3 className="rp-sub">Fichas de la escuela</h3>
                <div className="rp-chips">
                  {fichas.map((x) => (
                    <span key={x.f} className="rp-chip fuera">
                      {x.f}: <b>{x.n}</b>
                    </span>
                  ))}
                </div>
              </article>
            </div>
            <article className="rp-card rp-textos">
              <div className="rp-card-cab">
                <h3>{diaSel ? bonita(diaSel) : `Reportes · ${nombreRango(periodo, ini, fin)}`}</h3>
                {diaSel && (
                  <button type="button" className="mini" onClick={() => setDiaSel('')}>
                    Ver todos
                  </button>
                )}
              </div>
              <div className="rp-chips rp-filtros" role="group" aria-label="Qué mostrar">
                {FILTROS.map(([v, t]) => (
                  <button key={v} type="button" className="chip" data-filtro={v} aria-pressed={filtro === v} onClick={() => setFiltro(v)}>
                    {t}
                  </button>
                ))}
              </div>
              <div className="rp-lista" id="rp-lista">
                {grupos.map((g) => {
                  const its = filtro === 'todo' ? g.items : g.items.filter(([, r]) => !r.ausente && texto(r));
                  if (!its.length) return null;
                  return (
                    <section key={g.l}>
                      <h4 className="rp-gh">
                        Semana del {corto(g.l)} al {corto(sumarDias(g.l, 6))}
                      </h4>
                      {filtro === 'todo' ? (
                        its.map(([d, r]) => <Tarjeta key={d} d={d} r={r} onBorrar={borrarSi} />)
                      ) : (
                        <ul className="rp-lt">
                          {its.map(([d, r]) => (
                            <li key={d}>
                              <i style={{ background: colorDe(r.puntos).c }} aria-hidden="true" />
                              <span className="f">{diaCorto(d)}</span>
                              <span>{texto(r)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>
                  );
                })}
                {!grupos.some((g) => (filtro === 'todo' ? g.items : g.items.filter(([, r]) => !r.ausente && texto(r))).length) && <p className="hint">No hay reportes con eso en estas fechas.</p>}
              </div>
            </article>
          </div>
        </>
      );
    }
  } else if (vista === 'casa') {
    const finCV = finC > hoy ? hoy : finC;
    const esMan = casaSel === etiquetaManana;
    const tC = esMan ? 'manana' : '';
    const mapa = mapaDe(tC);
    const lista = (id, a, b) => diasDe(mapa, id, a, b > hoy ? hoy : b);
    const ids = new Set((esMan ? ninosManana : ninosDeCasa(casaSel)).map((n) => n.id));
    for (const r of mapa.values()) if ((esMan || r.casa === casaSel) && r.fecha >= iniC && r.fecha <= finCV) ids.add(r.nino);
    const chipsCasas = [];
    for (const c of casas) {
      chipsCasas.push(c);
      if (c === base.manana.casa && (ninosManana.length || mapaM.size)) chipsCasas.push(etiquetaManana);
    }
    if ((ninosManana.length || mapaM.size) && !chipsCasas.includes(etiquetaManana)) chipsCasas.push(etiquetaManana);
    const ks = [...ids].map((id) => ninos.get(id) || { id, nombre: id }).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    const meses = Array.from({ length: 12 }, (_, i) => {
      const d = parseDia(`${hoy.slice(0, 7)}-01`);
      d.setMonth(d.getMonth() - i);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    });
    cuerpo = (
      <>
        <div className="rp-fila rp-controles">
          <div className="rp-chips" role="group" aria-label="Casa">
            {chipsCasas.map((c) => (
              <button key={c} type="button" className="chip" data-casa={c} aria-pressed={c === casaSel} onClick={() => setCasaSel(c)}>
                {c}
              </button>
            ))}
          </div>
          <div className="seg" role="group" aria-label="Periodo">
            <button type="button" id="rp-c-semana" aria-pressed={perCasa === 'semana'} onClick={() => setPerCasa('semana')}>
              Semana
            </button>
            <button type="button" id="rp-c-mes" aria-pressed={perCasa === 'mes'} onClick={() => setPerCasa('mes')}>
              Mes
            </button>
          </div>
          {perCasa === 'semana' ? (
            <div className="rp-fila">
              <button type="button" className="mini" id="rp-c-ant" onClick={() => setSemCasa(semCasa + 1)} disabled={sumarDias(iniC, -7) < limite}>
                ← Semana anterior
              </button>
              <button type="button" className="mini" id="rp-c-sig" disabled={semCasa === 0} onClick={() => setSemCasa(Math.max(0, semCasa - 1))}>
                Siguiente →
              </button>
            </div>
          ) : (
            <select className="rp-sel" id="rp-c-mes-sel" value={mesCasa} onChange={(e) => setMesCasa(e.target.value)} aria-label="Mes">
              {meses.map((m) => (
                <option key={m} value={m}>
                  {nombreMes(m)}
                </option>
              ))}
            </select>
          )}
          <button type="button" className="dl ghost" id="rp-c-informe" onClick={() => setInforme({ tipo: 'casa', casa: casaSel, ids: ks.map((x) => x.id), ini: iniC, fin: finC, periodo: perCasa, turno: tC })}>
            Informe de la casa
          </button>
        </div>
        <article className="rp-card">
          <h3>
            {casaSel} · {nombreRango(perCasa, iniC, finC)}
          </h3>
          {perCasa === 'semana' ? (
            <TablaSemanas
              filas={ks.map((k) => ({
                key: k.id,
                id: k.id,
                titulo: true,
                cabeza: (
                  <button type="button" className="rp-lnk" onClick={() => verHistoria(k.id, iniC, tC)}>
                    {k.nombre}
                  </button>
                ),
                dias: Array.from({ length: 7 }, (_, j) => sumarDias(iniC, j))
              }))}
              mapa={mapa}
              hoy={hoy}
              onAbrir={(d, id) => abrir(d, id, tC)}
              ini={iniC}
              fin={finCV}
            />
          ) : (
            <ResumenNinos ks={ks} lista={(id) => lista(id, iniC, finCV)} onNino={(id) => verHistoria(id, finCV, tC)} />
          )}
          <p className="hint">{perCasa === 'semana' ? '• = recibió ficha de la escuela ese día. Toca un día para ver el reporte, o el nombre para ver toda su historia.' : 'Toca el nombre para ver toda su historia.'}</p>
        </article>
      </>
    );
  } else {
    cuerpo = (
      <>
        <p className="hint">
          La app los revisa sola: 3 días seguidos en naranja o rojo, un día en rojo en la última semana (con su motivo), una ficha grave o muy grave en la última semana, un niño que bajó 2 puntos o más frente a la semana anterior, y reportes que
          faltaron ayer. Los del turno de la mañana se revisan aparte (los faltantes, solo de lunes a viernes).
        </p>
        <div className="rp-grid" id="rp-avisos">
          {avisosLista.map((a, i) => (
            <article key={i} className={`rp-card rp-aviso ${a.tipo}`}>
              <span className="rp-aviso-ic" aria-hidden="true">
                {a.tipo === 'racha' ? '!' : a.tipo === 'rojo' ? 'R' : a.tipo === 'ficha' ? 'F' : a.tipo === 'baja' ? '▼' : '?'}
              </span>
              <div>
                <b>{a.k.nombre}</b> · {a.k.casa}
                <br />
                {a.txt}
                {a.d && (
                  <>
                    <br />
                    <span className="hint">{bonita(a.d)}</span>
                  </>
                )}
                <div className="rp-fila">
                  {a.d && (
                    <button type="button" className="mini" onClick={() => abrir(a.d, a.k.id, a.turno || '')}>
                      Ver reporte
                    </button>
                  )}
                  <button type="button" className="mini" onClick={() => verHistoria(a.k.id, a.d || hoy, a.turno || '')}>
                    Ver niño
                  </button>
                </div>
              </div>
            </article>
          ))}
          {!avisosLista.length && <p className="hint">No hay avisos. Todo en orden.</p>}
        </div>
      </>
    );
  }

  const m = modal ? { r: mapaDe(modal.turno).get(clave(modal.d, modal.id)), k: ninos.get(modal.id) || { id: modal.id, nombre: modal.id, casa: '' }, man: modal.turno === 'manana' } : null;

  return (
    <div className="rp">
      {barraArriba}
      {error && (
        <div className="alert bad rp-no-imp" role="alert">
          {error}
        </div>
      )}
      {cuerpo}
      {modal && (
        <div className="rp-modal" role="dialog" aria-modal="true" aria-labelledby="rp-modal-t" onClick={(e) => e.target === e.currentTarget && cerrarModal()}>
          <div className="rp-card rp-modal-caja">
            <div className="rp-card-cab">
              <h3 id="rp-modal-t">
                {m.k.nombre}
                {m.man ? ` · ${etiquetaManana}` : m.k.casa ? ` · ${m.k.casa}` : ''}
              </h3>
              <button type="button" className="mini" id="rp-modal-x" onClick={cerrarModal} autoFocus>
                Cerrar
              </button>
            </div>
            {m.r ? (
              <Tarjeta key={`${modal.d}|${modal.id}|${modal.turno}`} d={modal.d} r={m.r} onBorrar={borrarSi} />
            ) : (
              <article className="rp-rep">
                <h4>{bonita(modal.d)}</h4>
                <p className="hint">
                  {m.man
                    ? modal.d === hoy && base.manana.abierta
                      ? `Todavía no tiene reporte de la mañana. Se puede llenar hasta hoy a las ${base.manana.cierre}:00.`
                      : 'Nadie llenó el reporte de la mañana de este día.'
                    : base.abiertos.includes(modal.d)
                      ? `Todavía no tiene reporte. Se puede llenar hasta ${modal.d === hoy ? 'mañana' : 'hoy'} a las ${base.cierre}:00.`
                      : 'Nadie llenó el reporte de este día.'}
                </p>
              </article>
            )}
            <button type="button" className="dl ghost" id="rp-modal-historia" onClick={() => verHistoria(modal.id, modal.d, modal.turno)}>
              Ver toda la historia de {m.k.nombre.split(' ')[0]}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ResumenNinos({ ks, lista, onNino }) {
  return (
    <div className="rp-scroll">
      <table className="rp-res">
        <thead>
          <tr>
            <th>Niño</th>
            <th>Prom.</th>
            {COLORES.map((c) => (
              <th key={c.k}>
                <span className="rp-dot" style={{ background: c.c }} aria-hidden="true" /> {c.n}
              </th>
            ))}
            <th>No estuvo</th>
            <th>Fichas</th>
          </tr>
        </thead>
        <tbody>
          {ks.map((k) => {
            const l = lista(k.id);
            const cuenta = porColor(l);
            return (
              <tr key={k.id}>
                <td>
                  <button type="button" className="rp-lnk" onClick={() => onNino(k.id)}>
                    {k.nombre}
                  </button>
                </td>
                <td>
                  <b>{promedio(l) ?? '—'}</b>
                </td>
                {cuenta.map((x) => (
                  <td key={x.c.k}>{x.n || ''}</td>
                ))}
                <td>{l.filter(([, r]) => r.ausente).length || ''}</td>
                <td>{l.filter(([, r]) => r.ficha).length || ''}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Informe({ inf, mapa, ninos, hoy, lista, nombreDe, onVolver, onImprimir, onExcel, bajando, onAbrir }) {
  const finV = inf.fin > hoy ? hoy : inf.fin;
  const ids = inf.tipo === 'nino' ? [inf.id] : inf.ids;
  const todo = ids.flatMap((id) => lista(id, inf.ini, finV));
  const titulo = `${inf.periodo === 'semana' ? 'Informe semanal' : inf.periodo === 'mes' ? 'Informe mensual' : 'Informe'} de ${inf.tipo === 'nino' ? nombreDe(inf.id) : inf.casa}`;
  const k = inf.tipo === 'nino' ? ninos.get(inf.id) : null;
  const lunes = [];
  for (let l = lunesDe(inf.ini); l <= finV; l = sumarDias(l, 7)) lunes.push(l);
  const excel = () => {
    const ordenados = ids.flatMap((id) => lista(id, inf.ini, finV).map(([d, r]) => [d, { ...r, nino: id }])).sort((a, b) => (a[0] === b[0] ? nombreDe(a[1].nino).localeCompare(nombreDe(b[1].nino), 'es') : a[0] < b[0] ? -1 : 1));
    const hojas = [{ nombre: 'Reportes', columnas: COLUMNAS_EXCEL, filas: filasExcel(ordenados, (r) => nombreDe(r.nino)) }];
    if (inf.tipo === 'casa')
      hojas.unshift({
        nombre: 'Resumen',
        columnas: [{ t: 'Niño', w: 24 }, { t: 'Promedio', w: 10 }, ...COLORES.map((c) => ({ t: c.n, w: 10 })), { t: 'No estuvo', w: 10 }, { t: 'Fichas', w: 8 }],
        filas: ids.map((id) => {
          const l = lista(id, inf.ini, finV);
          return [nombreDe(id), promedio(l) ?? '', ...porColor(l).map((x) => x.n), l.filter(([, r]) => r.ausente).length, l.filter(([, r]) => r.ficha).length];
        }),
        filtro: false
      });
    onExcel(`${titulo} ${inf.ini} a ${finV}`, hojas);
  };
  return (
    <article className="rp-card rp-informe" id="rp-informe-hoja">
      <div className="rp-card-cab">
        <h2>{titulo}</h2>
        <div className="rp-fila rp-no-imp">
          <button type="button" className="mini" id="rp-inf-volver" onClick={onVolver}>
            ← Volver
          </button>
          <button type="button" className="mini" id="rp-inf-imprimir" onClick={onImprimir}>
            Imprimir o PDF
          </button>
          <button type="button" className="mini solid" id="rp-inf-excel" onClick={excel} disabled={bajando}>
            {bajando ? 'Armando…' : 'Descargar Excel'}
          </button>
        </div>
      </div>
      <p className="hint">
        {inf.tipo === 'nino' ? `${k ? k.casa : ''} · ` : ''}
        {nombreRango(inf.periodo, inf.ini, inf.fin)} · Confidencial: solo para dirección y psicología.
      </p>
      <div className="rp-kpis">
        <div>
          <b>{promedio(todo) ?? '—'}</b>
          <span>promedio de puntos</span>
        </div>
        <div>
          <b>{todo.filter(([, r]) => !r.ausente).length}</b>
          <span>días con reporte</span>
        </div>
        <div>
          <b>{todo.filter(([, r]) => r.ausente).length}</b>
          <span>días fuera de la casa</span>
        </div>
        <div>
          <b>{todo.filter(([, r]) => r.ficha).length}</b>
          <span>fichas de la escuela</span>
        </div>
      </div>
      <Barras lista={todo} />
      {inf.tipo === 'nino' ? (
        <>
          <h3 className="rp-sub">Semana por semana</h3>
          <TablaSemanas
            filas={lunes.map((l) => ({ key: l, id: inf.id, cabeza: `${corto(l)} – ${corto(sumarDias(l, 6))}`, dias: Array.from({ length: 7 }, (_, j) => sumarDias(l, j)) }))}
            mapa={mapa}
            hoy={hoy}
            onAbrir={onAbrir}
            ini={inf.ini}
            fin={finV}
          />
          <p className="hint">• = recibió ficha de la escuela ese día.</p>
          <h3 className="rp-sub">Reportes día por día</h3>
          {[...lunes].reverse().map((l) => {
            const its = lista(inf.id, l < inf.ini ? inf.ini : l, sumarDias(l, 6) > finV ? finV : sumarDias(l, 6)).reverse();
            return its.length ? (
              <section key={l} className="rp-inf-sem">
                <h4 className="rp-gh">
                  Semana del {corto(l)} al {corto(sumarDias(l, 6))}
                </h4>
                {its.map(([d, r]) => (
                  <Tarjeta key={d} d={d} r={r} />
                ))}
              </section>
            ) : null;
          })}
        </>
      ) : (
        <>
          <h3 className="rp-sub">Cada niño</h3>
          {inf.periodo === 'semana' ? (
            <TablaSemanas filas={ids.map((id) => ({ key: id, id, titulo: true, cabeza: nombreDe(id), dias: Array.from({ length: 7 }, (_, j) => sumarDias(inf.ini, j)) }))} mapa={mapa} hoy={hoy} onAbrir={onAbrir} ini={inf.ini} fin={finV} />
          ) : (
            <ResumenNinos ks={ids.map((id) => ({ id, nombre: nombreDe(id) }))} lista={(id) => lista(id, inf.ini, finV)} onNino={() => {}} />
          )}
          <h3 className="rp-sub">Reportes de cada niño</h3>
          {ids.map((id) => {
            const its = lista(id, inf.ini, finV).reverse();
            return its.length ? (
              <section key={id} className="rp-inf-sem">
                <h4 className="rp-gh">{nombreDe(id)}</h4>
                {its.map(([d, r]) => (
                  <Tarjeta key={d} d={d} r={r} />
                ))}
              </section>
            ) : null;
          })}
        </>
      )}
    </article>
  );
}
