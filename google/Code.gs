const VERSION = 19;
const HOJA = 'Ninos';
const HOJA_FOTOS = 'Fotos';
const HOJA_CASAS = 'Casas';
const COLUMNAS = ['id', 'nombre', 'casa', 'nacimiento', 'tallaRopa', 'tallaZapatos', 'notas', 'actualizado', 'colorFavorito', 'pasatiempos', 'deseos', 'tallasFecha', 'descripcion', 'sexo', 'tallaRopaEC', 'tallaZapatosEC'];
const COLUMNAS_CASAS = ['casa', 'padres', 'bio', 'actualizado'];
const DIAS_SESION = 30;
const MAX_FALLOS = 8;
const MINUTOS_BLOQUEO = 15;
const MAX_FOTO = 48000;
const HOJA_HORARIOS = 'Horarios';
const PEDAZO = 45000;
const MAX_DATO = 400000;
const MAX_PERSONAL = 300;
const CARPETA_COPIAS = 'Copias de Oficina Hacienda';
const COPIAS_QUE_QUEDAN = 8;
const HOJA_ALBUM = 'Album';
const COLUMNAS_ALBUM = ['id', 'archivo', 'miniatura', 'fecha', 'subido', 'ninos', 'huella', 'nombre', 'atajos'];
const HOJA_CARAS = 'Caras';
const MAX_FOTO_ALBUM = 9000000;
const MAX_MINI = 120000;
const CARAS_POR_NINO = 12;
const HOJA_ENCUESTAS = 'Encuestas';
const HOJA_RESPUESTAS = 'Respuestas';
const MAX_ENCUESTA = 45000;
const MAX_ENCUESTAS = 200;
const MAX_RESPUESTAS = 1000;
const HOJA_REPORTES = 'Reportes diarios';
const COLUMNAS_REPORTES = ['fecha', 'nino', 'nombre', 'casa', 'puntos', 'color', 'porque', 'positivo', 'negativo', 'observacion', 'ficha', 'ausente', 'motivo', 'quien', 'guardado', 'motivo_rojo', 'salida_motivo', 'salida_desde', 'salida_hasta', 'turno', 'enfermo', 'enfermedad', 'enfermedad_otro', 'menstruacion'];
const CASAS_REPORTE = ['Casa 1', 'Casa 2', 'Casa 3', 'Casa 4', 'Casa Esther'];
const FICHAS_REPORTE = ['Muy leve', 'Leve', 'Grave', 'Muy grave'];
const SINTOMAS_REPORTE = ['Resfriado', 'Dolor de garganta', 'Dolor de barriga', 'Fiebre', 'Otro'];
const EDAD_MENSTRUACION = 9;
const HORA_CIERRE = 9;
const CLAVES_ROL = { casas: 'CLAVE_CASAS', reportes: 'CLAVE_REPORTES' };
const DIAS_REPORTES_DEFECTO = 70;
const MAX_DIAS_REPORTES = 400;
const FILAS_RECIENTES = 4000;
const SEMANAS_CASAS = 8;
const MAX_FIJOS = 10;
const CASA_MANANA = 'Casa Esther';
const HORA_CIERRE_MANANA = 16;
const MAX_MANANA = 30;

function doGet() {
  return ContentService.createTextOutput('Oficina Hacienda: servicio activo.');
}

function doPost(e) {
  let res;
  try {
    const datos = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    res = atender(datos);
  } catch (err) {
    res = { ok: false, error: 'Pedido inválido.' };
  }
  return ContentService.createTextOutput(JSON.stringify(res)).setMimeType(ContentService.MimeType.JSON);
}

function atender(datos) {
  const accion = String(datos.accion || '');
  if (accion === 'entrar') return entrar(String(datos.clave || ''), String(datos.para || ''));
  if (accion === 'reporteInicio' || accion === 'reporteDia' || accion === 'reporteGuardar' || accion === 'reporteSemana') {
    const rol = rolDe(String(datos.token || ''));
    if (rol !== 'casas' && rol !== 'oficina') return { ok: false, error: 'sesion', mensaje: 'La clave cambió o tu sesión venció. Vuelve a escribir la clave de las casas.' };
    if (accion === 'reporteInicio') return conErrores(function () { return Object.assign({ ok: true, version: VERSION }, reporteInicio()); });
    if (accion === 'reporteDia') return conErrores(function () { return { ok: true, reportes: reporteDia(String(datos.casa || ''), String(datos.fecha || ''), rol, turnoDe(datos.turno)) }; });
    if (accion === 'reporteSemana') return conErrores(function () { return Object.assign({ ok: true }, reporteSemana(String(datos.casa || ''), String(datos.lunes || ''), turnoDe(datos.turno))); });
    return conCandado(function () { return { ok: true, reporte: guardarReporte(datos, rol) }; });
  }
  if (accion === 'reportesVer') {
    const rol2 = rolDe(String(datos.token || ''));
    if (rol2 !== 'reportes' && rol2 !== 'oficina') return { ok: false, error: 'sesion', mensaje: 'La clave cambió o tu sesión venció. Vuelve a escribir la clave de reportes.' };
    return conErrores(function () { return Object.assign({ ok: true, version: VERSION, rol: rol2 }, reportesVer(String(datos.desde || ''), String(datos.hasta || ''))); });
  }
  if (accion === 'encuestaVer') return encuestaPublica(String(datos.id || ''));
  if (accion === 'encuestaResponder') return conCandado(function () { return responderEncuesta(datos); });
  if (!tokenValido(String(datos.token || ''))) return { ok: false, error: 'sesion', mensaje: 'Tu sesión venció o la clave cambió. Vuelve a escribir la clave.' };
  if (accion === 'listar') return { ok: true, version: VERSION, ninos: listar(), casas: listarCasas() };
  if (accion === 'guardar') return conCandado(() => ({ ok: true, nino: guardar(datos.nino || {}) }));
  if (accion === 'borrar') return conCandado(() => ({ ok: borrar(String(datos.id || '')) }));
  if (accion === 'sexos') return conCandado(() => ({ ok: true, cambios: ponerSexos(datos.lista || []) }));
  if (accion === 'importar') return conCandado(() => ({ ok: true, agregados: importar(datos.ninos || []) }));
  if (accion === 'fotos') return { ok: true, fotos: fotos(datos.ids || []) };
  if (accion === 'guardarFoto') return conCandado(() => ({ ok: guardarFoto(String(datos.id || ''), String(datos.foto || '')) }));
  if (accion === 'borrarFoto') return conCandado(() => ({ ok: borrarFoto(String(datos.id || '')) }));
  if (accion === 'horario') return { ok: true, version: VERSION, datos: leerHorario(String(datos.mes || '')) };
  if (accion === 'horarios') return { ok: true, version: VERSION, meses: mesesGuardados() };
  if (accion === 'guardarHorario') return conCandado(() => ({ ok: true, actualizado: guardarDato(mesValido(datos.mes), datos.horario) }));
  if (accion === 'guardarConfig') return conCandado(() => ({ ok: true, actualizado: guardarDato('config', datos.config) }));
  if (accion === 'personal') return { ok: true, version: VERSION, datos: leerPersonal() };
  if (accion === 'guardarPersonal') return conCandado(() => ({ ok: true, actualizado: guardarPersonal(datos.lista) }));
  if (accion === 'inicio') return { ok: true, version: VERSION, datos: inicio(String(datos.mes || '')) };
  if (accion === 'encuestas') return { ok: true, version: VERSION, encuestas: listaEncuestas() };
  if (accion === 'guardarEncuesta') return conCandado(function () { return { ok: true, encuesta: guardarEncuesta(datos.encuesta) }; });
  if (accion === 'borrarEncuesta') return conCandado(function () { return { ok: borrarEncuesta(String(datos.id || '')) }; });
  if (accion === 'resultados') return resultadosEncuesta(String(datos.id || ''));
  if (accion === 'borrarRespuesta') return conCandado(function () { return { ok: borrarRespuesta(String(datos.id || ''), String(datos.fecha || ''), String(datos.persona || '')) }; });
  if (accion === 'borrarRespuestas') return conCandado(function () { return { ok: true, borradas: borrarRespuestasDe(String(datos.id || '')) }; });
  if (accion === 'albumEstado') return conDrive(() => ({ ok: true, version: VERSION, carpeta: infoCarpeta(), cuentas: cuentasAlbum() }));
  if (accion === 'albumCarpeta') return conCandado(() => conDrive(() => ({ ok: true, carpeta: configurarCarpeta(String(datos.enlace || '')) })));
  if (accion === 'albumSubir') return conCandado(() => conDrive(() => Object.assign({ ok: true }, subirAlAlbum(datos))));
  if (accion === 'album') return conDrive(() => ({ ok: true, fotos: listarAlbum(datos), cuentas: cuentasAlbum() }));
  if (accion === 'albumMinis') return conDrive(() => ({ ok: true, minis: miniaturas(datos.ids || []) }));
  if (accion === 'albumFoto') return conDrive(() => Object.assign({ ok: true }, fotoCompleta(String(datos.id || ''))));
  if (accion === 'albumEtiquetar') return conCandado(() => conDrive(() => ({ ok: true, foto: etiquetarFoto(String(datos.id || ''), datos.ninos) })));
  if (accion === 'albumBorrar') return conCandado(() => conDrive(() => ({ ok: borrarDelAlbum(String(datos.id || '')) })));
  if (accion === 'caras') return { ok: true, caras: leerCaras() };
  if (accion === 'guardarCaras') return conCandado(() => ({ ok: true, guardadas: guardarCaras(datos.nuevas) }));
  if (accion === 'borrarReporte') return conCandado(function () { return { ok: true, borrado: borrarReporte(String(datos.fecha || ''), String(datos.nino || ''), turnoDe(datos.turno)) }; });
  if (accion === 'reportesAjustes') return { ok: true, version: VERSION, ajustes: ajustesReportes(filasHorarios()), casas: casasDeNinos(ninosParaReporte()), casaManana: CASA_MANANA, ninos: ninosTodos() };
  if (accion === 'guardarReportesAjustes') return conCandado(function () { return { ok: true, ajustes: guardarAjustesReportes(datos.ajustes) }; });
  if (accion === 'clavesReportes') return { ok: true, version: VERSION, claves: estadoClaves() };
  if (accion === 'guardarClaveReporte') return conCandado(function () { return { ok: true, claves: guardarClaveRol(String(datos.rol || ''), String(datos.clave || '')) }; });
  if (accion === 'guardarCasa') return conCandado(() => ({ ok: true, casa: guardarCasa(datos.casa || {}) }));
  return { ok: false, error: 'Acción desconocida.' };
}

