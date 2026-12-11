import { idDelScript } from './encuestas.js';

export const COLORES = [
  { k: 'azul', n: 'Azul', min: 9, rango: '9 y 10', c: '#2f6db5', tx: '#ffffff' },
  { k: 'verde', n: 'Verde', min: 6, rango: '6 a 8', c: '#267a4c', tx: '#ffffff' },
  { k: 'amarillo', n: 'Amarillo', min: 4, rango: '4 y 5', c: '#e3b21f', tx: '#2a2100' },
  { k: 'naranja', n: 'Naranja', min: 2, rango: '2 y 3', c: '#ec7a26', tx: '#2a1300' },
  { k: 'rojo', n: 'Rojo', min: 0, rango: '0 y 1', c: '#c73a3a', tx: '#ffffff' }
];
export const colorDe = (p) => COLORES.find((c) => p >= c.min) || COLORES[COLORES.length - 1];
export const FICHAS = ['Muy leve', 'Leve', 'Grave', 'Muy grave'];
export const MOTIVOS = ['Visita familiar', 'Hospital o cita médica', 'Salida autorizada', 'Otro'];
export const SINTOMAS = ['Resfriado', 'Dolor de garganta', 'Dolor de barriga', 'Fiebre', 'Otro'];
export const HORA_CIERRE = 9;

const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const DIAS_L = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const pad = (n) => String(n).padStart(2, '0');

