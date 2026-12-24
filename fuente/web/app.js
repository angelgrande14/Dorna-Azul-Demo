const ICONOS = {
  inicio: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  pedido: 'M3 4h2.5L8 15h9.500L20 7H6.500M9.500 19.500h.01M16.500 19.500h.01',
  entrada: 'M12 3v11M7 10l5 5 5-5M4 20h16',
  ficha: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2h-2zM16 18h4v2h-4z',
  pesaje: 'M5 20h14l-2-9H7zM12 11V7M8 7h8a4 4 0 0 0-8 0zM12 14v3',
  salida: 'M12 15V4M7 8l5-5 5 5M4 20h16',
  recuento: 'M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2',
  descuadres: 'M4 9h16M4 15h16M16 4L8 20',
  atras: 'M15 5l-7 7 7 7',
};
const icono = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONOS[n]}"/></svg>`;

function qr(codigo) {
  const bits = [...QR[codigo]].map((h) => parseInt(h, 16).toString(2).padStart(4, '0')).join('').slice(-441).padStart(441, '0');
  let d = '';
  for (let i = 0; i < 441; i++) if (bits[i] === '1') d += `M${i % 21} ${Math.floor(i / 21)}h1v1h-1z`;
  return `<svg viewBox="0 0 21 21" shape-rendering="crispEdges" role="img" aria-label="Código QR ${esc(codigo)}"><path d="${d}" fill="#0b2a4a"/></svg>`;
}

const qrConCodigo = (codigo, sitio, producto) => `<div class="qr-codigo">${qr(codigo)}<b>${esc(sitio)}</b><em>${esc(producto)}</em></div>`;

async function copiarTexto(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = texto;
    document.body.append(area);
    area.select();
    const copiado = document.execCommand('copy');
    area.remove();
    return copiado;
  }
}

