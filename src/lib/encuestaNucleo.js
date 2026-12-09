export const ENC_TIPOS = ['corta', 'parrafo', 'una', 'varias', 'lista', 'sino', 'escala', 'estrellas', 'cuadricula', 'cuadricula_varias', 'fecha', 'hora', 'titulo', 'seccion'];
export const ENC_MAX_ITEMS = 60;
export const ENC_MAX_OPCIONES = 30;
export const ENC_MAX_FILAS = 15;
export const ENC_MAX_CORTA = 300;
export const ENC_MAX_PARRAFO = 2000;

export function encTexto(v, max) {
  return String(v == null ? '' : v)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max || 120);
}

export function encMulti(v, max) {
  return String(v == null ? '' : v)
    .replace(/\r/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max || 500);
}

function encEntero(v, min, max, porDefecto) {
  const n = Number(v);
  if (!isFinite(n) || n !== Math.round(n)) return porDefecto;
  return Math.min(max, Math.max(min, n));
}

function encUnicos(lista, max, largo) {
  const vistos = {};
  return (Array.isArray(lista) ? lista : [])
    .map(function (o) {
      return encTexto(o, largo || 150);
    })
    .filter(function (o) {
      const k = o.toLowerCase();
      if (!o || vistos[k]) return false;
      vistos[k] = true;
      return true;
    })
    .slice(0, max);
}

export function encEsPregunta(p) {
  return !!p && p.tipo !== 'titulo' && p.tipo !== 'seccion';
}

export function encConOpciones(tipo) {
  return tipo === 'una' || tipo === 'varias' || tipo === 'lista';
}