export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseDia = (s) => {
  const [y, m, d] = String(s).split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const sumarDias = (s, n) => {
  const d = parseDia(s);
  d.setDate(d.getDate() + n);
  return ymd(d);
};
export const lunesDe = (s) => sumarDias(s, -((parseDia(s).getDay() + 6) % 7));
export const diasEntre = (a, b) => Math.round((parseDia(b) - parseDia(a)) / 86400000);
export const corto = (s) => {
  const d = parseDia(s);
  return `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}`;
};
export const diaCorto = (s) => `${DIAS[parseDia(s).getDay()]} ${corto(s)}`;
export const diaSemana = (s) => DIAS[parseDia(s).getDay()];
export const bonita = (s) => {
  const d = parseDia(s);
  return `${DIAS_L[d.getDay()][0].toUpperCase()}${DIAS_L[d.getDay()].slice(1)} ${d.getDate()} de ${MESES[d.getMonth()]}`;
};
export const nombreMes = (mes) => {
  const [y, m] = mes.split('-').map(Number);
  return `${MESES[m - 1][0].toUpperCase()}${MESES[m - 1].slice(1)} ${y}`;
};
export const finDeMes = (mes) => {
  const [y, m] = mes.split('-').map(Number);
  return ymd(new Date(y, m, 0));
};

export const clave = (fecha, nino) => `${fecha}|${nino}`;

export function guardarEnMapa(mapa, lista) {
  const m = new Map(mapa);
  for (const r of lista || []) if (r && r.fecha && r.nino) m.set(clave(r.fecha, r.nino), r);
  return m;
}

export function diasDe(mapa, id, desde, hasta) {
  const out = [];
  for (let d = desde; d <= hasta; d = sumarDias(d, 1)) {
    const r = mapa.get(clave(d, id));
    if (r) out.push([d, r]);
  }
  return out;
}

export function promedio(lista) {
  const v = lista.filter(([, r]) => !r.ausente && Number.isFinite(r.puntos)).map(([, r]) => r.puntos);
  return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null;
}

export function porColor(lista) {
  return COLORES.map((c) => ({ c, n: lista.filter(([, r]) => !r.ausente && colorDe(r.puntos) === c).length }));
}

export function porFicha(lista) {
  return FICHAS.map((f) => ({ f, n: lista.filter(([, r]) => r.ficha === f).length }));
}

export function semanas(mapa, id, hasta, n) {
  const out = [];
  let l = lunesDe(hasta);
  for (let i = 0; i < n; i++) {
    const f = sumarDias(l, 6);
    out.push({ l, f, dias: Array.from({ length: 7 }, (_, j) => sumarDias(l, j)), lista: diasDe(mapa, id, l, f) });
    l = sumarDias(l, -7);
  }
  return out;
}

export function rango(periodo, { hoy, semOff = 0, mes, desde, hasta }) {
  if (periodo === 'semana') {
    const ini = sumarDias(lunesDe(hoy), -7 * semOff);
    return [ini, sumarDias(ini, 6)];
  }
  if (periodo === 'mes') return [`${mes}-01`, finDeMes(mes)];
  const a = desde || hoy;
  const b = hasta || hoy;
  return a <= b ? [a, b] : [b, a];
}

export function nombreRango(periodo, ini, fin) {
  if (periodo === 'semana') return `Semana del ${diaCorto(ini)} al ${diaCorto(fin)}`;
  if (periodo === 'mes') return nombreMes(ini.slice(0, 7));
  return `Del ${corto(ini)} al ${corto(fin)}`;
}

export function avisos(mapa, ninos, hoy, abiertos) {
  const out = [];
  const ayer = sumarDias(hoy, -1);
  for (const k of ninos) {
    let racha = 0;
    for (let i = 1; i <= 14; i++) {
      const r = mapa.get(clave(sumarDias(hoy, -i), k.id));
      if (r && r.ausente) continue;
      if (r && r.puntos < 4) racha++;
      else break;
    }
    if (racha >= 3) out.push({ k, tipo: 'racha', txt: `${racha} días seguidos en naranja o rojo`, d: '' });
    for (let i = 0; i <= 7; i++) {
      const d = sumarDias(hoy, -i);
      const r = mapa.get(clave(d, k.id));
      if (r && !r.ausente && r.puntos < 2) {
        out.push({ k, tipo: 'rojo', txt: r.motivoRojo ? `En rojo: ${r.motivoRojo.length > 140 ? `${r.motivoRojo.slice(0, 140)}…` : r.motivoRojo}` : 'Estuvo en rojo', d });
        break;
      }
    }
    for (let i = 0; i <= 7; i++) {
      const d = sumarDias(hoy, -i);
      const r = mapa.get(clave(d, k.id));
      if (r && (r.ficha === 'Grave' || r.ficha === 'Muy grave')) {
        out.push({ k, tipo: 'ficha', txt: `Ficha ${r.ficha.toLowerCase()} de la escuela`, d });
        break;
      }
    }
    const a = promedio(diasDe(mapa, k.id, sumarDias(hoy, -6), hoy));
    const b = promedio(diasDe(mapa, k.id, sumarDias(hoy, -13), sumarDias(hoy, -7)));
    if (a != null && b != null && b - a >= 2) out.push({ k, tipo: 'baja', txt: `Bajó de ${b} a ${a} puntos en promedio en los últimos 7 días`, d: '' });
    if (!abiertos.includes(ayer) && !mapa.get(clave(ayer, k.id))) out.push({ k, tipo: 'falta', txt: 'No tiene reporte de ayer', d: ayer });
  }
  const orden = { racha: 0, rojo: 1, ficha: 2, baja: 3, falta: 4 };
  return out.sort((x, y) => orden[x.tipo] - orden[y.tipo]);
}

export function validarReporte(r, pideMens = false) {
  if (r.ausente) return r.motivo && String(r.motivo).trim() ? '' : 'Escoge por qué no estuvo.';
  if (!(r.puntos >= 0 && r.puntos <= 10)) return 'Pon los puntos del día.';
  if (r.puntos < 10 && !String(r.porque || '').trim()) return 'Escribe por qué perdió puntos.';
  if (r.puntos >= 9 && !String(r.positivo || '').trim()) return 'Escribe el punto positivo del día.';
  if (r.puntos < 10 && !String(r.negativo || '').trim()) return 'Escribe el punto negativo del día.';
  if (r.puntos < 2 && !String(r.motivoRojo || '').trim()) return 'Escribe el motivo del rojo: qué pasó y por qué bajó tanto.';
  if (r.tieneFicha && !FICHAS.includes(r.ficha)) return 'Escoge el tipo de ficha.';
  if (r.salio) {
    if (!r.salidaMotivo) return 'Escoge por qué salió de la casa.';
    if (r.salidaMotivo === 'Otro' && !String(r.salidaOtro || '').trim()) return 'Escribe por qué salió de la casa.';
    if (!/^\d\d:\d\d$/.test(String(r.salidaDesde || ''))) return 'Pon la hora en que salió.';
    if (r.salidaHasta && r.salidaHasta < r.salidaDesde) return 'La hora en que volvió es antes de la hora en que salió.';
  }
  if (r.enfermo !== 'si' && r.enfermo !== 'no') return 'Contesta si estuvo enfermo.';
  if (r.enfermo === 'si') {
    if (!r.sintomas.length) return 'Escoge qué tuvo.';
    if (r.sintomas.includes('Otro') && !String(r.sintomaOtro || '').trim()) return 'Escribe qué otra cosa tuvo.';
  }
  if (pideMens && r.menstruacion !== 'si' && r.menstruacion !== 'no') return 'Contesta si tuvo la menstruación.';
  return '';
}

export function textoSalud(r) {
  if (!r || r.enfermo !== 'si') return r && r.enfermo === 'no' ? 'No' : '';
  const l = (r.sintomas || []).map((x) => (x === 'Otro' && r.sintomaOtro ? `Otro: ${r.sintomaOtro}` : x));
  return `Sí${l.length ? `: ${l.join(', ')}` : ''}`;
}

export const textoMens = (r) => (r && r.menstruacion === 'si' ? 'Sí' : r && r.menstruacion === 'no' ? 'No' : '');

export function textoSalida(s) {
  if (!s || !s.motivo) return '';
  return `${s.motivo}, desde las ${s.desde}${s.hasta ? ` hasta las ${s.hasta}` : ''}`;
}

export function paraEnviar(r, pideMens = false) {
  if (r.ausente) return { ausente: true, motivo: r.motivo === 'Otro' ? `Otro: ${String(r.otroMotivo || '').trim()}`.replace(/: $/, '') : r.motivo };
  const out = { puntos: r.puntos, porque: r.puntos < 10 ? r.porque : '', positivo: r.positivo, negativo: r.negativo, observacion: r.observacion, ficha: r.tieneFicha ? r.ficha : '' };
  if (r.puntos < 2) out.motivoRojo = r.motivoRojo;
  if (r.salio) out.salida = { motivo: r.salidaMotivo === 'Otro' ? `Otro: ${String(r.salidaOtro || '').trim()}` : r.salidaMotivo, desde: r.salidaDesde, hasta: r.salidaHasta || '' };
  out.enfermo = r.enfermo;
  if (r.enfermo === 'si') {
    out.sintomas = SINTOMAS.filter((x) => r.sintomas.includes(x));
    if (out.sintomas.includes('Otro')) out.sintomaOtro = String(r.sintomaOtro || '').trim();
  }
  if (pideMens) out.menstruacion = r.menstruacion;
  return out;
}

export function borradorDe(r) {
  if (!r)
    return {
      puntos: null,
      porque: '',
      positivo: '',
      negativo: '',
      observacion: '',
      ficha: '',
      tieneFicha: false,
      ausente: false,
      motivo: '',
      otroMotivo: '',
      motivoRojo: '',
      salio: false,
      salidaMotivo: '',
      salidaOtro: '',
      salidaDesde: '',
      salidaHasta: '',
      enfermo: '',
      sintomas: [],
      sintomaOtro: '',
      menstruacion: ''
    };
  if (r.ausente) {
    const m = String(r.motivo || '');
    const conocido = MOTIVOS.includes(m);
    return { ...borradorDe(null), ausente: true, motivo: conocido ? m : 'Otro', otroMotivo: conocido ? '' : m.replace(/^Otro:\s*/, '') };
  }
  const sm = r.salida ? String(r.salida.motivo || '') : '';
  const smConocido = MOTIVOS.includes(sm);
  return {
    ...borradorDe(null),
    puntos: r.puntos,
    porque: r.porque || '',
    positivo: r.positivo || '',
    negativo: r.negativo || '',
    observacion: r.observacion || '',
    ficha: r.ficha || '',
    tieneFicha: !!r.ficha,
    motivoRojo: r.motivoRojo || '',
    salio: !!sm,
    salidaMotivo: sm ? (smConocido ? sm : 'Otro') : '',
    salidaOtro: sm && !smConocido ? sm.replace(/^Otro:\s*/, '') : '',
    salidaDesde: r.salida ? r.salida.desde || '' : '',
    salidaHasta: r.salida ? r.salida.hasta || '' : '',
    enfermo: r.enfermo || '',
    sintomas: r.enfermo === 'si' ? (r.sintomas || []).filter((x) => SINTOMAS.includes(x)) : [],
    sintomaOtro: r.sintomaOtro || '',
    menstruacion: r.menstruacion || ''
  };
}

const K_SES = { casas: 'oficina-hacienda.reporte.casas', reportes: 'oficina-hacienda.reporte.reportes' };
const K_MODO = 'oficina-hacienda.modo';
const RUTAS = { casas: 'reporte-casa', reportes: 'reportes-ninos' };

export function leerSesionRol(rol) {
  try {
    const s = JSON.parse(localStorage.getItem(K_SES[rol]) || 'null');
    if (s && s.url && s.token && s.expira > Date.now()) return { url: s.url, token: s.token, expira: s.expira, rol: s.rol || rol };
    if (s && s.url) return { url: s.url, token: '', expira: 0 };
  } catch {
    return { url: '', token: '', expira: 0 };
  }
  return { url: '', token: '', expira: 0 };
}

export function guardarSesionRol(rol, s) {
  try {
    localStorage.setItem(K_SES[rol], JSON.stringify({ url: s.url, token: s.token || '', expira: s.expira || 0, rol: s.rol || rol }));
  } catch {
    return false;
  }
  return true;
}

export function cerrarSesionRol(rol) {
  const s = leerSesionRol(rol);
  guardarSesionRol(rol, { url: s.url, token: '', expira: 0 });
}

export function linkReporte(base, url, rol) {
  const s = idDelScript(url);
  return `${String(base).replace(/[?#].*$/, '')}?app=${rol}${s ? `&s=${encodeURIComponent(s)}` : ''}`;
}

export function leerLinkReporte(hash) {
  const h = String(hash || '').replace(/^#/, '');
  const rol = Object.keys(RUTAS).find((k) => h === RUTAS[k] || h.startsWith(`${RUTAS[k]}&`));
  if (!rol) return null;
  const s = new URLSearchParams(h.slice(RUTAS[rol].length + 1)).get('s') || '';
  return { rol, url: /^[A-Za-z0-9_-]{3,200}$/.test(s) ? `https://script.google.com/macros/s/${s}/exec` : '' };
}

export function leerAppReporte(search) {
  const q = new URLSearchParams(String(search || '').replace(/^\?/, ''));
  const rol = q.get('app');
  if (rol !== 'casas' && rol !== 'reportes') return null;
  const s = q.get('s') || '';
  return { rol, url: /^[A-Za-z0-9_-]{3,200}$/.test(s) ? `https://script.google.com/macros/s/${s}/exec` : '' };
}

export function manifestReporte(rol, url, base) {
  const s = idDelScript(url);
  const raiz = String(base).replace(/[?#].*$/, '');
  const casas = rol === 'casas';
  return {
    id: `${raiz}?app=${rol}`,
    name: casas ? 'Reporte diario · Hacienda of Hope' : 'Reportes de los niños · Hacienda of Hope',
    short_name: casas ? 'Reporte diario' : 'Reportes niños',
    description: casas ? 'Reporte diario de los niños de cada casa.' : 'Reportes diarios de los niños para dirección y psicología.',
    lang: 'es',
    start_url: `${raiz}?app=${rol}${s ? `&s=${encodeURIComponent(s)}` : ''}`,
    scope: raiz,
    display: 'standalone',
    background_color: '#efeee9',
    theme_color: '#2f3437',
    icons: [
      { src: new URL('icon-192.png', raiz).href, sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: new URL('icon-512.png', raiz).href, sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: new URL('icon-512.png', raiz).href, sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ]
  };
}

export const esIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export function ponerManifest(href) {
  try {
    for (const l of document.querySelectorAll('link[rel="manifest"]')) l.remove();
    if (!href) return;
    const link = document.createElement('link');
    link.rel = 'manifest';
    link.href = href;
    document.head.appendChild(link);
  } catch {
    return;
  }
}

export function prepararIcono(rol, url) {
  try {
    const m = manifestReporte(rol, url, `${location.origin}${location.pathname}`);
    if (esIOS()) ponerManifest('');
    else ponerManifest(URL.createObjectURL(new Blob([JSON.stringify(m)], { type: 'application/manifest+json' })));
    const titulo = document.querySelector('meta[name="apple-mobile-web-app-title"]');
    if (titulo) titulo.content = m.short_name;
    if (location.protocol.startsWith('http') && !location.search.includes(`app=${rol}`)) history.replaceState(null, '', m.start_url);
  } catch {
    return false;
  }
  return true;
}

export function recordarModo(rol) {
  try {
    if (rol) localStorage.setItem(K_MODO, rol);
    else localStorage.removeItem(K_MODO);
  } catch {
    return;
  }
}

export function modoGuardado() {
  try {
    const m = localStorage.getItem(K_MODO);
    return m === 'casas' || m === 'reportes' ? m : '';
  } catch {
    return '';
  }
}

export function filasExcel(lista, nombreDe) {
  return lista.map(([d, r]) => {
    const c = r.ausente ? null : colorDe(r.puntos);
    return [
      d,
      nombreDe(r),
      r.turno === 'manana' ? `${r.casa || ''} · mañana` : r.casa || '',
      r.ausente ? '' : r.puntos,
      c ? c.n : 'No estuvo',
      r.ausente ? r.motivo || '' : r.porque || '',
      r.positivo || '',
      r.negativo || '',
      r.observacion || '',
      r.motivoRojo || '',
      textoSalida(r.salida),
      r.ausente ? '' : textoSalud(r),
      r.ausente ? '' : textoMens(r),
      r.ficha || '',
      r.quien || ''
    ];
  });
}

export const COLUMNAS_EXCEL = [
  { t: 'Fecha', w: 12 },
  { t: 'Niño', w: 22 },
  { t: 'Casa', w: 12 },
  { t: 'Puntos', w: 8 },
  { t: 'Color', w: 11 },
  { t: 'Perdió puntos por / motivo', w: 34 },
  { t: 'Punto positivo', w: 40 },
  { t: 'Punto negativo', w: 40 },
  { t: 'Observaciones', w: 40 },
  { t: 'Motivo del rojo', w: 40 },
  { t: 'Salió de la casa', w: 30 },
  { t: '¿Estuvo enfermo?', w: 30 },
  { t: 'Menstruación', w: 13 },
  { t: 'Ficha de la escuela', w: 14 },
  { t: 'Llenó', w: 18 }
];
