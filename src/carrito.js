// Panel lateral del carrito, formulario y envío por WhatsApp.
import { TIEMPO_BAJO_PEDIDO, ENVIO_GRATIS_DESDE } from './config.js';
import {
  estado,
  alCambiar,
  precioLinea,
  totalCarrito,
  piezasCarrito,
  hayBajoPedido,
  tipoFrasco,
  cambiarCantidad,
  quitarLinea,
  maximoLinea,
  guardarCliente,
  vaciarCarrito,
} from './store.js';
import { armarMensaje, enlaceWhatsApp } from './whatsapp.js';
import { dinero, esc, aviso, bloquearScroll, sinMovimiento, fotoDe } from './util.js';

const $ = (s) => document.querySelector(s);
const dialogo = () => $('#carrito');

function miniatura(l) {
  if (l.tipo === 'set') return `<span class="mini mini-set" aria-hidden="true">Set</span>`;
  const p = estado.porId.get(l.id);
  const foto = fotoDe(p);
  return foto
    ? `<img class="mini" src="${foto}" alt="" loading="lazy" width="56" height="56">`
    : `<span class="mini mini-placa" aria-hidden="true">${esc(p.nombre.slice(0, 2))}</span>`;
}

function detalle(l) {
  if (l.tipo === 'set') {
    const s = estado.setsPorId.get(l.id);
    return {
      titulo: `Discovery Set ${s.nombre}`,
      sub: `${s.perfumes.length} perfumes de 5 ml`,
    };
  }
  const p = estado.porId.get(l.id);
  if (l.tipo === 'decant') {
    const tipo = tipoFrasco(p, l.ml);
    const frasco =
      tipo === 'vidrio' ? 'frasco de vidrio' : tipo === 'premium-incluido' ? 'frasco premium incluido' : l.premium ? 'frasco premium' : 'frasco normal';
    return { titulo: p.nombre, marca: p.marca, sub: `Decant ${l.ml} ml · ${frasco}` };
  }
  return {
    titulo: p.nombre,
    marca: p.marca,
    sub: `Frasco completo · ${l.modo === 'stock' ? 'en stock' : 'bajo pedido'}`,
    pedido: l.modo === 'pedido',
  };
}

function lineaHTML(l) {
  const d = detalle(l);
  const unit = precioLinea(l);
  const max = maximoLinea(l);
  const tope = l.tipo !== 'frasco' && l.cantidad >= max;
  return `<li class="linea" data-clave="${esc(l.clave)}">
    ${miniatura(l)}
    <div class="linea-info">
      ${d.marca ? `<p class="linea-marca">${esc(d.marca)}</p>` : ''}
      <p class="linea-titulo">${esc(d.titulo)}</p>
      <p class="linea-sub${d.pedido ? ' linea-pedido' : ''}">${esc(d.sub)}</p>
      <div class="linea-controles">
        <div class="cantidad cantidad-chica" role="group" aria-label="Cantidad de ${esc(d.titulo)}">
          <button type="button" data-linea-cant="-1" aria-label="Uno menos">−</button>
          <output>${l.cantidad}</output>
          <button type="button" data-linea-cant="1" aria-label="Uno más" ${tope ? 'aria-disabled="true"' : ''}>+</button>
        </div>
        <button type="button" class="btn-quitar" data-quitar-linea aria-label="Quitar ${esc(d.titulo)} del pedido">Quitar</button>
      </div>
    </div>
    <p class="linea-subtotal">${dinero(unit * l.cantidad)}${l.cantidad > 1 ? `<small>${dinero(unit)} c/u</small>` : ''}</p>
  </li>`;
}

function notaEnvio(entrega) {
  if (entrega === 'entrega') {
    const falta = ENVIO_GRATIS_DESDE - totalCarrito();
    return falta <= 0
      ? 'Tu envío en Mérida va gratis.'
      : `Te faltan ${dinero(falta)} para envío gratis en Mérida. Si no, te decimos el costo según tu zona.`;
  }
  if (entrega === 'republica') return 'El envío a otras ciudades tiene costo extra; te lo confirmamos por WhatsApp. Pon tu ciudad en las notas.';
  return 'Te pasamos la dirección por WhatsApp.';
}