export function encLimpiarEncuesta(e, maxPersonas) {
  if (!e || typeof e !== 'object' || Array.isArray(e)) throw new Error('encuesta');
  const titulo = encTexto(e.titulo, 150);
  if (!titulo) throw new Error('encuesta');
  const a = e.ajustes && typeof e.ajustes === 'object' ? e.ajustes : {};
  const ajustes = {
    editar: a.editar !== false,
    progreso: a.progreso === true,
    mezclar: a.mezclar === true,
    confirmacion: encMulti(a.confirmacion, 500),
    color: /^#[0-9a-f]{6}$/i.test(String(a.color || '')) ? String(a.color) : '',
    cuestionario: a.cuestionario === true,
    verPuntaje: a.verPuntaje !== false,
    verRespuestas: a.verRespuestas === true,
    tituloRespuestas: encTexto(a.tituloRespuestas, 60),
    irPrimera: encTexto(a.irPrimera, 20)
  };
  const usados = {};
  const items = (Array.isArray(e.preguntas) ? e.preguntas : [])
    .slice(0, ENC_MAX_ITEMS)
    .map(function (p, i) {
      if (!p || typeof p !== 'object') return null;
      let tipo = p.tipo === 'texto' ? 'parrafo' : p.tipo;
      if (ENC_TIPOS.indexOf(tipo) < 0) tipo = 'una';
      let id = /^p[0-9a-z]{1,12}$/.test(String(p.id || '')) ? String(p.id) : 'p' + (i + 1);
      while (usados[id]) id = id.slice(0, 11) + 'x';
      const q = { id: id, tipo: tipo, texto: encTexto(p.texto, 300), ayuda: encMulti(p.ayuda, 1000) };
      if (tipo === 'titulo') {
        if (!q.texto && !q.ayuda) return null;
        usados[id] = true;
        return q;
      }
      if (tipo === 'seccion') {
        q.ir = encTexto(p.ir, 20);
        usados[id] = true;
        return q;
      }
      if (!q.texto) return null;
      q.obligatoria = p.obligatoria === true || (p.obligatoria !== false && tipo !== 'titulo');
      if (encConOpciones(tipo)) {
        q.opciones = encUnicos(p.opciones, ENC_MAX_OPCIONES, 150);
        if (!q.opciones.length) return null;
        q.mezclar = p.mezclar === true;
        if (tipo !== 'lista') q.otro = p.otro === true;
        if (tipo === 'varias') {
          q.minSel = encEntero(p.minSel, 0, q.opciones.length, 0);
          q.maxSel = encEntero(p.maxSel, 0, q.opciones.length + (q.otro ? 1 : 0), 0);
          if (q.maxSel && q.minSel > q.maxSel) q.minSel = q.maxSel;
        }
        if (tipo !== 'varias' && p.ir && typeof p.ir === 'object') {
          const ir = {};
          q.opciones.forEach(function (o) {
            const d = encTexto(p.ir[o], 20);
            if (d) ir[o] = d;
          });
          if (Object.keys(ir).length) q.ir = ir;
        }
      }
      if (tipo === 'sino') q.opciones = ['Sí', 'No'];
      if (tipo === 'escala') {
        const s = p.escala && typeof p.escala === 'object' ? p.escala : { de: 1, a: 5, caras: true };
        const de = encEntero(s.de, 0, 1, 1);
        const hasta = encEntero(s.a, 2, 10, 5);
        q.escala = { de: de, a: hasta, izq: encTexto(s.izq, 40), der: encTexto(s.der, 40), caras: s.caras === true && de === 1 && hasta === 5 };
      }
      if (tipo === 'estrellas') q.estrellas = encEntero(p.estrellas, 3, 10, 5);
      if (tipo === 'cuadricula' || tipo === 'cuadricula_varias') {
        q.filas = encUnicos(p.filas, ENC_MAX_FILAS, 100);
        q.columnas = encUnicos(p.columnas, ENC_MAX_FILAS, 60);
        if (!q.filas.length || !q.columnas.length) return null;
      }
      if (tipo === 'corta' && p.valida && typeof p.valida === 'object' && ['numero', 'email', 'largo'].indexOf(p.valida.t) >= 0) {
        const v = { t: p.valida.t, msg: encTexto(p.valida.msg, 120) };
        const mn = Number(p.valida.min);
        const mx = Number(p.valida.max);
        if (p.valida.min !== '' && p.valida.min != null && isFinite(mn)) v.min = v.t === 'largo' ? Math.max(0, Math.round(mn)) : mn;
        if (p.valida.max !== '' && p.valida.max != null && isFinite(mx)) v.max = v.t === 'largo' ? Math.max(1, Math.round(mx)) : mx;
        q.valida = v;
      }
      if (ajustes.cuestionario && ['una', 'lista', 'sino', 'varias', 'corta'].indexOf(tipo) >= 0) {
        q.puntos = encEntero(p.puntos, 0, 100, 0);
        if (tipo === 'varias') {
          const c = (Array.isArray(p.correcta) ? p.correcta : []).filter(function (x) {
            return q.opciones.indexOf(x) >= 0;
          });
          if (c.length) q.correcta = c;
        } else if (tipo === 'corta') {
          const c = encUnicos(p.correcta, 10, 100);
          if (c.length) q.correcta = c;
        } else if (q.opciones.indexOf(p.correcta) >= 0) q.correcta = p.correcta;
      }
      usados[id] = true;
      return q;
    })
    .filter(function (p) {
      return p;
    });
  if (!items.some(encEsPregunta)) throw new Error('encuesta');
  const secciones = {};
  items.forEach(function (p) {
    if (p.tipo === 'seccion') secciones[p.id] = true;
  });
  const destino = function (d) {
    return d === 'enviar' || secciones[d] ? d : '';
  };
  ajustes.irPrimera = destino(ajustes.irPrimera);
  items.forEach(function (p) {
    if (p.tipo === 'seccion') p.ir = destino(p.ir);
    if (p.ir && typeof p.ir === 'object') {
      Object.keys(p.ir).forEach(function (k) {
        p.ir[k] = destino(p.ir[k]);
        if (!p.ir[k]) delete p.ir[k];
      });
      if (!Object.keys(p.ir).length) delete p.ir;
    }
  });
  const anonima = e.anonima === true;
  const vistos = {};
  const personas = anonima
    ? []
    : (Array.isArray(e.personas) ? e.personas : [])
        .slice(0, maxPersonas || 300)
        .map(function (x) {
          if (!x || typeof x !== 'object') return null;
          const id = encTexto(x.id, 40);
          const n = encTexto(x.n, 60);
          if (!id || !n || vistos[id]) return null;
          vistos[id] = true;
          return { id: id, n: n };
        })
        .filter(function (x) {
          return x;
        });
  return {
    id: /^e[a-z0-9]{8,24}$/.test(String(e.id || '')) ? String(e.id) : '',
    titulo: titulo,
    intro: encMulti(e.intro, 2000),
    anonima: anonima,
    personas: personas,
    cierra: /^20\d\d-\d\d-\d\d$/.test(String(e.cierra || '')) ? String(e.cierra) : '',
    estado: ['borrador', 'abierta', 'cerrada'].indexOf(e.estado) >= 0 ? e.estado : 'borrador',
    ajustes: ajustes,
    preguntas: items,
    creada: encTexto(e.creada, 30)
  };
}

