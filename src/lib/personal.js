import { fold, squash, MESES } from './text.js';
import { limpiarAus } from './ausencias.js';

export const CASAS = ['Casa 1', 'Casa 2', 'Casa 3', 'Casa 4', 'Casa Esther'];

export const PERSONAL_BASE = [
  { id: 'miguel', nombre: 'Miguel', alias: ['miguel'], fijo: true, casa: 'Casa 1' },
  { id: 'patricia', nombre: 'Paty', alias: ['patricia', 'paty', 'pa'], fijo: true, casa: 'Casa 1' },
  { id: 'julian', nombre: 'Julián', alias: ['julian', 'julia'], fijo: true, casa: 'Casa 2' },
  { id: 'alejandra', nombre: 'Alejandra', alias: ['alejandra'], fijo: true, casa: 'Casa 2' },
  { id: 'tania', nombre: 'Tania', alias: ['tania'], fijo: true, casa: 'Casa 3' },
  { id: 'marivid', nombre: 'Marivid', alias: ['marivid', 'marivi', 'mariv'], fijo: true, casa: 'Casa 3' },
  { id: 'viviana', nombre: 'Viviana', alias: ['viviana', 'vivia', 'vivi'], fijo: true, casa: 'Casa 4' },
  { id: 'devimar', nombre: 'Devimar', alias: ['devimar'], fijo: true, casa: 'Casa Esther' },
  { id: 'yazmira', nombre: 'Yazmira', alias: ['yazmira', 'yazmi'] },
  { id: 'mayra', nombre: 'Mayra', alias: ['mayra'] },
  { id: 'yvelice', nombre: 'Yvelice', alias: ['yvelice', 'ivelice', 'yvelic', 'yveli', 'yvel'] },
  { id: 'myriam', nombre: 'Myriam', alias: ['myriam', 'myrian', 'miriam', 'myr'] },
  { id: 'wendy', nombre: 'Wendy', alias: ['wendy', 'wendi', 'wend'] },
  { id: 'magali', nombre: 'Magali', alias: ['magali', 'maga'] },
  { id: 'dayanith', nombre: 'Dayanith', alias: ['dayanith', 'dayaith', 'dayanit', 'dayani', 'dayan'] },
  { id: 'moises', nombre: 'Moisés', alias: ['moises', 'moise', 'mois'] },
  { id: 'marlene', nombre: 'Marlene', alias: ['marlene', 'marlen', 'marle'] },
  { id: 'coro', nombre: 'Coro', alias: ['coro'] },
  { id: 'jauna', nombre: 'Jauna', alias: ['jauna'] },
  { id: 'ingrit', nombre: 'Ingrit', alias: ['ingrit', 'ingrid'] }
];

const KEY = 'oficina-hacienda.personal.v1';
const SACADOS = new Set(['fredy']);

export function slug(s) {
  return fold(s).replace(/[^a-z0-9]+/g, '').slice(0, 24) || 'persona';
}

export function normalizarPersonal(guardado) {
  const porId = new Map(PERSONAL_BASE.map((p) => [p.id, { ...p, alias: [...p.alias], completo: '', cedula: '', aus: [] }]));
  if (Array.isArray(guardado)) {
    for (const g of guardado) {
      if (!g || typeof g.id !== 'string' || !g.id) continue;
      if (SACADOS.has(g.id) && !g.hor && !(Array.isArray(g.aus) && g.aus.length)) continue;
      const base = porId.get(g.id) || { id: g.id, nombre: g.nombre || g.id, alias: [], fijo: false, casa: '' };
      porId.set(g.id, {
        ...base,
        nombre: typeof g.nombre === 'string' && g.nombre.trim() ? g.nombre.trim() : base.nombre,
        alias: Array.from(new Set([...(base.alias || []), ...(Array.isArray(g.alias) ? g.alias : [])].map(squash).filter(Boolean))),
        fijo: typeof g.fijo === 'boolean' ? g.fijo : !!base.fijo,
        casa: typeof g.casa === 'string' ? g.casa : base.casa || '',
        completo: typeof g.completo === 'string' ? g.completo : '',
        cedula: typeof g.cedula === 'string' ? g.cedula : '',
        hasta: esMes(g.hasta) ? g.hasta : '',
        area: mismoNombreArea(g.area, AREA_CASAS) ? '' : limpiarArea(g.area),
        aus: limpiarAus(g.aus),
        hor: g.hor && typeof g.hor === 'object' ? g.hor : undefined
      });
    }
  }
  return Array.from(porId.values());
}

export function cargarPersonal() {
  let guardado = [];
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) guardado = JSON.parse(raw);
  } catch {
    guardado = [];
  }
  return normalizarPersonal(guardado);
}

export function guardarPersonal(lista) {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify(lista.map(({ id, nombre, alias, fijo, casa, completo, cedula, hasta, aus, hor, area }) => ({ id, nombre, alias, fijo, casa, completo, cedula, hasta, aus, hor, ...(area ? { area } : {}) })))
    );
    return true;
  } catch {
    return false;
  }
}

export function personaDeNombreCompleto(lista, completo) {
  const tokens = fold(completo).split(/[^a-z]+/).filter(Boolean);
  for (const p of lista) {
    const al = [p.id, ...p.alias].filter((a) => a.length >= 3);
    if (tokens.some((t) => al.includes(t))) return p;
  }
  return null;
}

