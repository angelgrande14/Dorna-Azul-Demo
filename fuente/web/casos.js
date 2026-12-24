const casos = (() => {
  const raiz = $('#caso');
  const texto = (titulo, situacion, hoy, conApp, extra = '') => `<div class="caso-texto"><h3>${titulo}</h3><p>${situacion}</p>
    <dl class="contraste"><div><dt>Hoy, creemos</dt><dd>${hoy}</dd></div><div><dt>Con la app</dt><dd>${conApp}</dd></div></dl>${extra}</div>`;
  const chips = (opciones, activa) => opciones.map(([v, t]) => `<button type="button" data-opcion="${v}" aria-pressed="${v === activa}">${t}</button>`).join('');
  const deslizador = (id, t, min, max, paso, v) => `<label class="deslizador">${t}<output id="${id}-valor"></output><input id="${id}" type="range" min="${min}" max="${max}" step="${paso}" value="${v}"></label>`;

  function retirada() {
    const { entrada, fabricados } = DATOS.retirada;
    let elegido = 'todo';
    raiz.innerHTML = `<div class="caso">${texto('Un cliente avisa: esas latas están mal', 'Hay que saber qué más se fabricó con el mismo mejillón y a quién se le ha vendido.',
      'Se reconstruye a mano, albarán por albarán.', 'Se busca el lote y sale la lista de clientes a los que llamar.',
      `<div class="grupo"><div class="chips" aria-label="Lote fabricado">${chips([['todo', 'Todo'], ...fabricados.map((f) => [f.codigo, f.codigo])], elegido)}</div><div class="cifras" id="retirada-cifras"></div></div>`)}
      <div id="retirada-dibujo"></div></div>`;

    const pintar = () => {
      const visibles = fabricados.filter((f) => elegido === 'todo' || f.codigo === elegido);
      const envios = visibles.flatMap((f) => f.envios);
      const clientes = [...new Set(envios.map((v) => v.cliente))];
      const almacen = visibles.reduce((s, f) => s + f.almacen, 0);
      $('#retirada-cifras').innerHTML = `<div><b>${clientes.length}</b>clientes que avisar</div><div><b>${new Set(clientes.map((c) => DATOS.clientes[c][1])).size}</b>países</div><div><b>${num(almacen)}</b>latas por bloquear</div>`;

      if (innerWidth < 860) {
        $('#retirada-dibujo').innerHTML = `<ul class="lista-envios">${envios.map((v) => `<li><span>${DATOS.clientes[v.cliente][0]}<br><small>${fechaCorta(fecha(0, v.fecha), true)}</small></span><b>${num(v.latas)} latas</b></li>`).join('')}</ul>`;
        return;
      }
      const filas = [...new Set(fabricados.flatMap((f) => f.envios.map((v) => v.cliente)))];
      const alto = 56, yFila = (i) => 26 + i * alto;
      const yLote = [120, 370];
      const caja = (x, y, w, titulo, lineas, color, fondo, vivo = true) => `<g opacity="${vivo ? 1 : 0.25}"><rect x="${x}" y="${y}" width="${w}" height="${34 + lineas.length * 21}" rx="10" fill="${fondo}" stroke="${color}" stroke-width="2.500"/>
        <text x="${x + 14}" y="${y + 25}" font-size="17" font-weight="700" fill="${K.navy}">${titulo}</text>${lineas.map((l, i) => `<text x="${x + 14}" y="${y + 46 + i * 20}" font-size="15" fill="#3b5064">${l}</text>`).join('')}</g>`;
      const curva = (x1, y1, x2, y2, latas, color, vivo) => `<path d="M${x1} ${y1}C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}" fill="none" stroke="${color}" stroke-width="${Math.max(3, latas / 75)}" opacity="${vivo ? 0.5 : 0.08}"/>`;
      let lazos = '', cajas = '';
      fabricados.forEach((f, i) => {
        const vivo = visibles.includes(f), salidas = f.envios.length + (f.almacen ? 1 : 0), y0 = yLote[i];
        lazos += curva(176, 262, 262, y0 + 38, 1700, K.rojo, vivo);
        f.envios.forEach((v, j) => { lazos += curva(420, y0 + 8 + ((j + 0.5) * 60) / salidas, 520, yFila(filas.indexOf(v.cliente)) + 22, v.latas, K.rojo, vivo); });
        if (f.almacen) lazos += curva(420, y0 + 8 + ((salidas - 0.5) * 60) / salidas, 520, yFila(filas.length) + 22, f.almacen, K.amarillo, vivo);
        cajas += caja(262, y0, 158, f.codigo, [`${num(f.latas)} latas`, `Hecho el ${fechaCorta(fecha(0, f.fecha))}`], K.rojo, '#fff', vivo);
      });
      cajas += filas.map((c, i) => {
        const suyos = envios.filter((v) => v.cliente === c), vivo = suyos.length > 0;
        const latas = suyos.reduce((s, v) => s + v.latas, 0);
        return `<g opacity="${vivo ? 1 : 0.25}"><rect x="520" y="${yFila(i)}" width="260" height="45" rx="8" fill="#fff" stroke="${K.rojo}" stroke-width="2"/>
          <text x="532" y="${yFila(i) + 19}" font-size="15.500" font-weight="700" fill="${K.navy}">${DATOS.clientes[c][0]}</text>
          <text x="532" y="${yFila(i) + 37}" font-size="14" fill="#3b5064">${DATOS.paises[DATOS.clientes[c][1]].nombre}${vivo ? `, ${num(latas)} latas` : ''}</text></g>`;
      }).join('');
      cajas += `<g opacity="${almacen ? 1 : 0.25}"><rect x="520" y="${yFila(filas.length)}" width="260" height="45" rx="8" fill="#fdf1d3" stroke="${K.amarillo}" stroke-width="2.500"/>
        <text x="532" y="${yFila(filas.length) + 19}" font-size="15.500" font-weight="700" fill="${K.navy}">Siguen en el almacén</text><text x="532" y="${yFila(filas.length) + 37}" font-size="14" fill="#3b5064">${num(almacen)} latas, bloqueadas</text></g>`;
      cajas += caja(4, 210, 172, entrada.codigo, [entrada.producto, `${num(entrada.kg)} kg, ${fechaCorta(fecha(0, entrada.fecha))}`, entrada.proveedor], K.navy, '#cfe5f0');
      $('#retirada-dibujo').innerHTML = `<svg viewBox="0 0 784 540" role="img" aria-label="Del lote de mejillón a los clientes que lo han recibido">
        <g font-size="14" font-weight="600" fill="#51667a"><text x="4" y="16">Lo que entró</text><text x="262" y="16">Lo que se fabricó</text><text x="520" y="16">Dónde está ahora</text></g>${lazos}${cajas}</svg>`;
    };
    $('.chips', raiz).addEventListener('click', (ev) => {
      const b = ev.target.closest('button');
      if (!b) return;
      elegido = b.dataset.opcion;
      $$('.chips button', raiz).forEach((x) => x.setAttribute('aria-pressed', x === b));
      pintar();
    });
    return pintar;
  }

  const LOTES_PESO = {
    dudoso: ['Media buena, latas malas', [115.4, 115.1, 116, 115.6, 114.9, 115.8, 109.2, 115.3, 115.7, 116.2, 115, 115.5, 114.8, 121.3, 115.9, 115.2, 114.7, 115.6, 115.4, 115.1]],
    baja: ['Se va quedando corto', [115.3, 115, 114.8, 115.1, 114.5, 114.2, 114.4, 113.8, 113.5, 113.7, 113, 112.8, 112.5, 112.6, 111.9, 111.6, 111.3, 111, 110.6, 110.4]],
    normal: ['Todo en orden', [115.2, 114.6, 115.9, 116.1, 114.8, 115.4, 115, 116.3, 114.4, 115.7, 115.1, 114.9, 116, 115.3, 114.7, 115.8, 115.5, 114.5, 115.6, 115.2]],
  };

  function llenado() {
    let lote = 'dudoso';
    raiz.innerHTML = `<div class="caso">${texto('¿La lata lleva lo que dice?', 'Se pesan 20 latas de un lote que deberían llevar 115 g.',
      'Se anota la media. Si la media sale bien, las latas malas no se ven.', 'Avisa si se sale la media o si se sale una sola lata, y retiene el lote.',
      `<div class="grupo"><div class="chips" aria-label="Lote de ejemplo">${chips(Object.entries(LOTES_PESO).map(([k, [n]]) => [k, n]), lote)}</div>${deslizador('margen', 'Margen permitido', 1, 6, 0.5, 3)}</div>`)}
      <div class="grupo"><div id="peso-aviso" aria-live="polite"></div><div id="peso-grafico"></div></div></div>`;

    const pintar = () => {
      const m = Number($('#margen').value) / 100, pesos = LOTES_PESO[lote][1], objetivo = 115, g = objetivo * m;
      $('#margen-valor').textContent = `±${num(m * 100, 1)} % (${num(g, 1)} g)`;
      const media = pesos.reduce((s, p) => s + p, 0) / pesos.length;
      const malas = pesos.filter((p) => Math.abs(p - objetivo) > g).length;
      const mal = malas > 0 || Math.abs(media - objetivo) > g;
      const cae = (pesos.slice(-5).reduce((s, p) => s + p, 0) - pesos.slice(0, 5).reduce((s, p) => s + p, 0)) / 5 < -1.5;
      $('#peso-aviso').innerHTML = `<div class="aviso ${mal ? 'mal' : cae ? '' : 'bien'}"><strong>${mal ? `Lote retenido: ${malas} ${malas === 1 ? 'lata fuera' : 'latas fuera'} de margen` : cae ? 'Ojo: el peso va bajando' : 'Lote correcto'}</strong>La media es ${num(media, 1)} g${mal && Math.abs(media - objetivo) <= g ? ', dentro del margen. Mirando solo la media no se habría visto.' : '.'}${cae ? ' Conviene revisar la llenadora.' : ''}</div>`;

      const w = Math.max(320, $('#peso-grafico').clientWidth), h = 380, izq = 46, der = 14, y = (p) => 14 + ((123 - p) / 16) * (h - 50);
      const x = (i) => izq + 18 + (i * (w - izq - der - 36)) / (pesos.length - 1);
      const lineas = [108, 111, 114, 117, 120, 123].map((p) => `<path d="M${izq} ${y(p)}H${w - der}" stroke="#e1e8ed"/><text x="${izq - 8}" y="${y(p) + 5}" text-anchor="end" font-size="14" fill="#51667a">${p} g</text>`).join('');
      $('#peso-grafico').innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Peso de 20 latas frente al margen permitido">${lineas}
        <rect x="${izq}" y="${y(objetivo + g)}" width="${w - izq - der}" height="${y(objetivo - g) - y(objetivo + g)}" fill="${K.verde}" opacity=".13"/>
        <path d="M${izq} ${y(objetivo)}H${w - der}" stroke="${K.verde}" stroke-width="2.500"/>
        <path d="M${izq} ${y(media)}H${w - der}" stroke="${K.navy}" stroke-width="2.500" stroke-dasharray="7 6"/>
        ${pesos.map((p, i) => { const f = Math.abs(p - objetivo) > g; return `<circle cx="${x(i)}" cy="${y(p)}" r="${f ? 9 : 6.5}" fill="${f ? K.rojo : K.mar}" stroke="#fff" stroke-width="2" data-globo="Lata ${i + 1}: ${num(p, 1)} g"/>${f && (malas < 5) ? `<text x="${x(i)}" y="${y(p) + (p > objetivo ? -15 : 27)}" text-anchor="middle" font-size="15" font-weight="700" fill="${K.rojo}">${num(p, 1)}</text>` : ''}`; }).join('')}
        <text x="${(izq + w) / 2}" y="${h - 8}" text-anchor="middle" font-size="14" fill="#51667a">Latas pesadas, en orden. Verde: margen. Línea discontinua: media.</text></svg>`;
    };
    $('.chips', raiz).addEventListener('click', (ev) => {
      const b = ev.target.closest('button');
      if (!b) return;
      lote = b.dataset.opcion;
      $$('.chips button', raiz).forEach((x) => x.setAttribute('aria-pressed', x === b));
      pintar();
    });
    $('#margen').addEventListener('input', pintar);
    return pintar;
  }

  const ZONAS = [['Cámara 1', 3], ['Cámara 2', 6], ['Muelle', 1], ['Estantería A', 23], ['Estantería B', 9], ['Estantería C', 14], ['Terminado 1', 2], ['Terminado 2', 5], ['Terminado 3', 11], ['Envases', 17], ['Aceites', 8], ['Etiquetas', 12]];

  function recuento() {
    raiz.innerHTML = `<div class="caso">${texto('Contar sin parar la planta', 'Mueve los números hasta que se parezcan a los de verdad.',
      'Toda la plantilla cuenta a la vez, un día entero.', 'Una persona cuenta una zona al día. Se mantiene un recuento general al año.',
      '<p class="supuesto">Los valores de partida son un supuesto nuestro, no datos de la empresa.</p>')}
      <div class="grupo"><div class="recuento-rejilla">
        <div class="grupo">${deslizador('personas', 'Personas que cuentan', 5, 40, 1, 15)}${deslizador('horas', 'Horas por recuento', 2, 10, 1, 8)}</div>
        <div class="grupo">${deslizador('veces', 'Recuentos al año', 1, 24, 1, 12)}${deslizador('minutos', 'Minutos al día con la app', 10, 90, 5, 30)}</div></div>
        <div id="recuento-barras"></div><div id="recuento-plano"></div></div></div>`;

    const pintar = () => {
      const v = Object.fromEntries(['personas', 'horas', 'veces', 'minutos'].map((id) => [id, Number($(`#${id}`).value)]));
      $('#personas-valor').textContent = v.personas;
      $('#horas-valor').textContent = `${v.horas} h`;
      $('#veces-valor').textContent = v.veces;
      $('#minutos-valor').textContent = `${v.minutos} min`;
      const hoy = v.personas * v.horas * v.veces, conApp = (v.minutos / 60) * 220 + v.personas * v.horas;
      const tope = Math.max(hoy, conApp), ahorro = hoy - conApp;
      const barra = (t, n, color) => `<div class="barra-stock"><div><strong>${t}</strong><strong>${num(n)} h al año</strong></div><div class="carril" style="height:26px"><i style="width:${(n / tope) * 100}%;background:${color}"></i></div></div>`;
      $('#recuento-barras').innerHTML = `${barra('Hoy', hoy, K.rojo)}${barra('Con la app (220 días + 1 recuento general)', conApp, K.verde)}
        <div class="cifras"><div><b>${ahorro > 0 ? num(ahorro) : 0} h</b>${ahorro > 0 ? 'al año que se dedican a otra cosa' : 'de ahorro: con estos números no compensa'}</div><div><b>${v.veces} → 1</b>días al año con todos contando</div></div>`;
    };
    const w = innerWidth < 860 ? 3 : 6, ancho = 760, cw = ancho / w, ch = innerWidth < 860 ? 110 : 82;
    $('#recuento-plano').innerHTML = `<p class="supuesto" style="margin-bottom:8px">Días desde el último recuento de cada zona. La más atrasada es la que toca hoy.</p><svg viewBox="0 0 ${ancho} ${(ch * 12) / w}" role="img" aria-label="Plano del almacén con los días desde el último recuento">
      ${ZONAS.map(([n, d], i) => {
        const x = (i % w) * cw + 4, y = Math.floor(i / w) * ch + 4, toca = d === 23, letra = w === 3 ? 27 : 15;
        return `<g><rect x="${x}" y="${y}" width="${cw - 8}" height="${ch - 8}" rx="9" fill="${toca ? K.rojo : d > 10 ? '#fbe3ad' : '#d5ecdf'}"/>
          <text x="${x + 12}" y="${y + letra + 11}" font-size="${letra}" font-weight="700" fill="${toca ? '#fff' : K.navy}">${n}</text><text x="${x + 12}" y="${y + letra * 2 + 18}" font-size="${letra}" fill="${toca ? '#fff' : '#3b5064'}">${toca ? `${d} días: hoy` : d === 1 ? '1 día' : `${d} días`}</text></g>`;
      }).join('')}</svg>`;
    raiz.querySelectorAll('input').forEach((i) => i.addEventListener('input', pintar));
    return pintar;
  }

  const MATERIALES = [['Aceite de oliva', 'l', 1850, 62, 900], ['Cajas de cartón', 'ud', 4200, 120, 1500], ['Vinagre', 'l', 900, 18, 300], ['Latas vacías RR-125', 'ud', 96000, 1600, 30000]];
  const CADUCAN = [['Pimentón', 'PI-2501', 19, 340], ['Sardina congelada', 'S-2606-04', 35, 1050], ['Mejillón cocido', 'ME-2608-02', 58, 3100], ['Pulpo congelado', 'P-2609-01', 96, 4200]];

  function caducidad() {
    raiz.innerHTML = `<div class="caso">${texto('Que nada caduque ni falte', 'Mueve los días y mira qué pasaría si nadie hiciera nada.',
      'Se descubre cuando ya ha caducado, o cuando falta en plena producción.', 'Avisa con tiempo de qué usar primero y qué pedir.', `${deslizador('dias', 'Pasan los días', 0, 60, 1, 24)}<div class="cifras" id="cad-cifras"></div>`)}
      <div class="vigilar"><div><h4>Lo que se acaba</h4><div id="cad-material"></div></div><div><h4>Lo que caduca</h4><div id="cad-lotes"></div></div></div></div>`;

    const pintar = () => {
      const d = Number($('#dias').value), dia = (n) => fechaCorta(fecha(n, '2026-12-24'));
      $('#dias-valor').textContent = d ? `+${d} (${dia(d)})` : 'hoy, 24 dic';
      let bajos = 0, perdido = 0;
      $('#cad-material').innerHTML = MATERIALES.map(([n, u, hay, uso, min]) => {
        const queda = Math.max(0, hay - uso * d), limite = Math.floor((hay - min) / uso), bajo = queda < min;
        if (bajo) bajos++;
        const color = bajo ? K.rojo : limite - d <= 10 ? K.amarillo : K.verde;
        return `<div class="barra-stock"><div><strong>${n}</strong><span>${num(queda)} ${u}</span></div><div class="carril"><i style="width:${(queda / hay) * 100}%;background:${color}"></i><u style="left:${(min / hay) * 100}%"></u></div><small>${bajo ? 'Por debajo del mínimo: hay que pedir' : `Llega al mínimo el ${dia(limite)}`}</small></div>`;
      }).join('');
      $('#cad-lotes').innerHTML = CADUCAN.map(([n, l, dias, valor]) => {
        const quedan = dias - d;
        if (quedan < 0) perdido += valor;
        const color = quedan < 0 ? K.rojo : quedan <= 15 ? K.amarillo : K.verde;
        return `<div class="barra-stock"><div><strong>${n}</strong><span>${eur(valor)}</span></div><div class="carril"><i style="width:${Math.max(0, Math.min(100, quedan))}%;background:${color}"></i></div><small>${quedan < 0 ? `Caducó el ${dia(dias)}: se tira` : quedan <= 15 ? `Úsalo ya: caduca el ${dia(dias)}` : `Caduca el ${dia(dias)}`} (lote ${l})</small></div>`;
      }).join('');
      $('#cad-cifras').innerHTML = `<div><b>${bajos}</b>${bajos === 1 ? 'material' : 'materiales'} bajo mínimo</div><div><b>${eur(perdido)}</b>caducado</div>`;
    };
    $('#dias').addEventListener('input', pintar);
    return pintar;
  }

  let repintar;
  const elegir = pestanas($('#lista-casos'), (v) => {
    repintar = { retirada, llenado, recuento, caducidad }[v]();
    repintar();
  });
  elegir('retirada');
  alRedimensionar.push(() => repintar());
  return { elegir };
})();