function propiedades() {
  return PropertiesService.getScriptProperties();
}

function claveGuardada() {
  return String(propiedades().getProperty('CLAVE') || '');
}

function secreto() {
  const p = propiedades();
  let s = p.getProperty('SECRETO');
  if (!s) {
    s = Utilities.getUuid() + Utilities.getUuid();
    p.setProperty('SECRETO', s);
  }
  return s;
}

function firmar(texto) {
  const bytes = Utilities.computeHmacSha256Signature(texto, secreto() + '|' + claveGuardada());
  return Utilities.base64EncodeWebSafe(bytes).replace(/=+$/, '');
}

function igualesSeguro(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

function entrar(clave, para) {
  const cache = CacheService.getScriptCache();
  const conRol = para === 'casas' || para === 'reportes';
  const llave = conRol ? 'fallos-' + para : 'fallos';
  const fallos = Number(cache.get(llave) || 0);
  if (fallos >= MAX_FALLOS) return { ok: false, error: 'bloqueado', mensaje: `Demasiados intentos. Espera ${MINUTOS_BLOQUEO} minutos y prueba otra vez.` };
  if (!claveGuardada() && !conRol) return { ok: false, error: 'sin-clave', mensaje: 'Todavía no hay clave configurada en la hoja de Google.' };
  let rol = '';
  ['oficina', 'casas', 'reportes'].forEach(function (r) {
    const c = claveDe(r);
    if (!rol && c && igualesSeguro(r === 'oficina' ? clave : clave.trim(), c)) rol = r;
  });
  if (!rol) {
    cache.put(llave, String(fallos + 1), MINUTOS_BLOQUEO * 60);
    if (conRol && !claveDe(para)) return { ok: false, error: 'sin-clave', mensaje: 'La oficina todavía no ha puesto esta clave. Pídela en la oficina.' };
    return { ok: false, error: 'clave', mensaje: 'La clave no es correcta.' };
  }
  if (rol !== 'oficina' && rol !== para) return { ok: false, error: 'clave-otra', mensaje: rol === 'casas' ? 'Esa clave es solo para el reporte diario de las casas. Ábrelo con el link de las casas.' : 'Esa clave es solo para ver los reportes de los niños. Ábrelos con el link de reportes.' };
  const expira = Date.now() + DIAS_SESION * 24 * 60 * 60 * 1000;
  if (rol === 'oficina') return { ok: true, token: expira + '.' + firmar(String(expira)), expira: expira, rol: rol };
  return { ok: true, token: rol + '.' + expira + '.' + firmarRol(rol, String(expira)), expira: expira, rol: rol };
}

function claveDe(rol) {
  if (rol === 'oficina') return claveGuardada();
  if (!Object.prototype.hasOwnProperty.call(CLAVES_ROL, rol)) return '';
  return String(propiedades().getProperty(CLAVES_ROL[rol]) || '');
}

function firmarRol(rol, texto) {
  const bytes = Utilities.computeHmacSha256Signature(rol + '.' + texto, secreto() + '|' + rol + '|' + claveDe(rol));
  return Utilities.base64EncodeWebSafe(bytes).replace(/=+$/, '');
}

function rolDe(token) {
  const p = String(token || '').split('.');
  if (p.length === 2) return tokenValido(token) ? 'oficina' : '';
  if (p.length !== 3 || !Object.prototype.hasOwnProperty.call(CLAVES_ROL, p[0])) return '';
  const expira = Number(p[1]);
  if (!expira || expira < Date.now() || !claveDe(p[0])) return '';
  return igualesSeguro(p[2], firmarRol(p[0], p[1])) ? p[0] : '';
}

function estadoClaves() {
  return { casas: !!claveDe('casas'), reportes: !!claveDe('reportes') };
}

function guardarClaveRol(rol, clave) {
  if (!Object.prototype.hasOwnProperty.call(CLAVES_ROL, rol)) throw new Error('clave-rol');
  const c = String(clave || '').trim();
  if (c && c.length < 4) throw new Error('clave-corta');
  if (c.length > 60) throw new Error('clave-larga');
  if (c && ['oficina', 'casas', 'reportes'].some(function (r) { return r !== rol && claveDe(r) === c; })) throw new Error('clave-repetida');
  propiedades().setProperty(CLAVES_ROL[rol], c);
  return estadoClaves();
}

function tokenValido(token) {
  const partes = token.split('.');
  if (partes.length !== 2) return false;
  const expira = Number(partes[0]);
  if (!expira || expira < Date.now()) return false;
  if (!claveGuardada()) return false;
  return igualesSeguro(partes[1], firmar(partes[0]));
}

const ERRORES_REPORTE = {
  'reporte-fecha': 'Ese día ya se cerró. El reporte se puede llenar hasta las 9:00 del día siguiente.',
  'reporte-nino': 'Ese niño ya no está en la lista de la casa. Recarga la página.',
  'reporte-quien': 'Escoge tu nombre.',
  'reporte-motivo': 'Escoge por qué no estuvo.',
  'reporte-puntos': 'Los puntos van de 0 a 10.',
  'reporte-porque': 'Escribe por qué perdió puntos.',
  'reporte-positivo': 'Escribe el punto positivo del día.',
  'reporte-negativo': 'Escribe el punto negativo del día.',
  'reporte-ficha': 'Escoge el tipo de ficha.',
  'reporte-casa': 'Escoge la casa.',
  'reporte-rojo': 'Escribe el motivo del rojo: qué pasó y por qué bajó tanto.',
  'reporte-salida': 'Escoge por qué salió de la casa y desde qué hora.',
  'reporte-semana': 'Esa semana no se puede ver.',
  'reporte-enfermo': 'Escoge qué tuvo. Si escoges Otro, escribe cuál.',
  'reporte-menstruacion': 'Contesta si tuvo la menstruación.',
  'reporte-manana': 'El reporte de la mañana se puede llenar hasta las 4:00 de la tarde del mismo día.',
  'reporte-manana-nino': 'Ese niño no está en la lista del turno de la mañana. Recarga la página.',
  'reporte-ajustes': 'No se pudieron guardar las personas fijas.',
  'reporte-borrar': 'Ese reporte ya no existe. Toca Actualizar.',
  'clave-rol': 'Esa clave no existe.',
  'clave-corta': 'La clave debe tener al menos 4 letras o números.',
  'clave-larga': 'La clave es demasiado larga.',
  'clave-repetida': 'Esa clave ya se usa para otra cosa. Escoge una diferente.'
};

function conErrores(fn) {
  try {
    return fn();
  } catch (err) {
    const m = err && err.message;
    return { ok: false, error: ERRORES_REPORTE[m] || 'No se pudo completar. Intenta otra vez.' };
  }
}

function conCandado(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, error: 'Otra persona está guardando. Intenta en unos segundos.' };
  try {
    return fn();
  } catch (err) {
    if (err && Object.prototype.hasOwnProperty.call(ERRORES_REPORTE, err.message)) return { ok: false, error: ERRORES_REPORTE[err.message] };
    if (err && err.message === 'nombre') return { ok: false, error: 'Falta el nombre.' };
    if (err && err.message === 'fecha') return { ok: false, error: 'La fecha de cumpleaños no es válida.' };
    if (err && err.message === 'foto') return { ok: false, error: 'La foto no es válida o es muy grande.' };
    if (err && err.message === 'encuesta') return { ok: false, error: 'La encuesta necesita un título y al menos una pregunta completa (con su texto y opciones).' };
    if (err && err.message === 'encuesta-grande') return { ok: false, error: 'La encuesta es demasiado larga. Quita algunas preguntas u opciones.' };
    if (err && err.message === 'muchas-encuestas') return { ok: false, error: 'Hay demasiadas encuestas guardadas. Borra algunas viejas.' };
    return { ok: false, error: 'No se pudo guardar. Intenta otra vez.' };
  } finally {
    lock.releaseLock();
  }
}

function hojaCon(nombre, columnas) {
  const libro = SpreadsheetApp.getActiveSpreadsheet();
  let h = libro.getSheetByName(nombre);
  if (!h) {
    h = libro.insertSheet(nombre);
    h.getRange(1, 1, 1, columnas.length).setValues([columnas]).setFontWeight('bold');
    h.setFrozenRows(1);
    h.getRange(1, 1, h.getMaxRows(), Math.max(columnas.length, 2)).setNumberFormat('@');
  }
  return h;
}

function mapa(h, columnas) {
  const ancho = Math.max(h.getLastColumn(), 1);
  const enc = h.getRange(1, 1, 1, ancho).getDisplayValues()[0];
  const m = {};
  enc.forEach(function (c, i) {
    if (c) m[c] = i;
  });
  let siguiente = enc.length;
  while (siguiente > 0 && !enc[siguiente - 1]) siguiente--;
  columnas.forEach(function (c) {
    if (m[c] === undefined) {
      h.getRange(1, siguiente + 1).setValue(c).setFontWeight('bold');
      h.getRange(1, siguiente + 1, h.getMaxRows(), 1).setNumberFormat('@');
      m[c] = siguiente;
      siguiente++;
    }
  });
  m.__ancho = Math.max(siguiente, ancho);
  return m;
}

function hoja() {
  return hojaCon(HOJA, COLUMNAS);
}

function texto(v, max) {
  return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max || 120);
}

function fechaValida(v) {
  const s = texto(v, 10);
  if (!s) return '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new Error('fecha');
  return s;
}

