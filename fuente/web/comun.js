const $ = (sel, raiz = document) => raiz.querySelector(sel);
const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const num = (n, dec = 0) =>
  n.toLocaleString('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: 'always' });
const eur = (n, dec = 0) => `${num(n, dec)} €`;
const pct = (n, dec = 0) => `${num(n * 100, dec)} %`;
const corto = (n) => {
  const a = Math.abs(n);
  if (a >= 1e6) return `${num(n / 1e6, 2)} M`;
  return a >= 1e4 ? `${num(n / 1e3)} mil` : num(n);
};
const signo = (n, dec = 0) => `${n >= 0 ? '+' : '−'}${num(Math.abs(n), dec)}`;

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];

function fecha(dias, desde = DATOS.inicio) {
  const [a, m, d] = desde.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + dias));
}
const fechaCorta = (f, conAnio = false) =>
  `${f.getUTCDate()} ${MESES[f.getUTCMonth()]}${conAnio ? ` ${f.getUTCFullYear()}` : ''}`;

const globo = document.createElement('div');
globo.className = 'globo';
globo.hidden = true;
document.body.append(globo);

document.addEventListener('pointermove', (e) => {
  const el = e.target.closest ? e.target.closest('[data-globo]') : null;
  globo.hidden = !el;
  if (!el) return;
  globo.textContent = el.dataset.globo;
  const x = Math.min(e.clientX + 14, innerWidth - globo.offsetWidth - 8);
  const y = e.clientY + 18 + globo.offsetHeight > innerHeight ? e.clientY - globo.offsetHeight - 12 : e.clientY + 18;
  globo.style.transform = `translate(${Math.max(8, x)}px, ${y}px)`;
});

const alRedimensionar = [];
let espera;
let anchoPrevio = innerWidth;
addEventListener('resize', () => {
  if (innerWidth === anchoPrevio) return;
  anchoPrevio = innerWidth;
  clearTimeout(espera);
  espera = setTimeout(() => alRedimensionar.forEach((f) => f()), 120);
});

function pestanas(raiz, alElegir) {
  const botones = $$('[role="tab"]', raiz);
  const elegir = (boton) => {
    botones.forEach((b) => {
      b.setAttribute('aria-selected', b === boton);
      b.tabIndex = b === boton ? 0 : -1;
    });
    alElegir(boton.dataset.valor);
  };
  botones.forEach((b, i) => {
    b.addEventListener('click', () => elegir(b));
    b.addEventListener('keydown', (e) => {
      const paso = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!paso) return;
      e.preventDefault();
      const otro = botones[(i + paso + botones.length) % botones.length];
      otro.focus();
      elegir(otro);
    });
  });
  return (valor) => elegir(botones.find((b) => b.dataset.valor === valor));
}