const frasesVacio = [
  'Aquí todavía no huele a nada.',
  'Todavía no escoges ni un perfume.',
  'Nada por aquí. Date una vuelta por el catálogo.',
];

function pintarCuerpo() {
  const cuerpo = $('#carrito-cuerpo');
  if (!estado.carrito.length) {
    const frase = frasesVacio[Math.floor(Math.random() * frasesVacio.length)];
    cuerpo.innerHTML = `<div class="carrito-vacio">
      <svg viewBox="0 0 64 96" aria-hidden="true"><rect x="22" y="4" width="20" height="12" rx="2"/><rect x="26" y="16" width="12" height="8"/><path d="M14 30a6 6 0 0 1 6-6h24a6 6 0 0 1 6 6v54a8 8 0 0 1-8 8H22a8 8 0 0 1-8-8z"/></svg>
      <p class="carrito-vacio-titulo">${frase}</p>
      <p>Escoge un perfume, elige el tamaño y aparece aquí.</p>
      <a class="btn btn-verde" href="#catalogo" data-cerrar>Ir al catálogo</a>
      <a class="btn-texto" href="${enlaceWhatsApp('Hola, tengo una duda sobre los perfumes.')}" target="_blank" rel="noopener">O pregúntanos por WhatsApp</a>
    </div>`;
    return;
  }
  const c = estado.cliente;
  cuerpo.innerHTML = `
    <ul class="lineas">${estado.carrito.map(lineaHTML).join('')}</ul>
    <div class="carrito-total">
      <p>Total</p>
      <p class="carrito-total-valor">${dinero(totalCarrito())}</p>
    </div>
    ${hayBajoPedido() ? `<p class="aviso-pedido">Llevas frascos bajo pedido: el total final te lo confirmamos por WhatsApp.${TIEMPO_BAJO_PEDIDO ? ` Los conseguimos en ${esc(TIEMPO_BAJO_PEDIDO)}, a veces antes.` : ''}</p>` : ''}
    <form class="pedido" id="form-pedido" novalidate>
      <p class="pedido-titulo">Para mandar tu pedido</p>
      <label class="campo">
        <span>Tu nombre</span>
        <input name="nombre" autocomplete="name" required value="${esc(c.nombre)}" placeholder="¿Cómo te llamas?" />
        <span class="campo-error" id="error-nombre" hidden>Pon tu nombre para saber de quién es el pedido.</span>
      </label>
      <fieldset class="entrega">
        <legend>¿Cómo lo quieres?</legend>
        <label><input type="radio" name="entrega" value="recoger" ${!['entrega', 'republica'].includes(c.entrega) ? 'checked' : ''}/> <span>Paso a recoger</span></label>
        <label><input type="radio" name="entrega" value="entrega" ${c.entrega === 'entrega' ? 'checked' : ''}/> <span>Entrega en Mérida</span></label>
        <label><input type="radio" name="entrega" value="republica" ${c.entrega === 'republica' ? 'checked' : ''}/> <span>Envío a otra ciudad</span></label>
      </fieldset>
      <p class="nota-envio" id="nota-envio" aria-live="polite">${notaEnvio(c.entrega)}</p>
      <label class="campo">
        <span>Notas para mí <small>(opcional)</small></span>
        <textarea name="notas" rows="2" placeholder="Colonia o ciudad, horario, si es regalo…">${esc(c.notas)}</textarea>
      </label>
      <button type="submit" class="btn btn-whatsapp btn-enviar">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z" /></svg>
        Pedir por WhatsApp
      </button>
      <p class="pedido-nota">No pagas nada aquí. Se abre WhatsApp con tu pedido escrito; el pago y la confirmación los vemos en el chat.</p>
      <button type="button" class="btn-texto btn-vaciar" data-vaciar>Vaciar carrito</button>
    </form>`;
}

let abierto = false;
export function abrirCarrito({ alFormulario = false } = {}) {
  const d = dialogo();
  pintarCuerpo();
  if (!abierto) {
    d.classList.remove('cerrando');
    d.showModal();
    bloquearScroll(true);
    abierto = true;
  }
  if (alFormulario && estado.carrito.length) {
    const input = d.querySelector('[name="nombre"]');
    input?.scrollIntoView({ block: 'center' });
    if (!input.value) input.focus();
  }
}

