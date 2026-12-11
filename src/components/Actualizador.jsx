import { useEffect } from 'react';
import { VERSION } from '../version.js';

const AFUERA = 5 * 60 * 1000;
const TABS_SEGURAS = ['inicio', 'reportes', 'ninos'];

function seguro() {
  if (document.querySelector('#rc-guardar, #enc-editor, .rp-modal, [aria-modal="true"]')) return false;
  if ([...document.querySelectorAll('textarea')].some((t) => t.value.trim())) return false;
  if (document.getElementById('tab-inicio') && !TABS_SEGURAS.includes(document.body.dataset.tab)) return false;
  return true;
}

async function hayNueva() {
  try {
    const r = await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) return false;
    const j = await r.json();
    return !!(j && typeof j.version === 'string' && j.version && j.version !== VERSION);
  } catch {
    return false;
  }
}

export default function Actualizador() {
  useEffect(() => {
    if (!/^https?:$/.test(location.protocol)) return;
    let escondida = document.visibilityState === 'hidden' ? Date.now() : 0;
    const alCambiar = async () => {
      if (document.visibilityState === 'hidden') {
        escondida = Date.now();
        return;
      }
      const fuera = escondida ? Date.now() - escondida : 0;
      escondida = 0;
      if (fuera < AFUERA || !seguro()) return;
      if ((await hayNueva()) && seguro()) location.reload();
    };
    document.addEventListener('visibilitychange', alCambiar);
    return () => document.removeEventListener('visibilitychange', alCambiar);
  }, []);
  return null;
}
