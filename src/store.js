// Estado de la tienda: catálogo, carrito y favoritos (guardados en localStorage).
import { PREMIUM_EXTRA, PREMIUM_INCLUIDO_EN, ML_POR_PERFUME_EN_SET, ML_SOLO_VIDRIO } from './config.js';

const LS_CARRITO = 'iconic.carrito.v1';
const LS_FAVS = 'iconic.favoritos.v1';
const LS_CLIENTE = 'iconic.cliente.v1';

function leer(clave, defecto) {
  try {
    const v = JSON.parse(localStorage.getItem(clave));
    return v ?? defecto;
  } catch {
    return defecto;
  }
}
function guardar(clave, valor) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    /* modo privado: sin persistencia */
  }
}

export const estado = {
  perfumes: [],
  porId: new Map(),
  sets: [],
  setsPorId: new Map(),
  carrito: leer(LS_CARRITO, []),
  favoritos: new Set(leer(LS_FAVS, [])),
  cliente: leer(LS_CLIENTE, { nombre: '', entrega: 'recoger', notas: '' }),
};

const oyentes = new Set();
export function alCambiar(fn) {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
}
function avisar(motivo) {
  guardar(LS_CARRITO, estado.carrito);
  guardar(LS_FAVS, [...estado.favoritos]);
  oyentes.forEach((fn) => fn(motivo));
}

export function guardarCliente(datos) {
  Object.assign(estado.cliente, datos);
  guardar(LS_CLIENTE, estado.cliente);
}

export function cargarDatos(perfumes, sets) {
  estado.perfumes = perfumes;
  estado.porId = new Map(perfumes.map((p) => [p.id, p]));
  estado.sets = sets;
  estado.setsPorId = new Map(sets.map((s) => [s.id, s]));
  // Limpia líneas de productos que ya no existen en el catálogo.
  estado.carrito = estado.carrito.filter((l) =>
    l.tipo === 'set' ? estado.setsPorId.has(l.id) : estado.porId.has(l.id),
  );
  avisar('datos');
}

/* ---------- Reglas de precio ---------- */

export const premiumIncluido = (p) => PREMIUM_INCLUIDO_EN.includes(p.tipo);
export const soloVidrio = (ml) => ML_SOLO_VIDRIO.includes(Number(ml));

// Qué frasco lleva un decant: 'vidrio' (30 ml), 'premium-incluido' (diseñador) o 'a-elegir'.
export function tipoFrasco(p, ml) {
  if (soloVidrio(ml)) return 'vidrio';
  return premiumIncluido(p) ? 'premium-incluido' : 'a-elegir';
}

export function precioDecant(p, ml, premium) {
  const base = p.precios[ml];
  if (!base) return null;
  return base + (premium && tipoFrasco(p, ml) === 'a-elegir' ? PREMIUM_EXTRA : 0);
}

export function precioDesde(p) {
  const vals = Object.values(p.precios).filter(Boolean);
  if (vals.length) return Math.min(...vals);
  return p.frascoCompleto?.precio ?? null;
}

export const tieneDecants = (p) => Object.keys(p.precios).length > 0;
export const tieneFrasco = (p) => Boolean(p.frascoCompleto?.precio);
export const unidadesStock = (p) => p.frascoCompleto?.unidades ?? 0;

/* ---------- Reglas de stock ---------- */

// ml de un perfume que ya están apartados en el carrito (decants + sets).
export function mlEnCarrito(id, excluirClave) {
  let ml = 0;
  for (const l of estado.carrito) {
    if (l.clave === excluirClave) continue;
    if (l.tipo === 'decant' && l.id === id) ml += l.ml * l.cantidad;
    if (l.tipo === 'set') {
      const s = estado.setsPorId.get(l.id);
      if (s?.perfumes.includes(id)) ml += ML_POR_PERFUME_EN_SET * l.cantidad;
    }
  }
  return ml;
}

export const mlLibres = (p, excluirClave) => p.mlDisponibles - mlEnCarrito(p.id, excluirClave);

// ¿El inventario alcanza para este tamaño? (sin contar el carrito)
export const tamanoEnInventario = (p, ml) => Boolean(p.precios[ml]) && p.mlDisponibles >= ml;

export const hayDecantDisponible = (p) => Object.keys(p.precios).some((ml) => tamanoEnInventario(p, +ml));

export function setDisponible(s, excluirClave) {
  return s.perfumes.every((id) => {
    const p = estado.porId.get(id);
    return p && mlLibres(p, excluirClave) >= ML_POR_PERFUME_EN_SET;
  });
}

export function disponibleEnCatalogo(p, modo) {
  if (modo === 'frasco') return unidadesStock(p) > 0;
  return hayDecantDisponible(p);
}

/* ---------- Carrito ---------- */

export function precioLinea(l) {
  if (l.tipo === 'set') return estado.setsPorId.get(l.id)?.precio ?? 0;
  const p = estado.porId.get(l.id);
  if (!p) return 0;
  if (l.tipo === 'decant') return precioDecant(p, l.ml, l.premium) ?? 0;
  return p.frascoCompleto?.precio ?? 0;
}