export function encNormalizar(e) {
  const items = (e.preguntas || []).map(function (p) {
    const q = Object.assign({}, p);
    if (q.tipo === 'texto') q.tipo = 'parrafo';
    if (q.tipo === 'escala' && !q.escala) q.escala = { de: 1, a: 5, izq: '', der: '', caras: true };
    if (q.tipo === 'sino') q.opciones = ['Sí', 'No'];
    if (encEsPregunta(q) && q.obligatoria === undefined) q.obligatoria = true;
    return q;
  });
  return Object.assign({}, e, { ajustes: Object.assign({ editar: true, progreso: false, mezclar: false, confirmacion: '', color: '', cuestionario: false, verPuntaje: true, verRespuestas: false, tituloRespuestas: '', irPrimera: '' }, e.ajustes || {}), preguntas: items });
}

export function encPaginas(e) {
  const pags = [{ id: '', sec: null, items: [] }];
  (e.preguntas || []).forEach(function (p) {
    if (p.tipo === 'seccion') pags.push({ id: p.id, sec: p, items: [] });
    else pags[pags.length - 1].items.push(p);
  });
  if (pags.length > 1 && !pags[0].items.length) {
    pags.shift();
    pags[0] = { id: pags[0].id, sec: pags[0].sec, items: pags[0].items, primera: true };
  }
  return pags;
}

export function encSiguiente(e, pags, i, r) {
  let dest = '';
  pags[i].items.forEach(function (q) {
    if ((q.tipo === 'una' || q.tipo === 'lista') && q.ir) {
      const v = r ? r[q.id] : undefined;
      if (typeof v === 'string' && q.ir[v]) dest = q.ir[v];
    }
  });
  if (!dest) dest = pags[i].sec && !pags[i].primera ? pags[i].sec.ir || '' : (e.ajustes && e.ajustes.irPrimera) || (pags[i].sec ? pags[i].sec.ir || '' : '');
  if (dest === 'enviar') return -1;
  if (dest) {
    for (let j = 0; j < pags.length; j++) if (pags[j].id === dest) return j;
  }
  return i + 1 < pags.length ? i + 1 : -1;
}

export function encRuta(e, r) {
  const pags = encPaginas(e);
  const ruta = [];
  const vistas = {};
  let i = 0;
  while (i >= 0 && i < pags.length && !vistas[i]) {
    ruta.push(i);
    vistas[i] = true;
    i = encSiguiente(e, pags, i, r);
  }
  return { pags: pags, ruta: ruta };
}

function encEsVacio(v) {
  if (v === undefined || v === null || v === '') return true;
  if (Array.isArray(v)) return !v.length;
  if (typeof v === 'object') return !Object.keys(v).length;
  return false;
}

