import { resumen, quienes, estadoTexto, linkEncuesta, mensajeWhatsApp, nombreDe, etiquetaCategoria } from '../encuestas.js';

const bajo = (t) =>
  String(t || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9ñ ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const VACIAS = new Set([
  'la',
  'el',
  'de',
  'del',
  'los',
  'las',
  'en',
  'y',
  'a',
  'que',
  'como',
  'va',
  'encuesta',
  'encuestas',
  'survey',
  'the',
  'of',
  'resultados',
  'results',
  'quien',
  'quienes',
  'falta',
  'faltan',
  'link',
  'enlace',
  'para',
  'por',
  'sobre',
  'mi',
  'me',
  'dame',
  'pasame',
  'how',
  'is',
  'going',
  'who',
  'hasn',
  't',
  'answered',
  'responder',
  'respondido',
  'respondio',
  'respondieron',
  'han',
  'ha',
  'no',
  'todavia',
  'aun',
  'yet'
]);

export function pideEncuesta(texto) {
  const c = bajo(texto);
  if (!/\b(encuestas?|surveys?|polls?)\b/.test(c)) return null;
  if (/\b(como (creo|hago|armo|mando|comparto|envio|cierro|borro|se hace|hacer|crear|mandar)|how (do|can) i|pasos|instrucciones|explicame|ensename)\b/.test(c)) return null;
  const modo = /\b(link|enlace|qr|compartir|comparto|mandar|mandales|enviar|whatsapp|share|send)\b/.test(c)
    ? 'link'
    : /\b(falta|faltan|no (han|ha) (respondido|contestado)|quien(es)? no|todavia no|aun no|who (hasn t|has not|didn t|still)|missing|pending)\b/.test(c)
      ? 'faltan'
      : /\b(cuantas|que encuestas|lista|mis encuestas|todas las encuestas|which surveys|my surveys|list)\b/.test(c) && !/\bcuantos\b/.test(c)
        ? 'lista'
        : 'resumen';
  const palabras = c.split(' ').filter((w) => w.length > 2 && !VACIAS.has(w));
  return { modo, palabras };
}

export function elegirEncuesta(lista, palabras) {
  if (!lista.length) return null;
  const orden = [...lista].sort((a, b) => String(b.creada || '').localeCompare(String(a.creada || '')));
  if (palabras && palabras.length) {
    const puntos = orden.map((e) => {
      const t = bajo(`${e.titulo} ${e.intro || ''}`);
      return { e, n: palabras.filter((w) => t.includes(w) || (w.length > 4 && t.includes(w.slice(0, -1)))).length };
    });
    const mejor = puntos.reduce((a, b) => (b.n > a.n ? b : a), puntos[0]);
    if (mejor.n > 0) return mejor.e;
  }
  return orden.find((e) => e.estado === 'abierta' && e.abierta !== false) || orden[0];
}

const estadoEn = (est, E) => (E ? { abierta: 'Open', cerrada: 'Closed', borrador: 'Draft' }[est.k] : est.t);

const ir = (E) => ({ t: E ? 'See surveys' : 'Ver encuestas', ir: 'control', sec: 'enc' });

export async function responderEncuesta(e, datos, T) {
  const E = T.E;
  const r = await datos.api({ accion: 'encuestas' });
  const lista = Array.isArray(r.encuestas) ? r.encuestas : [];
  if (!lista.length) return { partes: [{ p: E ? 'There are no surveys yet. You can make one in **Control de personal → Encuestas**.' : 'Todavía no hay encuestas. Puedes crear una en **Control de personal → Encuestas**.' }], botones: [ir(E)] };

  if (e.modo === 'lista') {
    const ul = lista.map((x) => `**${x.titulo}** · ${estadoEn(estadoTexto(x), E)} · ${x.respuestas} ${x.respuestas === 1 ? (E ? 'answer' : 'respuesta') : E ? 'answers' : 'respuestas'}`);
    return { partes: [{ p: E ? 'Your surveys:' : 'Tus encuestas:' }, { ul }], botones: [ir(E)] };
  }

  const elegida = elegirEncuesta(lista, e.palabras);
  const est = estadoTexto(elegida);

  if (e.modo === 'link') {
    if (est.k !== 'abierta')
      return {
        partes: [
          {
            p: E
              ? `**${elegida.titulo}** is ${est.k === 'borrador' ? 'still a draft' : 'closed'}, so nobody can answer it. Open it in Control de personal → Encuestas.`
              : `**${elegida.titulo}** está ${est.k === 'borrador' ? 'en borrador' : 'cerrada'}, así que nadie puede responderla. Ábrela en Control de personal → Encuestas.`
          }
        ],
        botones: [ir(E)]
      };
    const link = linkEncuesta(datos.base || '', datos.url || '', elegida.id);
    return {
      partes: [{ p: E ? `Link for **${elegida.titulo}**:` : `Link de **${elegida.titulo}**:` }, { p: link }],
      botones: [{ t: E ? 'Copy link' : 'Copiar link', copiar: link }, { t: E ? 'Send by WhatsApp' : 'Mandar por WhatsApp', url: `https://wa.me/?text=${encodeURIComponent(mensajeWhatsApp(elegida, link))}` }, ir(E)]
    };
  }

  const det = await datos.api({ accion: 'resultados', id: elegida.id });
  const enc = det.encuesta;
  const resp = Array.isArray(det.respuestas) ? det.respuestas : [];
  const q = quienes(enc, resp);

  if (e.modo === 'faltan') {
    if (enc.anonima)
      return {
        partes: [
          {
            p: E
              ? `**${enc.titulo}** is anonymous, so I can't know who is missing. It has **${resp.length}** answers.`
              : `**${enc.titulo}** es anónima, así que no sé quién falta. Lleva **${resp.length}** ${resp.length === 1 ? 'respuesta' : 'respuestas'}.`
          }
        ],
        botones: [ir(E)]
      };
    if (!q.faltan.length) return { partes: [{ p: E ? `Everyone answered **${enc.titulo}** 🎉` : `¡Ya respondieron todos **${enc.titulo}**! 🎉` }], botones: [ir(E)] };
    return {
      partes: [{ p: E ? `Still missing in **${enc.titulo}** (${q.faltan.length} of ${enc.personas.length}):` : `Todavía no responden **${enc.titulo}** (${q.faltan.length} de ${enc.personas.length}):` }, { p: q.faltan.map((p) => p.n).join(', ') }],
      botones: [{ t: E ? 'Copy' : 'Copiar', copiar: q.faltan.map((p) => p.n).join(', ') }, ir(E)]
    };
  }

  const partes = [
    {
      p: E
        ? `**${enc.titulo}** · ${estadoEn(est, E)} · **${resp.length}** answers${enc.anonima ? '' : ` of ${enc.personas.length}`}.`
        : `**${enc.titulo}** · ${est.t} · **${resp.length}** ${resp.length === 1 ? 'respuesta' : 'respuestas'}${enc.anonima ? '' : ` de ${enc.personas.length}`}.`
    }
  ];
  if (!resp.length) partes.push({ p: E ? 'Nobody has answered yet.' : 'Todavía nadie ha respondido.' });
  else
    for (const x of resumen(enc, resp)) {
      if (x.textos.length) {
        partes.push(
          { p: `**${x.p.texto}**` },
          {
            ul: x.textos
              .slice(0, 6)
              .map((t) => (enc.anonima ? t.t : `${nombreDe(enc, t.persona)}: ${t.t}`))
              .concat(x.textos.length > 6 ? [E ? `…and ${x.textos.length - 6} more` : `…y ${x.textos.length - 6} más`] : [])
          }
        );
        continue;
      }
      if (x.filas.length) {
        partes.push(
          { p: `**${x.p.texto}**` },
          {
            ul: x.filas.map(
              (f) =>
                `${f.f}: ${
                  f.cols
                    .filter((c) => c.n)
                    .map((c) => `${c.c} **${c.n}**`)
                    .join(', ') || '—'
                }`
            )
          }
        );
        continue;
      }
      if (!x.opciones.length) continue;
      const escala = x.p.tipo === 'escala' || x.p.tipo === 'estrellas';
      const ul = x.opciones
        .filter((o) => o.n > 0)
        .sort((a, b) => b.n - a.n)
        .map((o) => `${etiquetaCategoria(x.p, o.o)}: **${o.n}** (${o.pct}%)`);
      const max = x.p.tipo === 'estrellas' ? x.p.estrellas || 5 : x.p.escala ? x.p.escala.a : 5;
      partes.push({ p: `**${x.p.texto}**${x.promedio != null ? ` — ${E ? 'average' : 'promedio'} ${x.promedio} ${E ? 'of' : 'de'} ${max}` : ''}` }, { ul });
      if (x.otros.length) partes.push({ ul: x.otros.slice(0, 5).map((t) => `${E ? 'Other' : 'Otro'}: ${t.t}${enc.anonima ? '' : ` (${nombreDe(enc, t.persona)})`}`) });
      if (x.ganadoras.length === 1 && !escala) partes.push({ p: E ? `Most chose: **${x.ganadoras[0]}**.` : `La mayoría escogió: **${x.ganadoras[0]}**.` });
      else if (x.ganadoras.length > 1 && !escala) partes.push({ p: E ? `It's a tie: ${x.ganadoras.join(' / ')}.` : `Hay empate: ${x.ganadoras.join(' / ')}.` });
    }
  if (!enc.anonima && q.faltan.length && q.faltan.length <= 12) partes.push({ p: E ? `Still missing: ${q.faltan.map((p) => p.n).join(', ')}.` : `Faltan: ${q.faltan.map((p) => p.n).join(', ')}.` });
  else if (!enc.anonima && q.faltan.length) partes.push({ p: E ? `${q.faltan.length} people still haven't answered.` : `Faltan ${q.faltan.length} personas por responder.` });
  return { partes, botones: [ir(E)], sugerencias: enc.anonima ? [] : [E ? 'Who hasn’t answered the survey?' : '¿Quién falta por responder la encuesta?'] };
}