const app = (() => {
  const PANTALLAS = [
    ['inicio', 'Inicio', 'Lo urgente arriba y botones grandes'],
    ['pedido', 'Pedir material', 'Ves lo que queda, marcas y sale el resumen'],
    ['entrada', 'Entrada', 'Eliges proveedor y propone lo de la última vez'],
    ['ficha', 'Qué lleva cada palet', 'Escaneas el QR y ves qué hay y qué ha pasado'],
    ['pesaje', 'Pesaje', 'Pesas cinco latas y avisa si alguna se sale'],
    ['salida', 'Salida', 'Escaneas, dices cuánto y a dónde va'],
    ['recuento', 'Recuento', 'Cuentas sin ver la cifra esperada'],
    ['descuadres', 'Descuadres', 'Solo lo que no coincide, con su motivo'],
  ];
  const COMPRAS = {
    'Latas vacías OL-120': { proveedor: 'Envases Miño', unidad: 'ud', minimo: 8000, objetivo: 18000, paso: 4000, cantidad: 12000, lote: 'L-7802', caduca: '', zona: 'Estantería A' },
    'Cajas de cartón': { proveedor: 'Envases Miño', unidad: 'ud', minimo: 800, objetivo: 2000, paso: 500, cantidad: 1500, lote: 'C-318', caduca: '', zona: 'Estantería A' },
    'Aceite de oliva': { proveedor: 'Aceites Val Claro', unidad: 'l', minimo: 300, objetivo: 1000, paso: 200, cantidad: 1000, lote: 'AO-2612', caduca: '2028-05-31', zona: 'Estantería A' },
    'Mejillón cocido': { proveedor: 'Bateas do Sur', unidad: 'kg', minimo: 300, objetivo: 800, paso: 80, cantidad: 480, lote: 'ME-2612-05', caduca: '2027-06-15', zona: 'Cámara 1', temperatura: -20 },
    'Sardina congelada': { proveedor: 'Pescados Costa Norte', unidad: 'kg', minimo: 200, objetivo: 800, paso: 100, cantidad: 600, lote: 'S-2612-02', caduca: '2027-11-30', zona: 'Cámara 1', temperatura: -19 },
  };
  const ESTADOS = { falta: ['Falta', K.rojo, K.rojo], justo: ['Justo', '#8a5a00', K.amarillo], bien: ['Bien', K.verde, K.verde] };
  const PESAJES = { malo: [115, 116, 114, 109, 115], bueno: [115, 116, 114, 115, 117] };
  const OBJETIVO = 115;
  const MARGEN = 0.03;
  const CODIGOS = {
    'Mejillones en escabeche': 'PT-MEJ', 'Sardinillas en aceite': 'PT-SAR', 'Sardina congelada': 'MP-SAR', 'Mejillón cocido': 'MP-MEJ',
    'Aceite de oliva': 'MP-ACE', 'Latas vacías OL-120': 'ENV-LAT', 'Cajas de cartón': 'ENV-CAJ',
  };
  const TIPOS = { PT: 'producto terminado', MP: 'materia prima', ENV: 'envase' };
  const PREFIJOS = { 'Cámara 1': 'C1', 'Estantería A': 'A', 'Terminado 1': 'T1' };

  const inicial = () => ({
    pantalla: 'inicio', codigo: 'DA-1040', destino: 'Expedición', entra: 'Sardina congelada', siguiente: 1043, tostada: '', error: '',
    pesos: PESAJES.malo, resultado: null, ajustando: null, corregido: null,
    pedido: {}, resumen: false, enCamino: {},
    ultimo: { cuando: 'del 1 de diciembre', lineas: { 'Latas vacías OL-120': 12000, 'Cajas de cartón': 1500, 'Aceite de oliva': 1000 } },
    habitual: { 'Latas vacías OL-120': 8000, 'Cajas de cartón': 1000, 'Aceite de oliva': 600, 'Mejillón cocido': 400, 'Sardina congelada': 500 },
    bultos: {
      'DA-1040': { producto: 'Mejillones en escabeche', lote: 'F-261214', unidad: 'latas', zona: 'Terminado 1', hueco: 4, caduca: '2031-12-31' },
      'DA-1031': { producto: 'Sardina congelada', lote: 'S-2606-04', unidad: 'kg', zona: 'Cámara 1', hueco: 2, caduca: '2027-01-28' },
      'DA-1034': { producto: 'Mejillón cocido', lote: 'ME-2612-01', unidad: 'kg', zona: 'Cámara 1', hueco: 5, caduca: '2027-06-10' },
      'DA-1041': { producto: 'Sardinillas en aceite', lote: 'F-261215', unidad: 'latas', zona: 'Terminado 1', hueco: 5, caduca: '2031-12-31' },
      'DA-1019': { producto: 'Aceite de oliva', lote: 'AO-2609', unidad: 'l', zona: 'Estantería A', hueco: 1, caduca: '2028-02-28' },
      'DA-1022': { producto: 'Latas vacías OL-120', lote: 'L-7781', unidad: 'ud', zona: 'Estantería A', hueco: 2, caduca: '' },
      'DA-1027': { producto: 'Cajas de cartón', lote: 'C-310', unidad: 'ud', zona: 'Estantería A', hueco: 3, caduca: '' },
    },
    movimientos: [
      ['DA-1019', 'Entrada', 1000, 'Marta', '3 dic, 9:10'], ['DA-1019', 'Producción', -640, 'Iago', '18 dic, 8:05'],
      ['DA-1022', 'Entrada', 12000, 'Marta', '4 dic, 10:30'], ['DA-1022', 'Producción', -5400, 'Iago', '21 dic, 7:50'],
      ['DA-1027', 'Entrada', 1500, 'Marta', '9 dic, 11:15'], ['DA-1027', 'Producción', -380, 'Iago', '22 dic, 8:20'],
      ['DA-1031', 'Entrada', 600, 'Marta', '10 dic, 9:40'], ['DA-1031', 'Producción', -180, 'Iago', '16 dic, 7:45'],
      ['DA-1034', 'Entrada', 480, 'Marta', '11 dic, 9:05'], ['DA-1034', 'Producción', -120, 'Iago', '14 dic, 7:40'],
      ['DA-1040', 'Producción', 3600, 'Iago', '14 dic, 13:20'], ['DA-1040', 'Expedición', -1200, 'Uxía', '17 dic, 12:10'],
      ['DA-1041', 'Producción', 4800, 'Iago', '15 dic, 13:45'],
    ].map(([codigo, tipo, cantidad, quien, cuando]) => ({ codigo, tipo, cantidad, quien, cuando })),
    descuadres: [{ codigo: 'DA-1034', contado: 345 }],
  });
  let e = inicial();

  const stock = (codigo) => e.movimientos.filter((m) => m.codigo === codigo).reduce((s, m) => s + m.cantidad, 0);
  const total = (producto) => Object.keys(e.bultos).filter((c) => e.bultos[c].producto === producto).reduce((s, c) => s + stock(c), 0);
  const caduca = (f) => (f ? fechaCorta(fecha(0, f), true) : 'no caduca');
  const cabecera = (titulo, volver = 'inicio') => `<div class="app-cabecera"><button type="button" data-ir="${volver}" aria-label="Volver">${icono('atras')}</button><h3 tabindex="-1">${titulo}</h3></div>`;
  const error = () => (e.error ? `<div class="aviso mal" role="alert">${esc(e.error)}</div>` : '');
  const valor = (n) => $(`#pantalla [name="${n}"]`).value.trim();
  const mover = (codigo, tipo, cantidad) => e.movimientos.push({ codigo, tipo, cantidad, quien: 'Marta', cuando: 'hoy, ahora mismo' });
  const enZona = (zona) => Object.keys(e.bultos).filter((c) => e.bultos[c].zona === zona && stock(c) > 0);
  const sitio = (b) => `${PREFIJOS[b.zona]}-${String(b.hueco).padStart(2, '0')}`;
  const huecoLibre = (zona) => 1 + Math.max(0, ...Object.values(e.bultos).filter((b) => b.zona === zona).map((b) => b.hueco));

  const productosDe = (proveedor) => Object.keys(COMPRAS).filter((p) => COMPRAS[p].proveedor === proveedor);
  const conLoQueViene = (p) => total(p) + (e.enCamino[p] || 0);
  const estado = (p, n = conLoQueViene(p)) => (n < COMPRAS[p].minimo ? 'falta' : n < COMPRAS[p].minimo * 1.25 ? 'justo' : 'bien');
  const sugerido = (p) => Math.max(1, Math.ceil((COMPRAS[p].objetivo - conLoQueViene(p)) / COMPRAS[p].paso)) * COMPRAS[p].paso;
  const porUrgencia = () => Object.keys(COMPRAS).sort((a, b) => conLoQueViene(a) / COMPRAS[a].minimo - conLoQueViene(b) / COMPRAS[b].minimo);
  const textoResumen = () => { const n = Object.keys(e.pedido).length; return n ? `Ver el resumen (${n})` : 'Ver el resumen'; };

  function porProveedor() {
    const grupos = {};
    Object.entries(e.pedido).forEach(([p, n]) => {
      const { proveedor } = COMPRAS[p];
      grupos[proveedor] = [...(grupos[proveedor] || []), [p, n]];
    });
    return grupos;
  }
  const mensaje = (proveedor, lineas) => `Hola, ${proveedor}:\n\nQueremos hacer este pedido:\n${lineas.map(([p, n]) => `- ${p}: ${num(n)} ${COMPRAS[p].unidad}`).join('\n')}\n\n¿Nos confirmáis cuándo llegaría? Gracias.\n\nMarta, Dorna Azul`;
  const correo = (proveedor, lineas) => `mailto:?subject=${encodeURIComponent('Pedido de Dorna Azul')}&body=${encodeURIComponent(mensaje(proveedor, lineas).replace(/\n/g, '\r\n'))}`;

  function filaPedido(p) {
    const c = COMPRAS[p], hay = total(p), viene = e.enCamino[p] || 0, n = e.pedido[p], marcado = n !== undefined;
    const ancho = (v) => (v / Math.max(c.objetivo, hay + viene)) * 100;
    const [texto, color] = viene ? ['En camino', '#1b5f8f'] : ESTADOS[estado(p)];
    return `<div><label class="marcar"><input type="checkbox" data-pedir="${p}" ${marcado ? 'checked' : ''}><strong>${p}<small>Quedan ${num(hay)} ${c.unidad}, ${viene ? `vienen ${num(viene)}` : `mínimo ${num(c.minimo)}`}</small></strong><b style="color:${color}">${texto}</b></label>
      <div class="carril"><i style="width:${ancho(hay + viene)}%;background:${K.mar};opacity:.35"></i><i style="width:${ancho(hay)}%;background:${ESTADOS[estado(p, hay)][2]}"></i><u style="left:${ancho(c.minimo)}%"></u></div>
      <div class="pide" ${marcado ? '' : 'hidden'}><div class="cantidad"><button type="button" data-sumar="${p}" data-paso="${-c.paso}" aria-label="Quitar ${num(c.paso)}">−</button><input type="number" min="1" inputmode="numeric" data-cuanto="${p}" aria-label="Cuánto pedir de ${p}" value="${marcado ? n : ''}"><button type="button" data-sumar="${p}" data-paso="${c.paso}" aria-label="Añadir ${num(c.paso)}">+</button></div><small>${c.unidad}, de ${num(c.paso)} en ${num(c.paso)}</small></div></div>`;
  }

  const VISTAS = {
    inicio() {
      const bajos = Object.keys(COMPRAS).filter((p) => total(p) < COMPRAS[p].minimo);
      const urgentes = Object.keys(COMPRAS).filter((p) => estado(p) === 'falta').length;
      return `<div class="app-cabecera"><div><h3 tabindex="-1">Buenos días, Marta</h3><span>Jueves, 24 de diciembre</span></div></div>
        <div class="app-cuerpo">
          ${bajos.map((p) => `<div class="aviso ${estado(p) === 'falta' ? 'mal' : ''}"><strong>${p}: por debajo del mínimo</strong>Quedan ${num(total(p))} y el mínimo es ${num(COMPRAS[p].minimo)}${e.enCamino[p] ? `. Vienen ${num(e.enCamino[p])}` : ''}</div>`).join('')}
          <div class="aviso"><strong>Sardina congelada, lote S-2606-04</strong>Caduca en 35 días: úsala primero</div>
          <div class="mosaico">
            ${[['entrada', 'Entrada'], ['salida', 'Salida'], ['pesaje', 'Pesaje'], ['ficha', 'Escanear']].map(([p, t]) => `<button type="button" data-ir="${p}">${icono(p)}${t}</button>`).join('')}
            <button type="button" class="ancha" data-ir="pedido">${icono('pedido')}<span>Pedir material</span>${urgentes ? `<span class="chapa">${urgentes}</span>` : ''}</button>
            <button type="button" class="ancha" data-ir="recuento">${icono('recuento')}<span>Hoy toca: Estantería A</span></button>
            <button type="button" class="ancha" data-ir="descuadres">${icono('descuadres')}<span>Descuadres</span>${e.descuadres.length ? `<span class="chapa">${e.descuadres.length}</span>` : ''}</button>
          </div>
        </div>`;
    },
    pedido() {
      if (e.resumen) {
        return `${cabecera('Resumen del pedido', 'pedido')}<div class="app-cuerpo">
          <div class="ficha-lista">${Object.entries(porProveedor()).map(([proveedor, lineas]) => `<div><strong>${proveedor}</strong>
            <ul class="historial">${lineas.map(([p, n]) => `<li><span>${p}</span><b>${num(n)} ${COMPRAS[p].unidad}</b></li>`).join('')}</ul>
            <div class="par"><button type="button" class="boton-app segundo" data-copiar="${proveedor}">Copiar</button><a class="boton-app segundo" href="${esc(correo(proveedor, lineas))}">Correo</a></div></div>`).join('')}</div>
          <button type="button" class="boton-app" data-hacer="confirmarPedido">Marcar como pedido</button>
          <button type="button" class="boton-app segundo" data-hacer="guardarHabitual">Guardar como habitual</button></div>`;
      }
      return `${cabecera('Pedir material')}<div class="app-cuerpo">
        <div class="campo">Empezar con<div class="segmentos"><button type="button" data-cargar="falta">Lo que falta</button><button type="button" data-cargar="ultimo">El último</button><button type="button" data-cargar="habitual">El habitual</button></div></div>
        <div class="ficha-lista">${porUrgencia().map(filaPedido).join('')}</div>
        <div class="pie-fijo"><button type="button" class="boton-app" data-hacer="verResumen">${textoResumen()}</button></div></div>`;
    },
    entrada() {
      const p = COMPRAS[e.entra], pedido = e.enCamino[e.entra], cantidad = pedido || p.cantidad;
      const opciones = (lista, elegida) => lista.map((n) => `<option ${n === elegida ? 'selected' : ''}>${n}</option>`).join('');
      return `${cabecera('Entrada de mercancía')}<div class="app-cuerpo">
        <label>Proveedor<select name="proveedor">${opciones([...new Set(Object.values(COMPRAS).map((c) => c.proveedor))], p.proveedor)}</select></label>
        <div class="aviso bien">${pedido ? `Relleno con lo que pediste: ${num(pedido)} ${p.unidad}.` : 'Relleno con lo de la última vez.'} Cambia solo lo que sea distinto.</div>
        <label>Producto<select name="producto">${opciones(productosDe(p.proveedor), e.entra)}</select></label>
        <div class="par">
          <label>En el albarán (${p.unidad})<input name="albaran" type="number" min="1" inputmode="decimal" value="${cantidad}"></label>
          <label>Recibido (${p.unidad})<input name="recibido" type="number" min="1" inputmode="decimal" value="${cantidad}"></label>
        </div>
        <div class="par">
          <label>Lote<input name="lote" maxlength="20" value="${esc(p.lote)}"></label>
          ${p.temperatura ? `<label>Temperatura (°C)<input name="temperatura" type="number" value="${p.temperatura}"></label>` : ''}
        </div>
        ${p.caduca ? `<label>Caducidad<input name="caduca" type="date" value="${p.caduca}"></label>` : ''}
        ${error()}
        <button type="button" class="boton-app" data-hacer="guardarEntrada">Guardar y crear el QR</button></div>`;
    },
    ficha() {
      const b = e.bultos[e.codigo];
      return `${cabecera('Qué lleva este palet')}<div class="app-cuerpo">
        <div class="etiqueta">${qrConCodigo(e.codigo, sitio(b), CODIGOS[b.producto])}<div><span>${esc(e.codigo)}</span><strong>${esc(b.producto)}</strong><span>Lote ${esc(b.lote)}</span><span>Caduca: ${caduca(b.caduca)}</span><span>${esc(b.zona)}, hueco ${b.hueco}</span></div><small>Etiqueta pegada en el palet. A simple vista: su sitio (${sitio(b)}) y qué es (${TIPOS[CODIGOS[b.producto].split('-')[0]]}). Al escanear el QR se abre esta pantalla.</small></div>
        <div class="cifra-app"><span>Queda</span><b>${num(stock(e.codigo))} ${b.unidad}</b></div>
        <ul class="historial">${e.movimientos.filter((m) => m.codigo === e.codigo).reverse().map((m) => `<li><span>${esc(m.tipo)}</span><b class="${m.cantidad < 0 ? 'menos' : 'mas'}">${signo(m.cantidad)}</b><small>${esc(m.quien)} · ${esc(m.cuando)}</small></li>`).join('')}</ul>
        <button type="button" class="boton-app" data-ir="salida">Sacar de este palet</button>
        <button type="button" class="boton-app segundo" data-hacer="otro">Escanear otro</button></div>`;
    },
    salida() {
      const b = e.bultos[e.codigo], hay = stock(e.codigo);
      return `${cabecera('Salida')}<div class="app-cuerpo">
        <button type="button" class="visor" data-hacer="otro">${qr(e.codigo)}<div><strong>${esc(b.producto)}</strong><span>${esc(e.codigo)} · lote ${esc(b.lote)}</span><br><span>Toca para escanear otro</span></div></button>
        <div class="cifra-app"><span>Hay</span><b>${num(hay)} ${b.unidad}</b></div>
        <div class="campo">Cuánto sale<div class="cantidad"><button type="button" data-hacer="menos" aria-label="Quitar">−</button><input name="cuanto" type="number" min="1" inputmode="numeric" aria-label="Cuánto sale" value="${Math.min(hay, b.unidad === 'latas' ? 600 : 100)}"><button type="button" data-hacer="mas" aria-label="Añadir">+</button></div></div>
        <div class="campo">A dónde va<div class="segmentos">${['Producción', 'Expedición', 'Merma'].map((d) => `<button type="button" data-destino="${d}" aria-pressed="${d === e.destino}">${d}</button>`).join('')}</div></div>
        <label id="motivo" ${e.destino === 'Merma' ? '' : 'hidden'}>Motivo<select name="motivo"><option>Lata abollada</option><option>Caducado</option><option>Rotura al mover</option></select></label>
        ${error()}
        <button type="button" class="boton-app" data-hacer="guardarSalida" ${hay > 0 ? '' : 'disabled'}>Confirmar la salida</button></div>`;
    },
    pesaje() {
      return `${cabecera('Pesaje de latas')}<div class="app-cuerpo">
        <div class="cifra-app"><span>Mejillones en escabeche<br><small>Lote F-261223</small></span><b>${OBJETIVO} g</b></div>
        <div class="campo">Pesa cinco latas (gramos)<div class="pesos">${e.pesos.map((p, i) => `<input type="number" inputmode="decimal" data-peso="${i}" aria-label="Lata ${i + 1}" value="${p}">`).join('')}</div></div>
        <div id="resultado-peso" class="ficha-lista" aria-live="polite"></div>
        <button type="button" class="boton-app segundo" data-hacer="otroPesaje">Probar con otro lote</button></div>`;
    },
    recuento() {
      const r = e.resultado;
      if (r) {
        return `${cabecera('Recuento terminado')}<div class="app-cuerpo">
          <div class="aviso ${r.mal ? '' : 'bien'}"><strong>${r.bien} de ${r.bien + r.mal} cuadran</strong>${r.mal ? 'Solo hay que revisar lo que no coincide' : 'Zona al día, no hay nada que revisar'}</div>
          ${r.mal ? '<button type="button" class="boton-app" data-ir="descuadres">Ver lo que no cuadra</button>' : ''}
          <button type="button" class="boton-app segundo" data-hacer="repetir">Contar otra vez</button></div>`;
      }
      return `${cabecera('Recuento: Estantería A')}<div class="app-cuerpo">
        <div class="aviso">Escribe lo que ves. No te decimos cuánto debería haber, para que cuentes de verdad.</div>
        <div class="ficha-lista">${enZona('Estantería A').map((c) => `<div><strong>${esc(e.bultos[c].producto)}<small>${esc(c)}</small></strong><input type="number" min="0" inputmode="numeric" data-contar="${esc(c)}" aria-label="Contado de ${esc(e.bultos[c].producto)}" placeholder="Cuántos hay (${e.bultos[c].unidad})"></div>`).join('')}</div>
        ${error()}
        <button type="button" class="boton-app" data-hacer="terminarRecuento">Terminar</button>
        <button type="button" class="boton-app segundo" data-hacer="rellenar">Rellenar con un ejemplo</button></div>`;
    },
    descuadres() {
      const c = e.bultos[e.corregido];
      return `${cabecera('Descuadres')}<div class="app-cuerpo">
        ${c ? `<div class="aviso bien" role="status"><strong>${esc(c.producto)}: corregido a ${num(stock(e.corregido))} ${c.unidad}</strong>Queda apuntado con tu nombre, la hora y el motivo.</div>
          <button type="button" class="boton-app segundo" data-ir="ficha">Ver el historial de ese palet</button>` : ''}
        ${e.descuadres.length ? '' : '<div class="aviso bien"><strong>Todo cuadra</strong>No hay nada pendiente de revisar</div>'}
        <div class="ficha-lista">${e.descuadres.map((d) => {
          const b = e.bultos[d.codigo], hay = stock(d.codigo);
          return `<div><strong>${esc(b.producto)}<small>${esc(d.codigo)} · ${esc(b.zona)}</small></strong>
            <div class="comparar"><span><b>${num(hay)}</b>apuntado</span><span><b>${num(d.contado)}</b>contado</span><span><b class="${d.contado < hay ? 'menos' : 'mas'}">${signo(d.contado - hay)}</b>${b.unidad}</span></div>
            ${e.ajustando === d.codigo
              ? `<label>Qué ha pasado<select name="causa"><option>Merma sin apuntar</option><option>Salida sin apuntar</option><option>Error en la entrada</option></select></label><button type="button" class="boton-app" data-ajustar="${esc(d.codigo)}">Confirmar el ajuste</button>`
              : `<div class="par"><button type="button" class="boton-app segundo" data-recontar="${esc(d.codigo)}">Recontar</button><button type="button" class="boton-app" data-abrir="${esc(d.codigo)}">Ajustar</button></div>`}</div>`;
        }).join('')}</div></div>`;
    },
  };

  function evaluarPesos() {
    const caja = $('#resultado-peso');
    if (!caja) return;
    const entradas = $$('[data-peso]');
    const pesos = entradas.map((i) => Number(i.value)).filter((p) => p > 0);
    const fuera = (p) => Math.abs(p - OBJETIVO) > OBJETIVO * MARGEN;
    entradas.forEach((i) => i.classList.toggle('mal', i.value !== '' && fuera(Number(i.value))));
    const media = pesos.reduce((s, p) => s + p, 0) / (pesos.length || 1);
    const malas = pesos.filter(fuera).length;
    const mal = malas > 0 || fuera(media);
    caja.innerHTML = `<div><div class="comparar"><span><b>${num(media, 1)} g</b>media</span><span><b>±${num(OBJETIVO * MARGEN, 1)} g</b>margen</span><span><b>${malas}</b>fuera</span></div></div>
      <div class="aviso ${mal ? 'mal' : 'bien'}"><strong>${mal ? 'Lote retenido' : 'Lote correcto'}</strong>${mal ? 'No se puede expedir hasta que calidad lo revise' : 'Todas las latas están dentro del margen'}</div>`;
  }

  function pintar(enfocar = false) {
    const raiz = $('#pantalla');
    raiz.innerHTML = VISTAS[e.pantalla]();
    if (e.tostada) $('.app-cuerpo', raiz).insertAdjacentHTML('afterbegin', `<div class="aviso bien" role="status">${esc(e.tostada)}</div>`);
    raiz.scrollTop = 0;
    evaluarPesos();
    $$('#lista-pantallas button').forEach((b) => {
      const activa = b.dataset.valor === e.pantalla;
      b.setAttribute('aria-selected', activa);
      b.tabIndex = activa ? 0 : -1;
    });
    if (enfocar) $('h3', raiz).focus({ preventScroll: true });
    e.tostada = '';
    e.error = '';
    e.corregido = null;
  }

  const ir = (pantalla) => {
    e.pantalla = pantalla;
    e.ajustando = null;
    e.resumen = false;
    if (pantalla === 'entrada') e.entra = Object.keys(e.enCamino)[0] || e.entra;
  };

  function cargar(origen) {
    const faltan = porUrgencia().filter((p) => estado(p) !== 'bien');
    e.pedido = origen === 'falta' ? Object.fromEntries(faltan.map((p) => [p, sugerido(p)])) : { ...(origen === 'ultimo' ? e.ultimo.lineas : e.habitual) };
    const texto = { falta: 'Marcado lo que falta o va justo.', ultimo: `Cargado el pedido ${e.ultimo.cuando}.`, habitual: 'Cargado el pedido habitual.' }[origen];
    e.tostada = origen === 'falta' && !faltan.length ? 'Ahora no hace falta pedir nada.' : `${texto} Cambia lo que quieras.`;
  }

  const ACCIONES = {
    guardarEntrada() {
      const p = COMPRAS[e.entra], albaran = Number(valor('albaran')), recibido = Number(valor('recibido')), lote = valor('lote');
      if (!(recibido > 0) || !(albaran > 0) || !lote) { e.error = 'Falta la cantidad o el lote.'; return; }
      if (p.temperatura && !(Number(valor('temperatura')) <= -15)) { e.error = 'Temperatura demasiado alta para congelado: avisa a calidad antes de aceptarlo.'; return; }
      const codigo = `DA-${e.siguiente++}`;
      e.bultos[codigo] = { producto: e.entra, lote, unidad: p.unidad, zona: p.zona, hueco: huecoLibre(p.zona), caduca: p.caduca ? valor('caduca') : '' };
      mover(codigo, 'Entrada', recibido);
      delete e.enCamino[e.entra];
      e.codigo = codigo;
      const falta = albaran - recibido;
      ir('ficha');
      const diferencia = falta ? ` ${falta > 0 ? 'Faltan' : 'Sobran'} ${num(Math.abs(falta))} ${p.unidad} respecto al albarán.` : '';
      e.tostada = `Guardado.${diferencia} Imprime la etiqueta y llévalo a ${sitio(e.bultos[codigo])}.`;
    },
    otro() {
      const codigos = Object.keys(e.bultos);
      e.codigo = codigos[(codigos.indexOf(e.codigo) + 1) % codigos.length];
    },
    guardarSalida() {
      const cuanto = Number(valor('cuanto')), hay = stock(e.codigo);
      if (!(cuanto > 0) || cuanto > hay) { e.error = `Pon una cantidad entre 1 y ${num(hay)}.`; return; }
      mover(e.codigo, e.destino === 'Merma' ? `Merma: ${valor('motivo').toLowerCase()}` : e.destino, -cuanto);
      ir('ficha');
      e.tostada = `Salida apuntada. Quedan ${num(stock(e.codigo))} ${e.bultos[e.codigo].unidad}.`;
    },
    otroPesaje() { e.pesos = e.pesos === PESAJES.malo ? PESAJES.bueno : PESAJES.malo; },
    terminarRecuento() {
      const campos = $$('#pantalla [data-contar]');
      if (campos.some((c) => c.value === '' || Number(c.value) < 0)) { e.error = 'Falta alguna cantidad por escribir.'; return; }
      const contados = campos.map((c) => ({ codigo: c.dataset.contar, contado: Number(c.value) }));
      const mal = contados.filter((c) => c.contado !== stock(c.codigo));
      e.descuadres = e.descuadres.filter((d) => !contados.some((c) => c.codigo === d.codigo)).concat(mal);
      e.resultado = { bien: contados.length - mal.length, mal: mal.length };
    },
    repetir() { e.resultado = null; },
    verResumen() {
      const cantidades = Object.values(e.pedido);
      if (!cantidades.length) e.error = 'Marca al menos un producto.';
      else if (cantidades.some((n) => !(n > 0))) e.error = 'Falta alguna cantidad.';
      else e.resumen = true;
    },
    guardarHabitual() {
      e.habitual = { ...e.pedido };
      e.tostada = 'Guardado. Lo tienes siempre en «El habitual».';
    },
    confirmarPedido() {
      Object.entries(e.pedido).forEach(([p, n]) => { e.enCamino[p] = (e.enCamino[p] || 0) + n; });
      e.ultimo = { cuando: 'de hoy', lineas: e.pedido };
      e.pedido = {};
      e.resumen = false;
      e.tostada = 'Pedido apuntado. Cuando llegue, la entrada saldrá ya rellena.';
    },
  };

  function alPulsar(ev) {
    const b = ev.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.hacer === 'mas' || d.hacer === 'menos') {
      const campo = $('#pantalla [name="cuanto"]'), paso = e.bultos[e.codigo].unidad === 'latas' ? 50 : 10;
      campo.value = Math.max(0, Math.min(stock(e.codigo), Number(campo.value) + (d.hacer === 'mas' ? paso : -paso)));
      return;
    }
    if (d.hacer === 'rellenar') {
      const yaCorregido = e.movimientos.some((m) => m.codigo === 'DA-1022' && m.tipo.startsWith('Ajuste'));
      $$('#pantalla [data-contar]').forEach((c) => { c.value = stock(c.dataset.contar) - (c.dataset.contar === 'DA-1022' && !yaCorregido ? 200 : 0); });
      return;
    }
    if (d.sumar) {
      e.pedido[d.sumar] = Math.max(0, e.pedido[d.sumar] + Number(d.paso));
      $(`#pantalla [data-cuanto="${d.sumar}"]`).value = e.pedido[d.sumar];
      return;
    }
    if (d.copiar) {
      copiarTexto(mensaje(d.copiar, porProveedor()[d.copiar])).then((copiado) => { b.textContent = copiado ? 'Copiado' : 'No se pudo copiar'; });
      return;
    }
    if (d.destino) {
      e.destino = d.destino;
      $$('#pantalla [data-destino]').forEach((s) => s.setAttribute('aria-pressed', s === b));
      $('#motivo').hidden = d.destino !== 'Merma';
      return;
    }
    if (d.ir) ir(d.ir);
    else if (d.hacer) ACCIONES[d.hacer]();
    else if (d.cargar) cargar(d.cargar);
    else if (d.abrir) e.ajustando = d.abrir;
    else if (d.recontar) {
      e.descuadres = e.descuadres.filter((x) => x.codigo !== d.recontar);
      e.tostada = 'Se vuelve a pedir el recuento de ese palet.';
    } else if (d.ajustar) {
      const x = e.descuadres.find((y) => y.codigo === d.ajustar);
      mover(x.codigo, `Ajuste: ${valor('causa').toLowerCase()}`, x.contado - stock(x.codigo));
      e.descuadres = e.descuadres.filter((y) => y !== x);
      e.codigo = e.corregido = x.codigo;
      e.ajustando = null;
    }
    if (e.error) {
      $$('#pantalla .aviso[role="alert"]').forEach((a) => a.remove());
      b.insertAdjacentHTML('beforebegin', error());
      e.error = '';
      return;
    }
    pintar(true);
  }

  function iniciar() {
    $('#lista-pantallas').innerHTML = PANTALLAS.map(([v, t, d]) => `<button type="button" role="tab" data-valor="${v}">${icono(v)}<strong>${t}</strong><span>${d}</span></button>`).join('');
    pestanas($('#lista-pantallas'), (v) => { ir(v); pintar(); });
    const raiz = $('#pantalla');
    raiz.addEventListener('click', alPulsar);
    raiz.addEventListener('input', ({ target }) => {
      if (target.dataset.peso) evaluarPesos();
      if (target.dataset.cuanto) e.pedido[target.dataset.cuanto] = Number(target.value);
    });
    raiz.addEventListener('change', ({ target }) => {
      if (target.name === 'proveedor' || target.name === 'producto') {
        const suyos = productosDe(target.value);
        e.entra = target.name === 'producto' ? target.value : suyos.find((p) => e.enCamino[p]) || suyos[0];
        pintar();
      } else if (target.dataset.pedir) {
        const p = target.dataset.pedir, pide = $('.pide', target.closest('.ficha-lista > div'));
        if (target.checked) e.pedido[p] = sugerido(p);
        else delete e.pedido[p];
        pide.hidden = !target.checked;
        $('input', pide).value = e.pedido[p] || '';
        $('#pantalla [data-hacer="verResumen"]').textContent = textoResumen();
      }
    });
    $('#reiniciar').addEventListener('click', () => { e = inicial(); pintar(); });
    pintar();
  }
  return { iniciar };
})();
app.iniciar();