export function cedulaValida(c) {
  return /^\d{10}$/.test(String(c || ''));
}

export function fusionarPersonas(lista, personas) {
  const nueva = lista.map((p) => ({ ...p, alias: [...(p.alias || [])] }));
  let agregadas = 0;
  let actualizadas = 0;
  for (const per of personas) {
    const yaPorCedula = nueva.find((p) => p.cedula && p.cedula === per.cedula);
    const p = yaPorCedula || personaDeNombreCompleto(nueva, per.completo);
    if (p) {
      if (p.completo !== per.completo || p.cedula !== per.cedula) actualizadas++;
      p.completo = per.completo;
      p.cedula = per.cedula;
    } else {
      const tokens = fold(per.completo).split(/[^a-z]+/).filter(Boolean);
      let id = slug(per.completo);
      while (nueva.some((x) => x.id === id)) id += 'x';
      nueva.push({ id, nombre: per.completo, alias: tokens.filter((t) => t.length >= 4), fijo: false, casa: '', completo: per.completo, cedula: per.cedula });
      agregadas++;
    }
  }
  return { lista: nueva, agregadas, actualizadas };
}

const limpiarArea = (a) => (typeof a === 'string' ? a.replace(/\s+/g, ' ').trim().slice(0, 40) : '');
export const AREA_CASAS = 'Casas';
export const esDeOtraArea = (p) => !!(p && p.area);
export const areaDe = (p) => (p && p.area) || AREA_CASAS;
export const mismoNombreArea = (a, b) => fold(String(a || '')).replace(/[^a-z0-9]/g, '') === fold(String(b || '')).replace(/[^a-z0-9]/g, '');
export const nombreArea = (a) => {
  const t = limpiarArea(a);
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : '';
};

export function nuevaPersonaArea(lista, nombre, area) {
  const n = String(nombre || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  let id = slug(n);
  while (lista.some((x) => x.id === id)) id += 'x';
  return { id, nombre: n, alias: [squash(n)].filter(Boolean), fijo: false, casa: '', completo: '', cedula: '', area: nombreArea(area) || 'Otra área' };
}

export function nuevaPersona(lista, nombre, alias = []) {
  let id = slug(nombre);
  while (lista.some((x) => x.id === id)) id += 'x';
  return { id, nombre: nombre.trim(), alias: Array.from(new Set(alias.map(squash).filter(Boolean))), fijo: false, casa: '', completo: '', cedula: '' };
}

const esMes = (m) => typeof m === 'string' && /^\d{4}-\d{2}$/.test(m);
export const mesDe = (fecha) => `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}`;
export const mesHoy = () => mesDe(new Date());
export function sumarMes(mes, n) {
  const d = new Date(+mes.slice(0, 4), +mes.slice(5, 7) - 1 + n, 1);
  return mesDe(d);
}
export const nombreMes = (mes) => `${MESES[+mes.slice(5, 7) - 1]} ${mes.slice(0, 4)}`;
export const trabajaEn = (p, mes) => !p.hasta || p.hasta >= mes;
export const fijoEn = (p, mes) => !!p.fijo && trabajaEn(p, mes);

export function sincronizarConHorario(lista, config) {
  if (!config || !Array.isArray(config.personal)) return lista;
  const nueva = lista.map((p) => ({ ...p }));
  let cambio = false;
  for (const h of config.personal) {
    if (!h || !h.id || !h.n) continue;
    const casa = h.rol === 'padre' && Array.isArray(h.casas) && h.casas.length === 1 ? h.casas[0] : '';
    const snap = { n: h.n, rol: h.rol, casa, hasta: esMes(h.hasta) ? h.hasta : '' };
    const llave = fold(h.n).replace(/[^a-z]/g, '');
    const mismoId = nueva.find((x) => x.id === h.id);
    if (mismoId && mismoId.area) continue;
    let p = mismoId || nueva.find((x) => !x.hor && !x.area && fold(x.nombre).replace(/[^a-z]/g, '') === llave);
    if (!p) {
      let id = h.id;
      while (nueva.some((x) => x.id === id)) id += 'x';
      nueva.push({ id, nombre: h.n, alias: [squash(h.n)].filter(Boolean), fijo: h.rol === 'padre', casa, completo: '', cedula: '', hasta: snap.hasta, hor: snap });
      cambio = true;
      continue;
    }
    const antes = p.hor;
    if (antes && antes.n === snap.n && antes.rol === snap.rol && antes.casa === snap.casa && antes.hasta === snap.hasta) continue;
    if (!antes) {
      if (snap.hasta && !p.hasta) p.hasta = snap.hasta;
    } else {
      if (antes.n !== snap.n) {
        p.nombre = h.n;
        p.alias = Array.from(new Set([...(p.alias || []), squash(h.n)].filter(Boolean)));
      }
      if (antes.rol !== snap.rol || antes.casa !== snap.casa) {
        p.fijo = h.rol === 'padre' ? true : antes.rol === 'padre' ? false : p.fijo;
        p.casa = casa;
      }
      if (antes.hasta !== snap.hasta) p.hasta = snap.hasta;
    }
    p.hor = snap;
    cambio = true;
  }
  return cambio ? nueva : lista;
}