function limpiarNino(n) {
  const nombre = texto(n.nombre, 80);
  if (!nombre) throw new Error('nombre');
  return {
    nombre: nombre,
    casa: texto(n.casa, 40),
    nacimiento: fechaValida(n.nacimiento),
    tallaRopa: texto(n.tallaRopa, 20),
    tallaZapatos: texto(n.tallaZapatos, 20),
    tallaRopaEC: texto(n.tallaRopaEC, 20),
    tallaZapatosEC: texto(n.tallaZapatosEC, 20),
    notas: texto(n.notas, 300),
    colorFavorito: texto(n.colorFavorito, 40),
    pasatiempos: texto(n.pasatiempos, 200),
    deseos: texto(n.deseos, 400),
    descripcion: texto(n.descripcion, 900),
    sexo: sexoValido(n.sexo)
  };
}

function tieneTallas(n) {
  return !!(n.tallaRopa || n.tallaZapatos || n.tallaRopaEC || n.tallaZapatosEC);
}

function sexoValido(v) {
  const s = String(v == null ? '' : v).trim().toUpperCase();
  return s === 'F' || s === 'M' ? s : '';
}

function ponerSexos(lista) {
  if (!Array.isArray(lista)) return 0;
  const h = hoja();
  const m = mapa(h, COLUMNAS);
  const todas = filasDe(h, m);
  const porId = {};
  lista.slice(0, 500).forEach(function (x) {
    if (x && x.id) porId[String(x.id)] = sexoValido(x.sexo);
  });
  let cambios = 0;
  todas.forEach(function (f, i) {
    const id = f[m.id];
    if (id && Object.prototype.hasOwnProperty.call(porId, id) && f[m.sexo] !== porId[id]) {
      h.getRange(i + 2, m.sexo + 1).setValue(porId[id]);
      cambios++;
    }
  });
  return cambios;
}

function filasDe(h, m) {
  const n = h.getLastRow() - 1;
  if (n < 1) return [];
  return h.getRange(2, 1, n, m.__ancho).getDisplayValues();
}

function aObjeto(f, m, columnas) {
  const o = {};
  columnas.forEach(function (c) {
    o[c] = m[c] < f.length ? f[m[c]] : '';
  });
  return o;
}

function aFila(o, m, columnas, ancho) {
  const f = new Array(ancho).fill('');
  columnas.forEach(function (c) {
    f[m[c]] = o[c] == null ? '' : String(o[c]);
  });
  return f;
}

function idsConFoto() {
  const h = hojaCon(HOJA_FOTOS, ['id', 'foto']);
  const n = h.getLastRow() - 1;
  if (n < 1) return {};
  const ids = {};
  h.getRange(2, 1, n, 1)
    .getDisplayValues()
    .forEach(function (f) {
      if (f[0]) ids[f[0]] = true;
    });
  return ids;
}

function listar() {
  const h = hoja();
  const m = mapa(h, COLUMNAS);
  const conFoto = idsConFoto();
  return filasDe(h, m)
    .filter(function (f) {
      return f[m.id];
    })
    .map(function (f) {
      const o = aObjeto(f, m, COLUMNAS);
      o.conFoto = !!conFoto[o.id];
      return o;
    });
}

function guardar(n) {
  const limpio = limpiarNino(n);
  const h = hoja();
  const m = mapa(h, COLUMNAS);
  const id = texto(n.id, 40);
  const ahora = new Date().toISOString();
  const todas = filasDe(h, m);
  const i = id
    ? todas.findIndex(function (f) {
        return f[m.id] === id;
      })
    : -1;
  const previo = i >= 0 ? aObjeto(todas[i], m, COLUMNAS) : null;
  const cambiaronTallas = !previo || ['tallaRopa', 'tallaZapatos', 'tallaRopaEC', 'tallaZapatosEC'].some(function (k) {
    return (previo[k] || '') !== limpio[k];
  });
  const o = Object.assign({}, limpio, {
    id: previo ? previo.id : Utilities.getUuid(),
    actualizado: ahora,
    tallasFecha: cambiaronTallas ? (tieneTallas(limpio) ? ahora : '') : previo.tallasFecha
  });
  const fila = aFila(o, m, COLUMNAS, m.__ancho);
  ponerFila(h, i >= 0 ? i + 2 : 0, fila);
  o.conFoto = !!idsConFoto()[o.id];
  if (previo && (previo.casa !== o.casa || previo.nombre !== o.nombre)) {
    try {
      acomodarCarpetaNino(o);
    } catch (e) {
      o.avisoCarpeta = true;
    }
  }
  return o;
}

function borrar(id) {
  if (!id) return false;
  const h = hoja();
  const m = mapa(h, COLUMNAS);
  const i = filasDe(h, m).findIndex(function (f) {
    return f[m.id] === id;
  });
  if (i < 0) return false;
  h.deleteRow(i + 2);
  borrarFoto(id);
  return true;
}

function importar(lista) {
  if (!Array.isArray(lista)) return 0;
  const h = hoja();
  const m = mapa(h, COLUMNAS);
  const ahora = new Date().toISOString();
  const nuevas = [];
  lista.slice(0, 500).forEach(function (n) {
    try {
      const l = limpiarNino(n);
      const o = Object.assign({}, l, { id: Utilities.getUuid(), actualizado: ahora, tallasFecha: tieneTallas(l) ? ahora : '' });
      nuevas.push(aFila(o, m, COLUMNAS, m.__ancho));
    } catch (err) {}
  });
  if (nuevas.length) h.getRange(h.getLastRow() + 1, 1, nuevas.length, m.__ancho).setValues(nuevas);
  return nuevas.length;
}

function hojaFotos() {
  return hojaCon(HOJA_FOTOS, ['id', 'foto']);
}

function filaFoto(h, id) {
  const n = h.getLastRow() - 1;
  if (n < 1) return -1;
  return h
    .getRange(2, 1, n, 1)
    .getDisplayValues()
    .findIndex(function (f) {
      return f[0] === id;
    });
}

function fotos(ids) {
  if (!Array.isArray(ids)) return {};
  const h = hojaFotos();
  const n = h.getLastRow() - 1;
  if (n < 1) return {};
  const buscar = {};
  ids.slice(0, 200).forEach(function (i) {
    buscar[String(i)] = true;
  });
  const out = {};
  h.getRange(2, 1, n, 2)
    .getDisplayValues()
    .forEach(function (f) {
      if (buscar[f[0]] && f[1]) out[f[0]] = f[1];
    });
  return out;
}

function guardarFoto(id, foto) {
  if (!id || id.length > 60) throw new Error('foto');
  if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(foto) || foto.length > MAX_FOTO) throw new Error('foto');
  const h = hojaFotos();
  const i = filaFoto(h, id);
  ponerFila(h, i >= 0 ? i + 2 : 0, [id, foto]);
  return true;
}

function borrarFoto(id) {
  const h = hojaFotos();
  const i = filaFoto(h, id);
  if (i < 0) return false;
  h.deleteRow(i + 2);
  return true;
}

function listarCasas() {
  const h = hojaCon(HOJA_CASAS, COLUMNAS_CASAS);
  const m = mapa(h, COLUMNAS_CASAS);
  const conFoto = idsConFoto();
  return filasDe(h, m)
    .filter(function (f) {
      return f[m.casa];
    })
    .map(function (f) {
      const o = aObjeto(f, m, COLUMNAS_CASAS);
      o.conFoto = !!conFoto['casa:' + o.casa];
      return o;
    });
}

function guardarCasa(c) {
  const casa = texto(c.casa, 40);
  if (!casa) throw new Error('nombre');
  const h = hojaCon(HOJA_CASAS, COLUMNAS_CASAS);
  const m = mapa(h, COLUMNAS_CASAS);
  const o = { casa: casa, padres: texto(c.padres, 120), bio: texto(c.bio, 900), actualizado: new Date().toISOString() };
  const todas = filasDe(h, m);
  const i = todas.findIndex(function (f) {
    return f[m.casa] === casa;
  });
  const fila = aFila(o, m, COLUMNAS_CASAS, m.__ancho);
  ponerFila(h, i >= 0 ? i + 2 : 0, fila);
  return o;
}

function hojaHorarios() {
  return hojaCon(HOJA_HORARIOS, ['id', 'datos', 'actualizado']);
}

function mesValido(mes) {
  const m = String(mes || '');
  if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(m)) throw new Error('mes');
  return m;
}

function mesAnterior(mes) {
  const a = +mes.slice(0, 4);
  const m = +mes.slice(5, 7);
  return m === 1 ? a - 1 + '-12' : a + '-' + ('0' + (m - 1)).slice(-2);
}

function filasHorarios() {
  const h = hojaHorarios();
  const n = h.getLastRow() - 1;
  if (n < 1) return [];
  return h
    .getRange(2, 1, n, Math.max(3, h.getLastColumn()))
    .getDisplayValues()
    .map(function (f) {
      return [f[0], f[1] + f.slice(3).join(''), f[2]];
    });
}

function parsear(t) {
  try {
    return t ? JSON.parse(t) : null;
  } catch (e) {
    return null;
  }
}

function leerHorario(mes) {
  const m = mesValido(mes);
  const ant = mesAnterior(m);
  const out = { mes: m, horario: null, actualizado: '', anterior: null, mesAnterior: ant, config: null, meses: [] };
  filasHorarios().forEach(function (f) {
    if (f[0] === m) {
      out.horario = parsear(f[1]);
      out.actualizado = f[2];
    } else if (f[0] === ant) out.anterior = parsear(f[1]);
    else if (f[0] === 'config') out.config = parsear(f[1]);
    if (/^20\d\d-\d\d$/.test(f[0])) out.meses.push(f[0]);
  });
  out.meses.sort();
  return out;
}

function mesesGuardados() {
  return filasHorarios()
    .filter(function (f) {
      return /^20\d\d-\d\d$/.test(f[0]) && f[1] && f[1].indexOf('"dias":{}') < 0;
    })
    .map(function (f) {
      return { mes: f[0], actualizado: f[2] };
    })
    .sort(function (a, b) {
      return a.mes < b.mes ? 1 : -1;
    });
}

function guardarDato(id, valor) {
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) throw new Error('horario');
  const t = JSON.stringify(valor);
  if (t.length > MAX_DATO) throw new Error('horario-grande');
  const partes = [];
  for (let k = 0; k < t.length; k += PEDAZO) partes.push(t.slice(k, k + PEDAZO));
  const h = hojaHorarios();
  const i = filaFoto(h, id);
  const ahora = new Date().toISOString();
  const fila = [id, partes[0] || '', ahora].concat(partes.slice(1));
  const ancho = Math.max(fila.length, i >= 0 ? h.getLastColumn() : 3);
  while (fila.length < ancho) fila.push('');
  ponerFila(h, i >= 0 ? i + 2 : 0, fila);
  return ahora;
}