function pintarMapas() {
  const vertical = innerWidth < 860;
  $('#mapa-hoy').innerHTML = mapaProceso('hoy', vertical);
  $('#mapa-app').innerHTML = mapaProceso('app', vertical);
}
pintarMapas();
alRedimensionar.push(pintarMapas);

$('#logo').innerHTML = `<svg viewBox="-60 -95 120 125">${dorna(0, 0, 1)}</svg>`;
$('#lata-portada').innerHTML = `<svg viewBox="0 0 560 400" role="img" aria-label="Lata de conservas Dorna Azul con una etiqueta QR">
  <rect x="26" y="62" width="500" height="290" rx="120" fill="#081f38"/>
  <rect x="20" y="42" width="500" height="290" rx="120" fill="${K.acero}" stroke="#fff" stroke-width="5"/>
  <rect x="44" y="66" width="452" height="242" rx="98" fill="#fbf6ec" stroke="${K.gris}" stroke-width="3"/>
  <clipPath id="tapa"><rect x="52" y="74" width="436" height="226" rx="91"/></clipPath>
  <g clip-path="url(#tapa)"><rect x="52" y="74" width="436" height="226" fill="${K.cielo}"/>
    <path d="M52 218q27 -16 54 0t54 0 54 0 54 0 54 0 54 0 54 0 54 0v90H52z" fill="${K.mar}"/>
    <path d="M52 238q27 -14 54 0t54 0 54 0 54 0 54 0 54 0 54 0 54 0" fill="none" stroke="#fff" stroke-width="5" opacity=".7"/>
    <circle cx="398" cy="128" r="26" fill="${K.amarillo}"/></g>
  ${dorna(250, 208, 1.35)}
  <text x="270" y="282" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="34" fill="#fff" letter-spacing="3">DORNA AZUL</text>
  <g transform="translate(424 268) rotate(7)"><rect width="118" height="118" rx="9" fill="#fff" stroke="${K.navy}" stroke-width="3"/><svg x="14" y="14" width="90" height="90">${qr('DA-1040')}</svg></g></svg>`;
