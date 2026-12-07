import { darDeBaja, reactivar, idNuevo } from './horarioApp.js';

export const ROLES_CASAS = [
  { k: 'aux', n: 'Auxiliar' },
  { k: 'padre', n: 'Padre o madre de casa' },
  { k: 'finde', n: 'Auxiliar solo de fin de semana' }
];

const diasDe = (rol) => (rol === 'aux' ? [0, 1, 2, 3, 4, 5, 6] : [5, 6, 0]);

export function agregarACasas(config, nombre, rol = 'aux', id = '') {
  const n = String(nombre || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
  if (!n) return { config, id: '' };
  const existe = id && config.personal.find((p) => p.id === id);
  if (existe) {
    const cfg = reactivar(config, id);
    return { config: { ...cfg, personal: cfg.personal.map((p) => (p.id === id && p.rol !== rol ? { ...p, rol, casas: rol === 'padre' ? (p.casas || []).slice(0, 1) : p.casas || [], dias: diasDe(rol) } : p)) }, id };
  }
  const nuevoId = id && !config.personal.some((p) => p.id === id) ? id : idNuevo(config, n);
  return { config: { ...config, personal: [{ id: nuevoId, n, rol, casas: [], pref: '', dias: diasDe(rol), oc: false }, ...config.personal] }, id: nuevoId };
}

export function sacarDeCasas(config, horario, id, mes) {
  if (!config.personal.some((p) => p.id === id)) return { config, horario };
  return darDeBaja(config, horario, id, mes);
}

export const yaEsta = (config, nombre) =>
  config.personal.some(
    (p) =>
      !p.hasta &&
      p.n.toLowerCase() ===
        String(nombre || '')
          .trim()
          .toLowerCase()
  );