export function cerrarCarrito() {
  const d = dialogo();
  if (!abierto) return;
  abierto = false;
  bloquearScroll(false);
  if (sinMovimiento()) return d.close();
  d.classList.add('cerrando');
  d.addEventListener(
    'animationend',
    () => {
      d.classList.remove('cerrando');
      d.close();
    },
    { once: true },
  );
}

function pintarResumenes() {
  const n = piezasCarrito();
  const total = dinero(totalCarrito());
  $('#cabecera-total').textContent = total;
  const burbuja = $('#cabecera-piezas');
  burbuja.hidden = !n;
  burbuja.textContent = n;
  $('#barra-total').textContent = total;
  $('#barra-piezas').textContent = n ? `${n} ${n === 1 ? 'producto' : 'productos'}` : 'Tu pedido está vacío';
  const wa = $('#barra-whatsapp');
  wa.querySelector('span').textContent = n ? 'Pedir por WhatsApp' : 'Escríbenos';
  wa.href = n ? '#pedido' : enlaceWhatsApp('Hola, tengo una duda sobre los perfumes.');
  if (n) wa.removeAttribute('target');
  else Object.assign(wa, { target: '_blank', rel: 'noopener' });
  document.body.classList.toggle('carrito-con-algo', n > 0);
}

export function iniciarCarrito() {
  const d = dialogo();

  d.addEventListener('cancel', (e) => {
    e.preventDefault();
    cerrarCarrito();
  });
  d.addEventListener('click', (e) => {
    if (e.target === d) return cerrarCarrito(); // clic en el fondo
    if (e.target.closest('[data-cerrar]')) return cerrarCarrito();
    const li = e.target.closest('[data-clave]');
    if (e.target.closest('[data-quitar-linea]') && li) {
      quitarLinea(li.dataset.clave);
      return;
    }
    const cant = e.target.closest('[data-linea-cant]');
    if (cant && li) {
      const l = estado.carrito.find((x) => x.clave === li.dataset.clave);
      const r = cambiarCantidad(l.clave, l.cantidad + Number(cant.dataset.lineaCant));
      aviso(r.mensaje);
      return;
    }
    if (e.target.closest('[data-vaciar]')) {
      if (confirm('¿Vacío todo el carrito?')) vaciarCarrito();
    }
  });
  d.addEventListener('input', (e) => {
    const form = e.target.form;
    if (!form) return;
    const datos = Object.fromEntries(new FormData(form));
    guardarCliente(datos);
    if (e.target.name === 'entrega') form.querySelector('#nota-envio').textContent = notaEnvio(datos.entrega);
    if (e.target.name === 'nombre' && e.target.value.trim()) {
      form.querySelector('#error-nombre').hidden = true;
      e.target.removeAttribute('aria-invalid');
    }
  });
  d.addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target;
    const datos = Object.fromEntries(new FormData(form));
    if (!datos.nombre?.trim()) {
      form.querySelector('#error-nombre').hidden = false;
      form.nombre.setAttribute('aria-invalid', 'true');
      form.nombre.setAttribute('aria-describedby', 'error-nombre');
      form.nombre.focus();
      return;
    }
    guardarCliente(datos);
    const a = document.createElement('a');
    a.href = enlaceWhatsApp(armarMensaje(datos));
    a.target = '_blank';
    a.rel = 'noopener';
    a.click();
  });

  document.addEventListener('click', (e) => {
    const abrir = e.target.closest('[data-abrir-carrito]');
    if (abrir) abrirCarrito();
    const wa = e.target.closest('#barra-whatsapp');
    if (wa && estado.carrito.length) {
      e.preventDefault();
      abrirCarrito({ alFormulario: true });
    }
  });

  alCambiar((motivo) => {
    pintarResumenes();
    if (abierto && motivo !== 'favorito') {
      const scroll = $('#carrito-cuerpo').scrollTop;
      const foco = document.activeElement?.closest('[data-clave]')?.dataset.clave;
      const cual = document.activeElement?.dataset.lineaCant;
      pintarCuerpo();
      $('#carrito-cuerpo').scrollTop = scroll;
      if (foco) d.querySelector(`[data-clave="${CSS.escape(foco)}"] [data-linea-cant="${cual}"]`)?.focus();
    }
  });
  pintarResumenes();
}
