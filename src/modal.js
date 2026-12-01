// Vista rápida de un perfume.
import { estado, tieneDecants, tieneFrasco, premiumIncluido } from './store.js';
import { visual, botonFavorito, configDecant, configFrasco, estadoFrasco, pintarPrecios } from './tarjeta.js';
import { esc, dinero, bloquearScroll, sinMovimiento, TIPO_ETIQUETA, GENERO_ETIQUETA } from './util.js';

const $ = (s) => document.querySelector(s);
let abierto = false;
let origen = null;

function contenido(p) {
  const sets = estado.sets.filter((s) => s.perfumes.includes(p.id));
  const datos = [
    p.marca && ['Marca', p.marca],
    TIPO_ETIQUETA[p.tipo] && ['Tipo', TIPO_ETIQUETA[p.tipo]],
    GENERO_ETIQUETA[p.genero] && ['Para', GENERO_ETIQUETA[p.genero].replace('Para ', '')],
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
        ${premiumIncluido(p) ? '' : '<p class="modal-nota">El frasco premium es de aluminio. Suma lo mismo en cualquier tamaño.</p>'}
      </section>` : ''}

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
