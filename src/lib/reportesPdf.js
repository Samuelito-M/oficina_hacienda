import { COLORES, colorDe, corto, diaSemana, parseDia } from './reportes.js';

const hex = (PDFLib, h) => {
  const n = parseInt(String(h).replace('#', ''), 16);
  return PDFLib.rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

function cortar(t, font, size, ancho) {
  let s = String(t || '');
  if (font.widthOfTextAtSize(s, size) <= ancho) return s;
  while (s.length > 1 && font.widthOfTextAtSize(`${s}…`, size) > ancho) s = s.slice(0, -1);
  return `${s}…`;
}

export async function generarPdfSemanaCasa({ casa, dias, filas, hoy }, PDFLib, fontkit, recursos) {
  const pdf = await PDFLib.PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const R = await pdf.embedFont(recursos.normal, { subset: true });
  const B = await pdf.embedFont(recursos.bold, { subset: true });
  pdf.setTitle(`${casa} · semana del ${corto(dias[0])}`);
  const W = 792;
  const H = 612;
  const M = 36;
  const tinta = PDFLib.rgb(0.13, 0.13, 0.12);
  const gris = PDFLib.rgb(0.4, 0.39, 0.36);
  const linea = PDFLib.rgb(0.85, 0.83, 0.79);
  const fondo = PDFLib.rgb(0.96, 0.95, 0.93);
  const colNombre = 200;
  const colProm = 64;
  const gap = 4;
  const colDia = (W - 2 * M - colNombre - colProm - gap * 8) / 7;
  const cabeza = 96;
  const pie = 46;
  const disponible = H - M - cabeza - pie - 30;
  const alto = Math.max(20, Math.min(34, (disponible - gap * filas.length) / Math.max(filas.length, 1)));
  const porPagina = Math.max(1, Math.floor(disponible / (alto + gap)));
  const paginas = Math.max(1, Math.ceil(filas.length / porPagina));

  for (let pg = 0; pg < paginas; pg++) {
    const page = pdf.addPage([W, H]);
    let y = H - M;
    page.drawText(casa, { x: M, y: y - 22, size: 24, font: B, color: tinta });
    page.drawText(`Semana del ${diaSemana(dias[0])} ${corto(dias[0])} al ${diaSemana(dias[6])} ${corto(dias[6])}${paginas > 1 ? ` · hoja ${pg + 1} de ${paginas}` : ''}`, { x: M, y: y - 44, size: 12, font: R, color: gris });
    const marca = 'Hacienda of Hope · Reporte semanal';
    page.drawText(marca, { x: W - M - R.widthOfTextAtSize(marca, 10), y: y - 20, size: 10, font: R, color: gris });
    y -= cabeza - 20;

    const enc = ['Niño', ...dias.map((d) => `${diaSemana(d)} ${parseDia(d).getDate()}`), 'Prom.'];
    let x = M;
    enc.forEach((t, i) => {
      const w = i === 0 ? colNombre : i === 8 ? colProm : colDia;
      const tw = B.widthOfTextAtSize(t, 10);
      page.drawText(t, { x: i === 0 ? x + 6 : x + (w - tw) / 2, y: y - 14, size: 10, font: B, color: gris });
      x += w + gap;
    });
    y -= 22;
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 1, color: linea });
    y -= gap + 2;

    for (const f of filas.slice(pg * porPagina, (pg + 1) * porPagina)) {
      x = M;
      const tam = Math.min(13, alto * 0.45);
      page.drawRectangle({ x, y: y - alto, width: colNombre, height: alto, color: fondo });
      page.drawText(cortar(f.nombre, B, tam, colNombre - 12), { x: x + 6, y: y - alto / 2 - tam * 0.35, size: tam, font: B, color: tinta });
      x += colNombre + gap;
      f.celdas.forEach((c) => {
        if (c.t === 'p') {
          const col = colorDe(c.puntos);
          page.drawRectangle({ x, y: y - alto, width: colDia, height: alto, color: hex(PDFLib, col.c) });
          const t = `${c.puntos}${c.ficha ? ' •' : ''}`;
          page.drawText(t, { x: x + (colDia - B.widthOfTextAtSize(t, tam)) / 2, y: y - alto / 2 - tam * 0.35, size: tam, font: B, color: hex(PDFLib, col.tx) });
        } else if (c.t !== 'futuro') {
          page.drawRectangle({ x, y: y - alto, width: colDia, height: alto, borderColor: linea, borderWidth: 1, borderDashArray: [3, 2] });
          const t = c.t === 'aus' ? 'no estuvo' : c.t === 'hoy' ? '…' : 'falta';
          const ts = Math.min(10, tam * 0.85);
          page.drawText(t, { x: x + (colDia - R.widthOfTextAtSize(t, ts)) / 2, y: y - alto / 2 - ts * 0.35, size: ts, font: R, color: gris });
        }
        x += colDia + gap;
      });
      const pt = f.prom == null ? '—' : String(f.prom);
      page.drawText(pt, { x: x + (colProm - B.widthOfTextAtSize(pt, tam)) / 2, y: y - alto / 2 - tam * 0.35, size: tam, font: B, color: tinta });
      y -= alto + gap;
    }

    let lx = M;
    const ly = M + 8;
    COLORES.forEach((c) => {
      page.drawRectangle({ x: lx, y: ly - 2, width: 12, height: 12, color: hex(PDFLib, c.c) });
      const t = `${c.n} ${c.rango}`;
      page.drawText(t, { x: lx + 17, y: ly, size: 9.5, font: R, color: gris });
      lx += 17 + R.widthOfTextAtSize(t, 9.5) + 16;
    });
    const nota = `• = ficha de la escuela · Descargado el ${diaSemana(hoy)} ${corto(hoy)}`;
    page.drawText(nota, { x: W - M - R.widthOfTextAtSize(nota, 9.5), y: ly, size: 9.5, font: R, color: gris });
  }
  return pdf.save();
}
