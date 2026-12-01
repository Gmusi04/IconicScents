// Vista rápida de un perfume.
import { estado, tieneDecants, tieneFrasco, premiumIncluido } from './store.js';
import { ML_SOLO_VIDRIO, OCASIONES } from './config.js';
import { visual, botonFavorito, configDecant, configFrasco, estadoFrasco, pintarPrecios, familiaTexto } from './tarjeta.js';
import { esc, dinero, bloquearScroll, sinMovimiento, TIPO_ETIQUETA, GENERO_ETIQUETA } from './util.js';

const $ = (s) => document.querySelector(s);

const lista = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}` : xs[0] ?? '');

// Una frase armada solo con las notas de la ficha, sin adornos.
function descripcion(p) {
  const n = p.notas;
  if (!n) return '';
  const partes = [];
  if (n.salida?.length) partes.push(`Abre con ${lista(n.salida.slice(0, 3))}`);
  if (n.corazon?.length) partes.push(`en el corazón lleva ${lista(n.corazon.slice(0, 3))}`);
  if (n.fondo?.length) partes.push(`y termina en ${lista(n.fondo.slice(0, 3))}`);
  return `${partes.join(', ').replace(', y termina', ' y termina')}.`;
}

function piramide(p) {
  const n = p.notas;
  if (!n) return '';
  const fila = (titulo, xs) =>
    xs?.length ? `<div><dt>${titulo}</dt><dd>${xs.map((x) => `<span>${esc(x)}</span>`).join('')}</dd></div>` : '';
  return `<section class="modal-bloque" aria-label="Notas">
    <h3>Notas</h3>
    <p class="modal-descripcion">${esc(descripcion(p))}</p>
    <dl class="piramide">${fila('Salida', n.salida)}${fila('Corazón', n.corazon)}${fila('Fondo', n.fondo)}</dl>
  </section>`;
}
let abierto = false;
let origen = null;

function contenido(p) {
  const sets = estado.sets.filter((s) => s.perfumes.includes(p.id));
  const datos = [
    p.marca && ['Marca', p.marca],
    TIPO_ETIQUETA[p.tipo] && ['Tipo', TIPO_ETIQUETA[p.tipo]],
    GENERO_ETIQUETA[p.genero] && ['Para', p.genero === 'unisex' ? 'Él y ella' : GENERO_ETIQUETA[p.genero].replace('Para ', '')],
    p.familia?.length && ['Estilo', familiaTexto(p)],
    p.ocasiones?.length && ['Ideal para', p.ocasiones.map((o) => OCASIONES.find((x) => x.id === o)?.nombre ?? o).join(' · ')],
  ].filter(Boolean);
  const pocos = tieneDecants(p) && p.mlDisponibles > 0 && p.mlDisponibles < 30;

  return `<div class="modal-rejilla">
    <div class="modal-visual">${visual(p, { grande: true })}${botonFavorito(p)}</div>
    <div class="modal-info">
      <p class="tarjeta-marca">${esc(p.marca)}</p>
      <h2 id="modal-titulo" class="modal-nombre">${esc(p.nombre)}</h2>
      ${datos.length ? `<dl class="modal-datos">${datos.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}

      ${tieneDecants(p) ? `<section class="modal-bloque" aria-label="Decant">
        <h3>Decant ${pocos ? '<span class="sello sello-pocos">Quedan pocos ml</span>' : ''}</h3>
        ${configDecant(p, { contexto: 'modal' })}
        <div class="modal-frascos" aria-hidden="true">
          ${premiumIncluido(p) ? '' : '<figure><img src="frascos/frasco-normal.jpg" alt="" loading="lazy"><figcaption>Normal</figcaption></figure>'}
          <figure><img src="frascos/frasco-premium.jpg" alt="" loading="lazy"><figcaption>Premium</figcaption></figure>
          ${p.precios[30] ? '<figure><img src="frascos/frasco-30ml.jpg" alt="" loading="lazy"><figcaption>30 ml</figcaption></figure>' : ''}
        </div>
        <p class="modal-nota">${!p.precios[30] ? '' : premiumIncluido(p) ? 'En 5 y 10 ml el frasco premium de aluminio ya va incluido.' : 'El frasco premium es de aluminio y suma lo mismo en 5 o 10 ml.'} ${!p.precios[30] ? '' : ML_SOLO_VIDRIO.map((m) => `El de ${m} ml`).join(' y ')} va en frasco de vidrio.</p>
      </section>` : ''}

      ${piramide(p)}

      ${tieneFrasco(p) ? `<section class="modal-bloque" aria-label="Frasco completo">
        <h3>Frasco completo ${estadoFrasco(p)}</h3>
        ${configFrasco(p)}
      </section>` : ''}

      ${sets.length ? `<section class="modal-bloque">
        <h3>También viene en</h3>
        <ul class="modal-sets">${sets.map((s) => `<li><a href="#set-${s.id}" data-cerrar>Discovery Set ${esc(s.nombre)}</a> <span>${dinero(s.precio)}</span></li>`).join('')}</ul>
      </section>` : ''}
    </div>
  </div>`;
}

export function abrirVista(id) {
  const p = estado.porId.get(id);
  if (!p) return;
  origen = document.activeElement;
  const d = $('#modal');
  $('#modal-contenido').innerHTML = contenido(p);
  pintarPrecios(d);
  if (!abierto) {
    d.classList.remove('cerrando');
    d.showModal();
    bloquearScroll(true);
    abierto = true;
  }
  d.querySelector('.modal-cerrar').focus();
}

export function cerrarVista() {
  const d = $('#modal');
  if (!abierto) return;
  abierto = false;
  bloquearScroll(false);
  const fin = () => {
    d.classList.remove('cerrando');
    d.close();
    origen?.focus?.({ preventScroll: true });
  };
  if (sinMovimiento()) return fin();
  d.classList.add('cerrando');
  d.addEventListener('animationend', fin, { once: true });
}

export function iniciarModal() {
  const d = $('#modal');
  d.addEventListener('cancel', (e) => {
    e.preventDefault();
    cerrarVista();
  });
  d.addEventListener('click', (e) => {
    if (e.target === d || e.target.closest('[data-cerrar]')) cerrarVista();
  });
}

export const vistaAbierta = () => abierto;