function ponerFila(h, fila, valores) {
  let n = fila;
  if (!n) {
    n = h.getLastRow() + 1;
    if (typeof h.getMaxRows === 'function' && typeof h.insertRowsAfter === 'function' && n > h.getMaxRows()) h.insertRowsAfter(h.getMaxRows(), 500);
  }
  if (typeof h.getMaxColumns === 'function' && typeof h.insertColumnsAfter === 'function' && valores.length > h.getMaxColumns()) h.insertColumnsAfter(h.getMaxColumns(), valores.length - h.getMaxColumns());
  h.getRange(n, 1, 1, valores.length).setNumberFormat('@').setValues([valores]);
}

function prepararHoja() {
  hojaHorarios();
  mapa(hoja(), COLUMNAS);
  hojaFotos();
  mapa(hojaCon(HOJA_CASAS, COLUMNAS_CASAS), COLUMNAS_CASAS);
  hojaCon(HOJA_ALBUM, COLUMNAS_ALBUM);
  hojaCon(HOJA_CARAS, ['id', 'datos', 'actualizado']);
  hojaCon(HOJA_REPORTES, COLUMNAS_REPORTES);
  secreto();
}

function leerPersonal() {
  const f = filasHorarios().filter(function (x) {
    return x[0] === 'personal';
  })[0];
  const d = f ? parsear(f[1]) : null;
  return { lista: d && Array.isArray(d.lista) ? d.lista : null, actualizado: f ? f[2] : '' };
}

function limpiarPersona(p) {
  if (!p || typeof p !== 'object') return null;
  const id = texto(p.id, 40);
  if (!id) return null;
  const alias = Array.isArray(p.alias) ? p.alias.slice(0, 20).map(function (a) { return texto(a, 30); }).filter(String) : [];
  const o = { id: id, nombre: texto(p.nombre, 60) || id, alias: alias, fijo: !!p.fijo, casa: texto(p.casa, 30), completo: texto(p.completo, 120), cedula: String(p.cedula || '').replace(/[^0-9]/g, '').slice(0, 13), hasta: /^20\d\d-\d\d$/.test(String(p.hasta || '')) ? String(p.hasta) : '' };
  const area = texto(p.area, 40);
  if (area) o.area = area;
  if (Array.isArray(p.aus)) {
    o.aus = p.aus.slice(-120).map(function (x) {
      if (!x || !/^20\d\d-\d\d-\d\d$/.test(String(x.de || '')) || !/^20\d\d-\d\d-\d\d$/.test(String(x.a || '')) || String(x.a) < String(x.de)) return null;
      const t = ['vac', 'med', 'fam', 'lic', 'otro'].indexOf(x.t) >= 0 ? x.t : 'otro';
      const r = { t: t, de: String(x.de), a: String(x.a) };
      const n = texto(x.n, 60);
      if (n) r.n = n;
      return r;
    }).filter(function (x) { return x; });
  }
  if (p.hor && typeof p.hor === 'object') o.hor = { n: texto(p.hor.n, 60), rol: texto(p.hor.rol, 10), casa: texto(p.hor.casa, 30), hasta: /^20\d\d-\d\d$/.test(String(p.hor.hasta || '')) ? String(p.hor.hasta) : '' };
  return o;
}

function guardarPersonal(lista) {
  if (!Array.isArray(lista) || lista.length > MAX_PERSONAL) throw new Error('personal');
  const vistos = {};
  const antes = {};
  (leerPersonal().lista || []).forEach(function (p) {
    if (p && p.id && p.area) antes[p.id] = p.area;
  });
  const limpia = lista.map(function (p) {
    const o = limpiarPersona(p);
    if (o && !o.area && antes[o.id] && !(p && Object.prototype.hasOwnProperty.call(p, 'area'))) o.area = antes[o.id];
    return o;
  }).filter(function (p) {
    if (!p || vistos[p.id]) return false;
    vistos[p.id] = true;
    return true;
  });
  return guardarDato('personal', { lista: limpia });
}

function inicio(mes) {
  const m = mesValido(mes);
  const sig = m.slice(5) === '12' ? +m.slice(0, 4) + 1 + '-01' : m.slice(0, 5) + ('0' + (+m.slice(5) + 1)).slice(-2);
  const out = { mes: m, horario: null, horarioSiguiente: null, config: null, siguiente: false, cumples: [], ultimaCopia: String(propiedades().getProperty('ULTIMA_COPIA') || '') };
  filasHorarios().forEach(function (f) {
    if (f[0] === m) out.horario = parsear(f[1]);
    else if (f[0] === 'config') out.config = parsear(f[1]);
    else if (f[0] === sig) {
      out.siguiente = !!f[1] && f[1].indexOf('"dias":{}') < 0;
      out.horarioSiguiente = parsear(f[1]);
    }
  });
  const h = hoja();
  const mp = mapa(h, COLUMNAS);
  out.cumples = filasDe(h, mp)
    .filter(function (f) {
      return f[mp.id] && f[mp.nacimiento];
    })
    .map(function (f) {
      return { nombre: f[mp.nombre], casa: f[mp.casa], nacimiento: f[mp.nacimiento] };
    });
  return out;
}

function copiaSemanal() {
  const libro = SpreadsheetApp.getActiveSpreadsheet();
  const archivo = DriveApp.getFileById(libro.getId());
  const carpetas = DriveApp.getFoldersByName(CARPETA_COPIAS);
  const carpeta = carpetas.hasNext() ? carpetas.next() : DriveApp.createFolder(CARPETA_COPIAS);
  const ahora = new Date();
  archivo.makeCopy('Copia Oficina Hacienda ' + ahora.toISOString().slice(0, 10), carpeta);
  const copias = [];
  const it = carpeta.getFiles();
  while (it.hasNext()) copias.push(it.next());
  copias.sort(function (a, b) {
    return b.getDateCreated().getTime() - a.getDateCreated().getTime();
  });
  copias.slice(COPIAS_QUE_QUEDAN).forEach(function (f) {
    f.setTrashed(true);
  });
  propiedades().setProperty('ULTIMA_COPIA', ahora.toISOString());
  return ahora.toISOString();
}

function activarCopias() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'copiaSemanal') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('copiaSemanal').timeBased().everyWeeks(1).onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(3).create();
  return copiaSemanal();
}

function conDrive(fn) {
  try {
    return fn();
  } catch (e) {
    const m = String((e && e.message) || e);
    if (m === 'sinCarpeta') return { ok: false, error: 'sinCarpeta', mensaje: 'Primero elige la carpeta de Google Drive donde se guardan las fotos.' };
    if (m === 'autorizar') return { ok: false, error: 'autorizar', mensaje: 'Falta darle permiso a Google Drive. En Apps Script elige la función activarCopias, toca Ejecutar y acepta los permisos (Revisar permisos → tu cuenta → Configuración avanzada → Ir al proyecto → Permitir). Después pega el enlace otra vez.' };
    if (m === 'sinAcceso') return { ok: false, error: 'sinAcceso', mensaje: 'La cuenta de Google donde está el código de la app no puede ver esa carpeta. Abre la carpeta en Drive → Compartir → agrega esa cuenta como Editor. Si ya la tiene, revisa primero que Drive tenga permiso: en Apps Script ejecuta activarCopias una vez.' };
    if (m === 'soloLectura') return { ok: false, error: 'soloLectura', mensaje: 'La cuenta del código puede ver la carpeta pero no guardar en ella. En Drive → Compartir, cámbiala de Lector a Editor.' };
    if (m === 'papelera') return { ok: false, error: 'papelera', mensaje: 'Esa carpeta está en la papelera de Drive. Restáurala o elige otra.' };
    if (m === 'enlace') return { ok: false, error: 'enlace', mensaje: 'Ese enlace no es de una carpeta de Google Drive. Abre la carpeta en Drive y copia el enlace de arriba.' };
    if (m === 'foto') return { ok: false, error: 'foto', mensaje: 'La foto llegó dañada o es muy grande.' };
    if (m === 'noExiste') return { ok: false, error: 'noExiste', mensaje: 'Esa foto ya no está en el álbum.' };
    return { ok: false, error: 'drive', mensaje: 'Google Drive no respondió: ' + m };
  }
}

function hojaAlbum() {
  return hojaCon(HOJA_ALBUM, COLUMNAS_ALBUM);
}

function filasAlbum() {
  const h = hojaAlbum();
  const n = h.getLastRow() - 1;
  if (n < 1) return [];
  return h.getRange(2, 1, n, COLUMNAS_ALBUM.length).getDisplayValues().map(function (f, i) {
    return { fila: i + 2, id: f[0], archivo: f[1], miniatura: f[2], fecha: f[3], subido: f[4], ninos: parsear(f[5]) || [], huella: f[6], nombre: f[7], atajos: parsear(f[8]) || {} };
  });
}

function escribirFila(r) {
  const fila = [r.id, r.archivo, r.miniatura, r.fecha, r.subido, JSON.stringify(r.ninos), r.huella, r.nombre, JSON.stringify(r.atajos)];
  const h = hojaAlbum();
  ponerFila(h, r.fila || 0, fila);
}

function mapaCarpetas() {
  const f = filasHorarios().filter(function (x) {
    return x[0] === 'carpetasFotos';
  })[0];
  const d = (f && parsear(f[1])) || {};
  d.casas = d.casas || {};
  d.ninos = d.ninos || {};
  d.meses = d.meses || {};
  return d;
}

function carpetaPorId(id) {
  if (!id) return null;
  try {
    const c = DriveApp.getFolderById(id);
    return c.isTrashed() ? null : c;
  } catch (e) {
    return null;
  }
}

function hija(padre, nombre) {
  const it = padre.getFoldersByName(nombre);
  while (it.hasNext()) {
    const c = it.next();
    if (!c.isTrashed()) return c;
  }
  return padre.createFolder(nombre);
}