export function encValor(p, v) {
  if (encEsVacio(v)) return undefined;
  const t = p.tipo;
  if (t === 'corta') {
    const s = encTexto(v, ENC_MAX_CORTA);
    if (!s) return undefined;
    const val = p.valida;
    if (val && val.t === 'numero') {
      const n = Number(s.replace(',', '.'));
      if (!/^-?\d+([.,]\d+)?$/.test(s) || !isFinite(n)) return null;
      if (val.min !== undefined && n < val.min) return null;
      if (val.max !== undefined && n > val.max) return null;
    }
    if (val && val.t === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) return null;
    if (val && val.t === 'largo') {
      if (val.min !== undefined && s.length < val.min) return null;
      if (val.max !== undefined && s.length > val.max) return null;
    }
    return s;
  }
  if (t === 'parrafo') return encMulti(v, ENC_MAX_PARRAFO) || undefined;
  if (t === 'una' || t === 'lista' || t === 'sino') {
    if (typeof v === 'string') return (p.opciones || []).indexOf(v) >= 0 ? v : null;
    if (t === 'una' && p.otro && v && typeof v === 'object' && !Array.isArray(v)) {
      const o = encTexto(v.otro, 200);
      return o ? { otro: o } : undefined;
    }
    return null;
  }
  if (t === 'varias') {
    if (!Array.isArray(v)) return null;
    const out = [];
    let otro = null;
    for (let i = 0; i < v.length; i++) {
      const x = v[i];
      if (typeof x === 'string') {
        if ((p.opciones || []).indexOf(x) < 0) return null;
        if (out.indexOf(x) < 0) out.push(x);
      } else if (p.otro && x && typeof x === 'object' && !otro) {
        const o = encTexto(x.otro, 200);
        if (o) otro = { otro: o };
      } else return null;
    }
    if (otro) out.push(otro);
    if (!out.length) return undefined;
    if (p.minSel && out.length < p.minSel) return null;
    if (p.maxSel && out.length > p.maxSel) return null;
    return out;
  }
  if (t === 'escala') {
    const n = Number(v);
    const s = p.escala || { de: 1, a: 5 };
    return n === Math.round(n) && n >= s.de && n <= s.a ? n : null;
  }
  if (t === 'estrellas') {
    const n = Number(v);
    return n === Math.round(n) && n >= 1 && n <= (p.estrellas || 5) ? n : null;
  }
  if (t === 'cuadricula' || t === 'cuadricula_varias') {
    if (typeof v !== 'object' || Array.isArray(v)) return null;
    const out = {};
    for (let i = 0; i < p.filas.length; i++) {
      const f = p.filas[i];
      const x = v[f];
      if (encEsVacio(x)) continue;
      if (t === 'cuadricula') {
        if (typeof x !== 'string' || p.columnas.indexOf(x) < 0) return null;
        out[f] = x;
      } else {
        if (!Array.isArray(x)) return null;
        const l = [];
        for (let j = 0; j < x.length; j++) {
          if (typeof x[j] !== 'string' || p.columnas.indexOf(x[j]) < 0) return null;
          if (l.indexOf(x[j]) < 0) l.push(x[j]);
        }
        if (l.length) out[f] = l;
      }
    }
    return Object.keys(out).length ? out : undefined;
  }
  if (t === 'fecha') return /^\d{4}-\d{2}-\d{2}$/.test(String(v)) && !isNaN(new Date(String(v) + 'T12:00:00Z').getTime()) ? String(v) : null;
  if (t === 'hora') return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(v)) ? String(v) : null;
  return null;
}

export function encIncompleta(p, val) {
  if (val === undefined) return true;
  if (p.tipo === 'cuadricula' || p.tipo === 'cuadricula_varias') {
    return p.filas.some(function (f) {
      return val[f] === undefined;
    });
  }
  return false;
}

export function encLimpiarRespuestas(e, r) {
  const datos = r && typeof r === 'object' && !Array.isArray(r) ? r : {};
  const rr = encRuta(e, datos);
  const out = {};
  for (let k = 0; k < rr.ruta.length; k++) {
    const items = rr.pags[rr.ruta[k]].items;
    for (let i = 0; i < items.length; i++) {
      const p = items[i];
      if (!encEsPregunta(p)) continue;
      const val = encValor(p, datos[p.id]);
      if (val === null) return { invalida: p.id };
      if (p.obligatoria && encIncompleta(p, val)) return { falta: p.id };
      if (val !== undefined) out[p.id] = val;
    }
  }
  return { respuestas: out };
}

export function encBien(p, v) {
  if (p.correcta === undefined || v === undefined || v === null) return false;
  if (p.tipo === 'varias') {
    const l = Array.isArray(v)
      ? v.filter(function (x) {
          return typeof x === 'string';
        })
      : [];
    return (
      l.length === p.correcta.length &&
      l.every(function (x) {
        return p.correcta.indexOf(x) >= 0;
      })
    );
  }
  if (p.tipo === 'corta') {
    const s = encTexto(v, ENC_MAX_CORTA).toLowerCase();
    const n = Number(s.replace(',', '.'));
    return p.correcta.some(function (c) {
      const x = String(c).toLowerCase();
      return x === s || (s !== '' && isFinite(n) && Number(x.replace(',', '.')) === n);
    });
  }
  return v === p.correcta;
}

export function encPuntaje(e, r) {
  if (!e.ajustes || !e.ajustes.cuestionario) return null;
  let total = 0;
  let puntos = 0;
  const bien = {};
  (e.preguntas || []).forEach(function (p) {
    if (!p.puntos || p.correcta === undefined) return;
    total += p.puntos;
    const ok = encBien(p, r ? r[p.id] : undefined);
    bien[p.id] = ok;
    if (ok) puntos += p.puntos;
  });
  return { puntos: puntos, total: total, bien: bien };
}

export function encPublica(e) {
  return Object.assign({}, e, {
    preguntas: (e.preguntas || []).map(function (p) {
      const q = Object.assign({}, p);
      delete q.correcta;
      return q;
    })
  });
}