export const totalCarrito = () => estado.carrito.reduce((t, l) => t + precioLinea(l) * l.cantidad, 0);
export const piezasCarrito = () => estado.carrito.reduce((t, l) => t + l.cantidad, 0);
export const hayBajoPedido = () => estado.carrito.some((l) => l.tipo === 'frasco' && l.modo === 'pedido');

function claveDe(l) {
  if (l.tipo === 'decant') return `d:${l.id}:${l.ml}:${l.premium ? 'p' : 'n'}`;
  if (l.tipo === 'frasco') return `f:${l.id}:${l.modo}`;
  return `s:${l.id}`;
}

function sumarLinea(nueva, cantidad) {
  const clave = claveDe(nueva);
  const existente = estado.carrito.find((l) => l.clave === clave);
  if (existente) existente.cantidad += cantidad;
  else estado.carrito.push({ ...nueva, clave, cantidad });
}

// Cada función de "agregar" regresa { ok, mensaje } para avisar al cliente.
export function agregarDecant(id, ml, premium) {
  const p = estado.porId.get(id);
  if (!p || !p.precios[ml]) return { ok: false, mensaje: 'Ese tamaño no está a la venta.' };
  if (mlLibres(p) < ml) {
    return { ok: false, mensaje: `Ya no nos queda suficiente ${p.nombre} para otro de ${ml} ml.` };
  }
  const frasco = tipoFrasco(p, ml);
  sumarLinea({ tipo: 'decant', id, ml, premium: frasco === 'vidrio' ? false : frasco === 'premium-incluido' || Boolean(premium) }, 1);
  avisar('agregar');
  return { ok: true };
}

export function agregarFrasco(id, cantidad = 1) {
  const p = estado.porId.get(id);
  if (!tieneFrasco(p)) return { ok: false, mensaje: 'Este perfume no se vende en frasco completo.' };
  const stock = unidadesStock(p);
  const enCarrito = estado.carrito
    .filter((l) => l.tipo === 'frasco' && l.id === id && l.modo === 'stock')
    .reduce((t, l) => t + l.cantidad, 0);
  const deStock = Math.max(0, Math.min(cantidad, stock - enCarrito));
  const bajoPedido = cantidad - deStock;
  if (deStock) sumarLinea({ tipo: 'frasco', id, modo: 'stock' }, deStock);
  if (bajoPedido) sumarLinea({ tipo: 'frasco', id, modo: 'pedido' }, bajoPedido);
  avisar('agregar');
  if (stock > 0 && bajoPedido) {
    return {
      ok: true,
      mensaje: `Tenemos ${stock} en stock. ${bajoPedido === 1 ? 'El otro va' : `Los otros ${bajoPedido} van`} bajo pedido.`,
    };
  }
  return { ok: true };
}

export function agregarSet(id) {
  const s = estado.setsPorId.get(id);
  if (!s) return { ok: false, mensaje: 'Ese set ya no existe.' };
  if (!setDisponible(s)) return { ok: false, mensaje: 'A este set le falta perfume para armarse otra vez.' };
  sumarLinea({ tipo: 'set', id }, 1);
  avisar('agregar');
  return { ok: true };
}

// Máximo de piezas que puede llevar una línea con el inventario actual.
export function maximoLinea(l) {
  if (l.tipo === 'decant') {
    const p = estado.porId.get(l.id);
    return Math.floor(mlLibres(p, l.clave) / l.ml);
  }
  if (l.tipo === 'frasco' && l.modo === 'stock') return unidadesStock(estado.porId.get(l.id));
  if (l.tipo === 'set') {
    const s = estado.setsPorId.get(l.id);
    return Math.min(
      ...s.perfumes.map((id) => {
        const p = estado.porId.get(id);
        return p ? Math.floor(mlLibres(p, l.clave) / ML_POR_PERFUME_EN_SET) : 0;
      }),
    );
  }
  return 99;
}

export function cambiarCantidad(clave, cantidad) {
  const l = estado.carrito.find((x) => x.clave === clave);
  if (!l) return { ok: false };
  if (cantidad <= 0) return quitarLinea(clave);
  const max = maximoLinea(l);
  if (cantidad > max) {
    if (l.tipo === 'frasco') {
      // Lo que exceda el stock se pasa a bajo pedido.
      const extra = cantidad - Math.max(max, l.cantidad);
      if (extra > 0) sumarLinea({ tipo: 'frasco', id: l.id, modo: 'pedido' }, extra);
      l.cantidad = Math.min(cantidad, max);
      avisar('cantidad');
      return { ok: true, mensaje: `Solo tenemos ${max} en stock; el extra quedó como bajo pedido.` };
    }
    l.cantidad = Math.max(1, max);
    avisar('cantidad');
    return { ok: false, mensaje: 'No nos queda perfume para más de esos.' };
  }
  l.cantidad = cantidad;
  avisar('cantidad');
  return { ok: true };
}

export function quitarLinea(clave) {
  estado.carrito = estado.carrito.filter((l) => l.clave !== clave);
  avisar('quitar');
  return { ok: true };
}

export function vaciarCarrito() {
  estado.carrito = [];
  avisar('vaciar');
}

export function alternarFavorito(id) {
  if (estado.favoritos.has(id)) estado.favoritos.delete(id);
  else estado.favoritos.add(id);
  avisar('favorito');
  return estado.favoritos.has(id);
}