function raiz(m) {
  const id = String(propiedades().getProperty('FOTOS_CARPETA') || '');
  const c = carpetaPorId(id);
  if (!c) throw new Error('sinCarpeta');
  if (m && m.raiz !== id) {
    m.raiz = id;
    m.casas = {};
    m.ninos = {};
    m.meses = {};
    m.todas = '';
    m.mini = '';
    m.sin = '';
  }
  return c;
}

function fija(m, campo, padre, nombre) {
  let c = carpetaPorId(m[campo]);
  if (!c) {
    c = hija(padre, nombre);
    m[campo] = c.getId();
  }
  return c;
}

function idDeEnlace(enlace) {
  const t = String(enlace || '').trim();
  const a = t.match(/\/folders\/([A-Za-z0-9_-]{10,})/) || t.match(/[?&]id=([A-Za-z0-9_-]{10,})/) || t.match(/^([A-Za-z0-9_-]{20,})$/);
  if (!a) throw new Error('enlace');
  return a[1];
}

function esPermisoDrive(e) {
  return /required permissions|permisos necesarios|auth\/drive|authorization is required|se requiere autorizaci|necesitas autorizaci/i.test(String((e && e.message) || e));
}

function configurarCarpeta(enlace) {
  const id = idDeEnlace(enlace);
  let c;
  try {
    c = DriveApp.getFolderById(id);
    c.getName();
  } catch (e) {
    if (esPermisoDrive(e)) throw new Error('autorizar');
    throw new Error('sinAcceso');
  }
  if (c.isTrashed()) throw new Error('papelera');
  try {
    const prueba = c.createFolder('Prueba de Oficina Hacienda');
    prueba.setTrashed(true);
  } catch (e) {
    if (esPermisoDrive(e)) throw new Error('autorizar');
    throw new Error('soloLectura');
  }
  propiedades().setProperty('FOTOS_CARPETA', id);
  guardarDato('carpetasFotos', { raiz: id, casas: {}, ninos: {}, meses: {} });
  return infoCarpeta();
}

function infoCarpeta() {
  const id = String(propiedades().getProperty('FOTOS_CARPETA') || '');
  const c = carpetaPorId(id);
  return c ? { id: id, nombre: c.getName(), url: c.getUrl() } : null;
}

function ninosPorId() {
  const h = hoja();
  const m = mapa(h, COLUMNAS);
  const out = {};
  filasDe(h, m).forEach(function (f) {
    if (f[m.id]) out[f[m.id]] = { id: f[m.id], nombre: f[m.nombre], casa: f[m.casa] };
  });
  return out;
}

function carpetaDeNino(n, m, r) {
  const casa = hija(r, n.casa || 'Sin casa');
  m.casas[n.casa || 'Sin casa'] = casa.getId();
  let c = carpetaPorId(m.ninos[n.id]);
  if (!c) {
    c = casa.createFolder(n.nombre || 'Sin nombre');
    m.ninos[n.id] = c.getId();
    return c;
  }
  let dentro = false;
  const ps = c.getParents();
  while (ps.hasNext()) if (ps.next().getId() === casa.getId()) dentro = true;
  if (!dentro) c.moveTo(casa);
  if (c.getName() !== n.nombre && n.nombre) c.setName(n.nombre);
  return c;
}

function acomodarCarpetaNino(n) {
  const m = mapaCarpetas();
  if (!m.ninos[n.id]) return;
  const r = raiz(m);
  carpetaDeNino(n, m, r);
  guardarDato('carpetasFotos', m);
}

function quitarAtajo(id) {
  if (!id) return;
  try {
    DriveApp.getFileById(id).setTrashed(true);
  } catch (e) {
    return;
  }
}

function ponerAtajos(r, ids, todos, m, raizC) {
  const quedan = {};
  Object.keys(r.atajos).forEach(function (k) {
    if (k === '_sin' ? ids.length > 0 : ids.indexOf(k) < 0) quitarAtajo(r.atajos[k]);
    else quedan[k] = r.atajos[k];
  });
  ids.forEach(function (id) {
    if (quedan[id]) return;
    const c = carpetaDeNino(todos[id], m, raizC);
    quedan[id] = c.createShortcut(r.archivo).getId();
  });
  if (!ids.length && !quedan._sin) quedan._sin = fija(m, 'sin', raizC, 'Sin ordenar').createShortcut(r.archivo).getId();
  r.atajos = quedan;
}

function idsValidos(lista, todos) {
  if (!Array.isArray(lista)) return [];
  const out = [];
  lista.forEach(function (x) {
    const id = String(x || '');
    if (todos[id] && out.indexOf(id) < 0) out.push(id);
  });
  return out.slice(0, 60);
}

function base64De(t, max) {
  const b = String(t || '').replace(/^data:[^,]*,/, '');
  if (!b || b.length > max || !/^[A-Za-z0-9+/=]+$/.test(b)) throw new Error('foto');
  return b;
}

