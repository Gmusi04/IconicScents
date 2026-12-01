import { NEGOCIO, PREMIUM_EXTRA } from './config.js';
import { estado, precioLinea, totalCarrito, hayBajoPedido, tipoFrasco } from './store.js';
import { dinero } from './util.js';

export const enlaceWhatsApp = (texto) =>
  `https://wa.me/${NEGOCIO.whatsapp}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`;

function describirLinea(l) {
  if (l.tipo === 'set') {
    const s = estado.setsPorId.get(l.id);
    const nombres = s.perfumes.map((id) => estado.porId.get(id)?.nombre ?? id).join(', ');
    return [`Discovery Set ${s.nombre}`, `   5 ml de cada uno: ${nombres}`];
  }
  const p = estado.porId.get(l.id);
  const nombre = [p.marca, p.nombre].filter(Boolean).join(' ');
  if (l.tipo === 'decant') {
    const tipo = tipoFrasco(p, l.ml);
    let frasco = 'frasco normal';
    if (tipo === 'vidrio') frasco = 'frasco de vidrio';
    else if (tipo === 'premium-incluido') frasco = 'frasco premium (incluido)';
    else if (l.premium) frasco = `frasco premium (+${dinero(PREMIUM_EXTRA)})`;
    return [nombre, `   Decant ${l.ml} ml, ${frasco}`];
  }
  return [nombre, `   Frasco completo, ${l.modo === 'stock' ? 'en stock' : 'bajo pedido'}`];
}

export function armarMensaje({ nombre, entrega, notas }) {
  const r = [];
  r.push(`Hola, soy ${nombre.trim()}. Quiero hacer este pedido:`);
  r.push('');
  estado.carrito.forEach((l, i) => {
    const [titulo, detalle] = describirLinea(l);
    const unit = precioLinea(l);
    r.push(`*${i + 1}. ${titulo}*`);
    r.push(detalle);
    r.push(`   ${l.cantidad} x ${dinero(unit)} = ${dinero(unit * l.cantidad)}`);
    r.push('');
  });
  r.push(`*Total: ${dinero(totalCarrito())}*`);
  if (hayBajoPedido()) r.push('_Lleva frascos bajo pedido, el total lo confirmamos aquí._');
  r.push('');
  const entregas = { entrega: 'Entrega a domicilio en Mérida', republica: 'Envío a otra ciudad', recoger: 'Paso a recoger' };
  r.push(`Entrega: ${entregas[entrega] ?? entregas.recoger}`);
  if (notas.trim()) r.push(`Notas: ${notas.trim()}`);
  return r.join('\n');
}