function subirAlAlbum(d) {
  const foto = base64De(d.foto, MAX_FOTO_ALBUM);
  const mini = base64De(d.mini, MAX_MINI);
  const huella = texto(d.huella, 80);
  if (huella) {
    const ya = filasAlbum().filter(function (r) {
      return r.huella === huella;
    })[0];
    if (ya) return { repetida: true, foto: publica(ya) };
  }
  const m = mapaCarpetas();
  const r0 = raiz(m);
  const todos = ninosPorId();
  const ids = idsValidos(d.ninos, todos);
  const fecha = /^\d{4}-\d{2}-\d{2}/.test(String(d.fecha || '')) ? String(d.fecha).slice(0, 10) : new Date().toISOString().slice(0, 10);
  const mes = fecha.slice(0, 7);
  const todas = fija(m, 'todas', r0, 'Todas las fotos');
  let cm = carpetaPorId(m.meses[mes]);
  if (!cm) {
    cm = hija(todas, mes);
    m.meses[mes] = cm.getId();
  }
  const nombre = (fecha + ' ' + (texto(d.nombre, 80).replace(/\.[A-Za-z0-9]+$/, '') || 'foto')).replace(/[\\/:*?"<>|]/g, '_') + '.jpg';
  const archivo = cm.createFile(Utilities.newBlob(Utilities.base64Decode(foto), 'image/jpeg', nombre));
  const chica = fija(m, 'mini', r0, 'Miniaturas (no tocar)').createFile(Utilities.newBlob(Utilities.base64Decode(mini), 'image/jpeg', 'mini ' + nombre));
  const r = { id: Utilities.getUuid(), archivo: archivo.getId(), miniatura: chica.getId(), fecha: fecha, subido: new Date().toISOString(), ninos: ids, huella: huella, nombre: nombre, atajos: {} };
  ponerAtajos(r, ids, todos, m, r0);
  escribirFila(r);
  guardarDato('carpetasFotos', m);
  return { foto: publica(r) };
}

function publica(r) {
  return { id: r.id, fecha: r.fecha, ninos: r.ninos, nombre: r.nombre, url: 'https://drive.google.com/file/d/' + r.archivo + '/view' };
}

function listarAlbum(d) {
  const nino = texto(d.nino, 40);
  const sin = d.sin === true;
  const todas = filasAlbum().filter(function (r) {
    if (sin) return !r.ninos.length;
    if (nino) return r.ninos.indexOf(nino) >= 0;
    return true;
  });
  todas.sort(function (a, b) {
    return a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : a.subido < b.subido ? 1 : -1;
  });
  return todas.slice(0, nino || sin ? 2000 : 300).map(publica);
}

function cuentasAlbum() {
  const out = { _total: 0, _sin: 0 };
  filasAlbum().forEach(function (r) {
    out._total++;
    if (!r.ninos.length) out._sin++;
    r.ninos.forEach(function (id) {
      out[id] = (out[id] || 0) + 1;
    });
  });
  return out;
}

function porIdAlbum(id) {
  const r = filasAlbum().filter(function (x) {
    return x.id === id;
  })[0];
  if (!r) throw new Error('noExiste');
  return r;
}

function miniaturas(ids) {
  const quiero = {};
  (Array.isArray(ids) ? ids.slice(0, 40) : []).forEach(function (id) {
    quiero[String(id)] = true;
  });
  const out = {};
  filasAlbum().forEach(function (r) {
    if (!quiero[r.id]) return;
    try {
      out[r.id] = 'data:image/jpeg;base64,' + Utilities.base64Encode(DriveApp.getFileById(r.miniatura).getBlob().getBytes());
    } catch (e) {
      out[r.id] = '';
    }
  });
  return out;
}

function fotoCompleta(id) {
  const r = porIdAlbum(id);
  return { datos: 'data:image/jpeg;base64,' + Utilities.base64Encode(DriveApp.getFileById(r.archivo).getBlob().getBytes()), foto: publica(r) };
}

function etiquetarFoto(id, ninos) {
  const r = porIdAlbum(id);
  const m = mapaCarpetas();
  const r0 = raiz(m);
  const todos = ninosPorId();
  const ids = idsValidos(ninos, todos);
  ponerAtajos(r, ids, todos, m, r0);
  r.ninos = ids;
  escribirFila(r);
  guardarDato('carpetasFotos', m);
  return publica(r);
}

function borrarDelAlbum(id) {
  const r = porIdAlbum(id);
  [r.archivo, r.miniatura].concat(Object.keys(r.atajos).map(function (k) {
    return r.atajos[k];
  })).forEach(quitarAtajo);
  hojaAlbum().deleteRow(r.fila);
  return true;
}

function hojaCaras() {
  return hojaCon(HOJA_CARAS, ['id', 'datos', 'actualizado']);
}

function leerCaras() {
  const h = hojaCaras();
  const n = h.getLastRow() - 1;
  const out = {};
  if (n < 1) return out;
  h.getRange(2, 1, n, 2).getDisplayValues().forEach(function (f) {
    const d = parsear(f[1]);
    if (f[0] && Array.isArray(d)) out[f[0]] = d;
  });
  return out;
}

function descriptorValido(d) {
  if (!Array.isArray(d) || d.length !== 128) return null;
  const o = [];
  for (let i = 0; i < 128; i++) {
    const v = Number(d[i]);
    if (!isFinite(v) || Math.abs(v) > 2) return null;
    o.push(Math.round(v * 10000) / 10000);
  }
  return o;
}

function guardarCaras(nuevas) {
  if (!Array.isArray(nuevas)) return 0;
  const todos = ninosPorId();
  const actual = leerCaras();
  let n = 0;
  nuevas.slice(0, 200).forEach(function (x) {
    const id = String((x && x.nino) || '');
    const d = descriptorValido(x && x.d);
    if (!todos[id] || !d) return;
    actual[id] = (actual[id] || []).concat([d]).slice(-CARAS_POR_NINO);
    n++;
  });
  if (!n) return 0;
  const h = hojaCaras();
  const ahora = new Date().toISOString();
  Object.keys(actual).forEach(function (id) {
    const i = filaFoto(h, id);
    const fila = [id, JSON.stringify(actual[id]), ahora];
    ponerFila(h, i >= 0 ? i + 2 : 0, fila);
  });
  return n;
}


function hojaEncuestas() {
  return hojaCon(HOJA_ENCUESTAS, ['id', 'datos', 'actualizado']);
}

function hojaRespuestas() {
  return hojaCon(HOJA_RESPUESTAS, ['encuesta', 'fecha', 'persona', 'datos']);
}

function filasEnc(h, ancho) {
  const n = h.getLastRow() - 1;
  if (n < 1) return [];
  return h.getRange(2, 1, n, ancho).getDisplayValues();
}

function idEncuesta(v) {
  const s = String(v || '');
  return /^e[a-z0-9]{8,24}$/.test(s) ? s : '';
}

function leerEncuestas() {
  return filasEnc(hojaEncuestas(), 3).map(function (f) {
    const d = parsear(f[1]);
    return d && f[0] ? encNormalizar(Object.assign(d, { id: f[0], actualizado: f[2] })) : null;
  }).filter(function (x) { return x; });
}

function encuestaPorId(id) {
  const limpio = idEncuesta(id);
  if (!limpio) return null;
  const l = leerEncuestas();
  for (let i = 0; i < l.length; i++) if (l[i].id === limpio) return l[i];
  return null;
}

function estaAbierta(e) {
  if (!e || e.estado !== 'abierta') return false;
  if (e.cierra && Date.now() > new Date(e.cierra + 'T23:59:59-05:00').getTime()) return false;
  return true;
}

function respuestasDe(id) {
  return filasEnc(hojaRespuestas(), 4).filter(function (f) { return f[0] === id; }).map(function (f) {
    return { fecha: f[1], persona: f[2], respuestas: parsear(f[3]) || {} };
  });
}

function listaEncuestas() {
  const cuentas = {};
  filasEnc(hojaRespuestas(), 1).forEach(function (f) { cuentas[f[0]] = (cuentas[f[0]] || 0) + 1; });
  return leerEncuestas().map(function (e) {
    return Object.assign({}, e, { respuestas: cuentas[e.id] || 0, abierta: estaAbierta(e) });
  });
}

function guardarEncuesta(e) {
  const limpia = encLimpiarEncuesta(e, MAX_PERSONAL);
  const h = hojaEncuestas();
  const filas = filasEnc(h, 3);
  let i = -1;
  if (limpia.id) {
    for (let j = 0; j < filas.length; j++) if (filas[j][0] === limpia.id) i = j;
  }
  if (i < 0) {
    if (filas.length >= MAX_ENCUESTAS) throw new Error('muchas-encuestas');
    limpia.id = 'e' + Utilities.getUuid().replace(/[^a-z0-9]/gi, '').toLowerCase().slice(0, 16);
    limpia.creada = new Date().toISOString();
  } else {
    const antes = parsear(filas[i][1]) || {};
    limpia.creada = antes.creada || limpia.creada || new Date().toISOString();
  }
  const id = limpia.id;
  const datos = Object.assign({}, limpia);
  delete datos.id;
  const t = JSON.stringify(datos);
  if (t.length > MAX_ENCUESTA) throw new Error('encuesta-grande');
  const ahora = new Date().toISOString();
  ponerFila(h, i >= 0 ? i + 2 : 0, [id, t, ahora]);
  return limpia;
}

function borrarEncuesta(id) {
  const limpio = idEncuesta(id);
  if (!limpio) return false;
  const h = hojaEncuestas();
  const filas = filasEnc(h, 1);
  let borrada = false;
  for (let j = filas.length - 1; j >= 0; j--) if (filas[j][0] === limpio) {
    h.deleteRow(j + 2);
    borrada = true;
  }
  const r = hojaRespuestas();
  const fr = filasEnc(r, 1);
  for (let j = fr.length - 1; j >= 0; j--) if (fr[j][0] === limpio) r.deleteRow(j + 2);
  return borrada;
}

function encuestaPublica(id) {
  const e = encuestaPorId(id);
  if (!e) return { ok: false, error: 'no-existe', mensaje: 'Esta encuesta no existe o ya fue borrada.' };
  if (!estaAbierta(e)) return { ok: false, error: 'cerrada', mensaje: 'Esta encuesta ya está cerrada. ¡Gracias!', titulo: e.titulo };
  const pub = encPublica(e);
  return { ok: true, encuesta: { id: e.id, titulo: e.titulo, intro: e.intro, anonima: e.anonima, cierra: e.cierra, ajustes: pub.ajustes, preguntas: pub.preguntas, personas: e.anonima ? [] : e.personas } };
}

function responderEncuesta(datos) {
  const cache = CacheService.getScriptCache();
  const veces = Number(cache.get('encuestas-respuestas') || 0);
  if (veces >= 120) return { ok: false, error: 'muchas', mensaje: 'Hay muchas respuestas seguidas. Espera unos minutos e intenta otra vez.' };
  cache.put('encuestas-respuestas', String(veces + 1), 600);
  const e = encuestaPorId(String(datos.id || ''));
  if (!e) return { ok: false, error: 'no-existe', mensaje: 'Esta encuesta no existe o ya fue borrada.' };
  if (!estaAbierta(e)) return { ok: false, error: 'cerrada', mensaje: 'Esta encuesta ya está cerrada. ¡Gracias!' };
  let persona = '';
  if (!e.anonima) {
    persona = String(datos.persona || '');
    if (!e.personas.some(function (p) { return p.id === persona; })) return { ok: false, error: 'persona', mensaje: 'Escoge tu nombre de la lista.' };
  }
  const v = encLimpiarRespuestas(e, datos.respuestas);
  if (v.falta) return { ok: false, error: 'falta', pregunta: v.falta, mensaje: 'Falta responder una pregunta.' };
  if (v.invalida) return { ok: false, error: 'invalida', pregunta: v.invalida, mensaje: 'Una respuesta no es válida.' };
  const t = JSON.stringify(v.respuestas);
  if (t.length > MAX_ENCUESTA) return { ok: false, error: 'invalida', mensaje: 'La respuesta es demasiado larga.' };
  const pts = e.ajustes && e.ajustes.cuestionario && e.ajustes.verPuntaje ? encPuntaje(e, v.respuestas) : null;
  const extra = pts ? { puntos: pts.puntos, total: pts.total } : {};
  const h = hojaRespuestas();
  const filas = filasEnc(h, 3);
  const ahora = new Date().toISOString();
  if (persona) {
    for (let j = 0; j < filas.length; j++) if (filas[j][0] === e.id && filas[j][2] === persona) {
      if (e.ajustes && e.ajustes.editar === false) return { ok: false, error: 'ya', mensaje: 'Ya respondiste esta encuesta.' };
      ponerFila(h, j + 2, [e.id, ahora, persona, t]);
      return Object.assign({ ok: true, cambiada: true }, extra);
    }
  }
  const deEsta = filas.filter(function (f) { return f[0] === e.id; }).length;
  if (deEsta >= MAX_RESPUESTAS) return { ok: false, error: 'llena', mensaje: 'Esta encuesta ya recibió demasiadas respuestas.' };
  ponerFila(h, 0, [e.id, ahora, persona, t]);
  return Object.assign({ ok: true, cambiada: false }, extra);
}

function borrarRespuesta(id, fecha, persona) {
  const limpio = idEncuesta(id);
  if (!limpio || !fecha) return false;
  const h = hojaRespuestas();
  const filas = filasEnc(h, 3);
  for (let j = filas.length - 1; j >= 0; j--) if (filas[j][0] === limpio && filas[j][1] === fecha && filas[j][2] === persona) {
    h.deleteRow(j + 2);
    return true;
  }
  return false;
}

function borrarRespuestasDe(id) {
  const limpio = idEncuesta(id);
  if (!limpio) return 0;
  const h = hojaRespuestas();
  const filas = filasEnc(h, 1);
  let n = 0;
  for (let j = filas.length - 1; j >= 0; j--) if (filas[j][0] === limpio) {
    h.deleteRow(j + 2);
    n++;
  }
  return n;
}

function resultadosEncuesta(id) {
  const e = encuestaPorId(id);
  if (!e) return { ok: false, error: 'no-existe', mensaje: 'Esa encuesta no existe.' };
  return { ok: true, encuesta: Object.assign({}, e, { abierta: estaAbierta(e) }), respuestas: respuestasDe(e.id) };
}

function ahoraEc() {
  const d = new Date(Date.now() - 5 * 3600000);
  return { fecha: d.toISOString().slice(0, 10), hora: d.getUTCHours() };
}

function sumarDias(fecha, n) {
  const d = new Date(fecha + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function esDia(v) {
  const s = String(v || '');
  return /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(s) && sumarDias(s, 0) === s;
}

function diasAbiertos() {
  const a = ahoraEc();
  const out = [a.fecha];
  if (a.hora < HORA_CIERRE) out.push(sumarDias(a.fecha, -1));
  return out;
}

function fechaReporte(fecha, rol) {
  if (!esDia(fecha)) throw new Error('reporte-fecha');
  if (rol === 'oficina') {
    if (fecha > ahoraEc().fecha) throw new Error('reporte-fecha');
    return fecha;
  }
  if (diasAbiertos().indexOf(fecha) < 0) throw new Error('reporte-fecha');
  return fecha;
}

function colorReporte(p) {
  return p >= 9 ? 'Azul' : p >= 6 ? 'Verde' : p >= 4 ? 'Amarillo' : p >= 2 ? 'Naranja' : 'Rojo';
}

function ninosParaReporte() {
  const h = hoja();
  const m = mapa(h, COLUMNAS);
  return filasDe(h, m)
    .filter(function (f) {
      return f[m.id] && f[m.casa];
    })
    .map(function (f) {
      return { id: f[m.id], nombre: f[m.nombre], casa: f[m.casa], mens: pideMenstruacion(f[m.sexo], f[m.nacimiento]) };
    });
}

function pideMenstruacion(sexo, nacimiento) {
  if (sexoValido(sexo) !== 'F') return false;
  const x = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(nacimiento || '').trim());
  if (!x) return true;
  const hoy = ahoraEc().fecha.split('-').map(Number);
  let edad = hoy[0] - Number(x[1]);
  if (hoy[1] < Number(x[2]) || (hoy[1] === Number(x[2]) && hoy[2] < Number(x[3]))) edad--;
  return edad >= EDAD_MENSTRUACION;
}

function casasDeNinos(ninos) {
  const extra = [];
  ninos.forEach(function (n) {
    if (CASAS_REPORTE.indexOf(n.casa) < 0 && extra.indexOf(n.casa) < 0) extra.push(n.casa);
  });
  return CASAS_REPORTE.filter(function (c) {
    return ninos.some(function (n) {
      return n.casa === c;
    });
  }).concat(extra.sort());
}

function nombresPersonal(filas) {
  const n = {};
  filas.forEach(function (f) {
    if (f[0] !== 'config') return;
    const c = parsear(f[1]);
    (c && Array.isArray(c.personal) ? c.personal : []).forEach(function (p) {
      if (p && p.id && p.n) n[p.id] = String(p.n);
    });
  });
  filas.forEach(function (f) {
    if (f[0] !== 'personal') return;
    const d = parsear(f[1]);
    (d && Array.isArray(d.lista) ? d.lista : []).forEach(function (p) {
      if (p && p.id && p.nombre) n[p.id] = String(p.nombre);
    });
  });
  return n;
}

function padresDeCasa(filas, mes) {
  const out = {};
  filas.forEach(function (f) {
    if (f[0] !== 'config') return;
    const c = parsear(f[1]);
    (c && Array.isArray(c.personal) ? c.personal : []).forEach(function (p) {
      if (!p || p.rol !== 'padre' || !p.id || !Array.isArray(p.casas) || !p.casas[0]) return;
      if (typeof p.hasta === 'string' && p.hasta && p.hasta < mes) return;
      const casa = String(p.casas[0]);
      (out[casa] = out[casa] || []).push(String(p.id));
    });
  });
  return out;
}

function ajustesReportes(filas) {
  const f = filas.filter(function (x) {
    return x[0] === 'reportes';
  })[0];
  const d = (f && parsear(f[1])) || {};
  const fijos = {};
  if (d.fijos && typeof d.fijos === 'object') {
    Object.keys(d.fijos).forEach(function (c) {
      if (Array.isArray(d.fijos[c])) fijos[c] = d.fijos[c].map(String).slice(0, MAX_FIJOS);
    });
  }
  const manana = Array.isArray(d.manana) ? d.manana.map(String).slice(0, MAX_MANANA) : [];
  return { fijos: fijos, manana: manana };
}

function turnoDe(t) {
  return t === 'manana' ? 'manana' : '';
}

function ninosTodos() {
  const h = hoja();
  const m = mapa(h, COLUMNAS);
  return filasDe(h, m)
    .filter(function (f) {
      return f[m.id];
    })
    .map(function (f) {
      return { id: f[m.id], nombre: f[m.nombre], casa: f[m.casa] || '', mens: pideMenstruacion(f[m.sexo], f[m.nacimiento]) };
    });
}

function ninosManana(filas) {
  const ids = ajustesReportes(filas || filasHorarios()).manana;
  const todos = ninosTodos();
  return ids
    .map(function (id) {
      return todos.filter(function (n) {
        return n.id === id;
      })[0];
    })
    .filter(Boolean);
}

function mananaAbierta() {
  return ahoraEc().hora < HORA_CIERRE_MANANA;
}

function guardarAjustesReportes(a) {
  if (!a || typeof a !== 'object' || !a.fijos || typeof a.fijos !== 'object' || Array.isArray(a.fijos)) throw new Error('reporte-ajustes');
  const fijos = {};
  Object.keys(a.fijos)
    .slice(0, 30)
    .forEach(function (c) {
      const casa = texto(c, 40);
      const ids = (Array.isArray(a.fijos[c]) ? a.fijos[c] : [])
        .map(function (x) {
          return texto(x, 60);
        })
        .filter(String);
      const unicos = ids.filter(function (x, i) {
        return ids.indexOf(x) === i;
      });
      if (casa && unicos.length) fijos[casa] = unicos.slice(0, MAX_FIJOS);
    });
  const antes = ajustesReportes(filasHorarios());
  let manana = antes.manana;
  if (Array.isArray(a.manana)) {
    const existen = {};
    ninosTodos().forEach(function (n) {
      existen[n.id] = true;
    });
    manana = a.manana
      .map(function (x) {
        return texto(x, 60);
      })
      .filter(function (x, i, l) {
        return x && existen[x] && l.indexOf(x) === i;
      })
      .slice(0, MAX_MANANA);
  }
  guardarDato('reportes', { fijos: fijos, manana: manana });
  return { fijos: fijos, manana: manana };
}

function cuidadoresDe(fecha, filas, nombres) {
  const out = {};
  const f = filas.filter(function (x) {
    return x[0] === fecha.slice(0, 7);
  })[0];
  const h = f ? parsear(f[1]) : null;
  const dia = h && h.dias ? h.dias[String(+fecha.slice(8))] : null;
  const padres = padresDeCasa(filas, fecha.slice(0, 7));
  const fijos = ajustesReportes(filas).fijos;
  CASAS_REPORTE.forEach(function (c) {
    const ids = (padres[c] || []).concat(fijos[c] || [], dia && typeof dia === 'object' && Array.isArray(dia[c]) ? dia[c] : []);
    const ns = [];
    ids.forEach(function (id) {
      const t = String(id || '');
      const n = t.indexOf('x:') === 0 ? texto(t.slice(2), 40) : texto(nombres[t] || '', 60);
      if (n && ns.indexOf(n) < 0) ns.push(n);
    });
    if (ns.length) out[c] = ns;
  });
  return out;
}

function reporteInicio() {
  const dias = diasAbiertos();
  const ninos = ninosParaReporte();
  const filas = filasHorarios();
  const nombres = nombresPersonal(filas);
  const cuidadores = {};
  dias.forEach(function (f) {
    cuidadores[f] = cuidadoresDe(f, filas, nombres);
  });
  const manana = ninosManana(filas);
  return {
    hoy: dias[0],
    dias: dias,
    cierre: HORA_CIERRE,
    cuidadores: cuidadores,
    manana: manana.length
      ? {
          casa: CASA_MANANA,
          cierre: HORA_CIERRE_MANANA,
          abierta: mananaAbierta(),
          ninos: manana.map(function (n) {
            return { id: n.id, nombre: n.nombre, mens: n.mens };
          })
        }
      : null,
    casas: casasDeNinos(ninos).map(function (c) {
      return {
        casa: c,
        ninos: ninos
          .filter(function (n) {
            return n.casa === c;
          })
          .map(function (n) {
            return { id: n.id, nombre: n.nombre, mens: n.mens };
          })
      };
    })
  };
}

function hojaReportes() {
  return hojaCon(HOJA_REPORTES, COLUMNAS_REPORTES);
}

function aReporte(o) {
  const r = { fecha: o.fecha, nino: o.nino, nombre: o.nombre, casa: o.casa, quien: o.quien, guardado: o.guardado };
  if (o.turno === 'manana') r.turno = 'manana';
  if (o.ausente === 'si') {
    r.ausente = true;
    r.motivo = o.motivo;
    return r;
  }
  r.puntos = Number(o.puntos);
  ['porque', 'positivo', 'negativo', 'observacion', 'ficha'].forEach(function (k) {
    if (o[k]) r[k] = o[k];
  });
  if (o.motivo_rojo) r.motivoRojo = o.motivo_rojo;
  if (o.salida_motivo) r.salida = { motivo: o.salida_motivo, desde: o.salida_desde || '', hasta: o.salida_hasta || '' };
  if (o.enfermo === 'si' || o.enfermo === 'no') r.enfermo = o.enfermo;
  if (o.enfermo === 'si') {
    r.sintomas = String(o.enfermedad || '')
      .split(',')
      .map(function (x) {
        return x.trim();
      })
      .filter(Boolean);
    if (o.enfermedad_otro) r.sintomaOtro = o.enfermedad_otro;
  }
  if (o.menstruacion === 'si' || o.menstruacion === 'no') r.menstruacion = o.menstruacion;
  return r;
}

function filasReportes(soloRecientes) {
  const h = hojaReportes();
  const m = mapa(h, COLUMNAS_REPORTES);
  const n = h.getLastRow() - 1;
  if (n < 1) return [];
  const desde = soloRecientes ? Math.max(0, n - FILAS_RECIENTES) : 0;
  return h
    .getRange(2 + desde, 1, n - desde, m.__ancho)
    .getDisplayValues()
    .map(function (f) {
      return aObjeto(f, m, COLUMNAS_REPORTES);
    })
    .filter(function (o) {
      if (!esDia(o.fecha) || !o.nino) return false;
      if (o.ausente === 'si') return true;
      const p = Number(o.puntos);
      return o.puntos !== '' && p >= 0 && p <= 10;
    })
    .map(aReporte);
}

function reporteDia(casa, fecha, rol, turno) {
  if (!casa) throw new Error('reporte-casa');
  if (turno === 'manana') {
    const f2 = fechaManana(fecha, rol);
    return filasReportes(rol !== 'oficina').filter(function (r) {
      return r.fecha === f2 && r.turno === 'manana';
    });
  }
  const f = fechaReporte(fecha, rol);
  const ids = {};
  ninosParaReporte().forEach(function (n) {
    if (n.casa === casa) ids[n.id] = true;
  });
  return filasReportes(rol !== 'oficina').filter(function (r) {
    return r.fecha === f && r.turno !== 'manana' && (ids[r.nino] || r.casa === casa);
  });
}

function fechaManana(fecha, rol) {
  if (!esDia(fecha)) throw new Error('reporte-manana');
  const hoy = ahoraEc().fecha;
  if (rol === 'oficina') {
    if (fecha > hoy) throw new Error('reporte-fecha');
    return fecha;
  }
  if (fecha !== hoy || !mananaAbierta()) throw new Error('reporte-manana');
  return fecha;
}

function guardarReporte(d, rol) {
  const turno = turnoDe(d.turno);
  const fecha = turno === 'manana' ? fechaManana(String(d.fecha || ''), rol) : fechaReporte(String(d.fecha || ''), rol);
  const nino = (turno === 'manana' ? ninosManana() : ninosParaReporte()).filter(function (n) {
    return n.id === String(d.nino || '');
  })[0];
  if (!nino) throw new Error(turno === 'manana' ? 'reporte-manana-nino' : 'reporte-nino');
  const r = d.reporte && typeof d.reporte === 'object' ? d.reporte : {};
  const quien = texto(d.quien, 60);
  if (!quien) throw new Error('reporte-quien');
  const o = { fecha: fecha, nino: nino.id, nombre: nino.nombre, casa: nino.casa, puntos: '', color: '', porque: '', positivo: '', negativo: '', observacion: '', ficha: '', ausente: '', motivo: '', quien: quien, guardado: new Date().toISOString(), motivo_rojo: '', salida_motivo: '', salida_desde: '', salida_hasta: '', turno: turno, enfermo: '', enfermedad: '', enfermedad_otro: '', menstruacion: '' };
  if (turno === 'manana') o.casa = CASA_MANANA;
  if (r.ausente) {
    o.ausente = 'si';
    o.motivo = texto(r.motivo, 80);
    if (!o.motivo) throw new Error('reporte-motivo');
  } else {
    const p = Number(r.puntos);
    if (r.puntos === '' || r.puntos == null || !(p >= 0 && p <= 10) || Math.floor(p) !== p) throw new Error('reporte-puntos');
    o.puntos = String(p);
    o.color = colorReporte(p);
    o.porque = p < 10 ? texto(r.porque, 400) : '';
    if (p < 10 && !o.porque) throw new Error('reporte-porque');
    o.positivo = texto(r.positivo, 600);
    if (p >= 9 && !o.positivo) throw new Error('reporte-positivo');
    o.negativo = texto(r.negativo, 600);
    if (p < 10 && !o.negativo) throw new Error('reporte-negativo');
    o.observacion = texto(r.observacion, 1000);
    const fi = String(r.ficha || '');
    if (fi && FICHAS_REPORTE.indexOf(fi) < 0) throw new Error('reporte-ficha');
    o.ficha = fi;
    if (p < 2) {
      o.motivo_rojo = texto(r.motivoRojo, 1500);
      if (!o.motivo_rojo) throw new Error('reporte-rojo');
    }
    const sa = r.salida && typeof r.salida === 'object' ? r.salida : null;
    if (sa) {
      o.salida_motivo = texto(sa.motivo, 80);
      o.salida_desde = esHora(sa.desde) ? String(sa.desde) : '';
      o.salida_hasta = esHora(sa.hasta) ? String(sa.hasta) : '';
      if (!o.salida_motivo || !o.salida_desde) throw new Error('reporte-salida');
    }
    if (r.enfermo === 'si' || r.enfermo === 'no') {
      o.enfermo = r.enfermo;
      if (r.enfermo === 'si') {
        const lista = Array.isArray(r.sintomas) ? r.sintomas.map(String) : [];
        const sint = SINTOMAS_REPORTE.filter(function (x) {
          return lista.indexOf(x) >= 0;
        });
        if (!sint.length || sint.length !== lista.length) throw new Error('reporte-enfermo');
        o.enfermedad = sint.join(', ');
        if (sint.indexOf('Otro') >= 0) {
          o.enfermedad_otro = texto(r.sintomaOtro, 120);
          if (!o.enfermedad_otro) throw new Error('reporte-enfermo');
        }
      }
    } else if (r.enfermo != null && r.enfermo !== '') throw new Error('reporte-enfermo');
    if (r.menstruacion === 'si' || r.menstruacion === 'no') {
      if (nino.mens) o.menstruacion = r.menstruacion;
    } else if (r.menstruacion != null && r.menstruacion !== '') throw new Error('reporte-menstruacion');
  }
  const h = hojaReportes();
  const m = mapa(h, COLUMNAS_REPORTES);
  const n = h.getLastRow() - 1;
  let fila = -1;
  if (n > 0) {
    const fechas = h.getRange(2, m.fecha + 1, n, 1).getDisplayValues();
    const ninos = h.getRange(2, m.nino + 1, n, 1).getDisplayValues();
    const turnos = h.getRange(2, m.turno + 1, n, 1).getDisplayValues();
    for (let i = n - 1; i >= 0; i--) {
      if (fechas[i][0] === o.fecha && ninos[i][0] === o.nino && turnoDe(turnos[i][0]) === turno) {
        fila = i + 2;
        break;
      }
    }
  }
  ponerFila(h, fila < 0 ? 0 : fila, aFila(o, m, COLUMNAS_REPORTES, m.__ancho));
  return aReporte(o);
}

function borrarReporte(fecha, nino, turno) {
  if (!esDia(fecha) || !nino) throw new Error('reporte-borrar');
  const h = hojaReportes();
  const m = mapa(h, COLUMNAS_REPORTES);
  const n = h.getLastRow() - 1;
  if (n < 1) throw new Error('reporte-borrar');
  const fechas = h.getRange(2, m.fecha + 1, n, 1).getDisplayValues();
  const ninos = h.getRange(2, m.nino + 1, n, 1).getDisplayValues();
  const turnos = h.getRange(2, m.turno + 1, n, 1).getDisplayValues();
  for (let i = n - 1; i >= 0; i--) {
    if (fechas[i][0] === fecha && ninos[i][0] === nino && turnoDe(turnos[i][0]) === turno) {
      h.deleteRow(i + 2);
      return true;
    }
  }
  throw new Error('reporte-borrar');
}

function esHora(v) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(v || ''));
}

function reporteSemana(casa, lunes, turno) {
  if (!casa) throw new Error('reporte-casa');
  const hoy = ahoraEc().fecha;
  if (!esDia(lunes) || new Date(lunes + 'T12:00:00Z').getUTCDay() !== 1 || lunes > hoy || lunes < sumarDias(hoy, -7 * (SEMANAS_CASAS + 1))) throw new Error('reporte-semana');
  const fin = sumarDias(lunes, 6);
  const ninos = ninosParaReporte();
  const ids = {};
  ninos.forEach(function (n) {
    if (n.casa === casa) ids[n.id] = true;
  });
  const reportes = filasReportes(true)
    .filter(function (r) {
      if (r.fecha < lunes || r.fecha > fin) return false;
      if (turno === 'manana') return r.turno === 'manana';
      return r.turno !== 'manana' && (r.casa === casa || (ids[r.nino] && !r.casa));
    })
    .map(function (r) {
      const x = { fecha: r.fecha, nino: r.nino, nombre: r.nombre };
      if (r.ausente) x.ausente = true;
      else {
        x.puntos = r.puntos;
        if (r.ficha) x.ficha = true;
      }
      return x;
    });
  return { lunes: lunes, hoy: hoy, semanas: SEMANAS_CASAS, turno: turno, reportes: reportes };
}

function reportesVer(desde, hasta) {
  const a = ahoraEc();
  const h2 = esDia(hasta) && hasta <= a.fecha ? hasta : a.fecha;
  let d2 = esDia(desde) ? desde : sumarDias(h2, -DIAS_REPORTES_DEFECTO);
  if (d2 > h2) d2 = h2;
  if (d2 < sumarDias(h2, -MAX_DIAS_REPORTES)) d2 = sumarDias(h2, -MAX_DIAS_REPORTES);
  const ninos = ninosParaReporte();
  const manana = ninosManana();
  return {
    desde: d2,
    hasta: h2,
    hoy: a.fecha,
    abiertos: diasAbiertos(),
    cierre: HORA_CIERRE,
    ninos: ninos,
    casas: casasDeNinos(ninos),
    manana: { casa: CASA_MANANA, cierre: HORA_CIERRE_MANANA, abierta: mananaAbierta(), ninos: manana },
    reportes: filasReportes(false).filter(function (r) {
      return r.fecha >= d2 && r.fecha <= h2;
    })
  };
}

// nucleo-encuestas:inicio (copiado de src/lib/encuestaNucleo.js, no editar aquí)
const ENC_TIPOS = ['corta', 'parrafo', 'una', 'varias', 'lista', 'sino', 'escala', 'estrellas', 'cuadricula', 'cuadricula_varias', 'fecha', 'hora', 'titulo', 'seccion'];
const ENC_MAX_ITEMS = 60;
const ENC_MAX_OPCIONES = 30;
const ENC_MAX_FILAS = 15;
const ENC_MAX_CORTA = 300;
const ENC_MAX_PARRAFO = 2000;

function encTexto(v, max) {
  return String(v == null ? '' : v)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max || 120);
}

function encMulti(v, max) {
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

function encEsPregunta(p) {
  return !!p && p.tipo !== 'titulo' && p.tipo !== 'seccion';
}

function encConOpciones(tipo) {
  return tipo === 'una' || tipo === 'varias' || tipo === 'lista';
}

function encLimpiarEncuesta(e, maxPersonas) {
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

function encNormalizar(e) {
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

function encPaginas(e) {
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

function encSiguiente(e, pags, i, r) {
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

function encRuta(e, r) {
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

function encValor(p, v) {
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

function encIncompleta(p, val) {
  if (val === undefined) return true;
  if (p.tipo === 'cuadricula' || p.tipo === 'cuadricula_varias') {
    return p.filas.some(function (f) {
      return val[f] === undefined;
    });
  }
  return false;
}

function encLimpiarRespuestas(e, r) {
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

function encBien(p, v) {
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

function encPuntaje(e, r) {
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

function encPublica(e) {
  return Object.assign({}, e, {
    preguntas: (e.preguntas || []).map(function (p) {
      const q = Object.assign({}, p);
      delete q.correcta;
      return q;
    })
  });
}
// nucleo-encuestas:fin
