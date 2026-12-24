"""Genera datos.json: ventas inventadas de dos años y contornos del mapa."""
import json
import math
import random
from datetime import date, timedelta
from pathlib import Path

AQUI = Path(__file__).parent
INICIO = date(2024, 12, 1)
CORTE = date(2025, 12, 1)
FIN = date(2026, 11, 30)
LATAS_POR_CAJA = 50

PRODUCTOS = [
    dict(nombre="Mejillones en escabeche", corto="Mejillón", precio=2.10, coste=[1.30, 1.34], temporada="verano", dia=1),
    dict(nombre="Sardinillas en aceite de oliva", corto="Sardinilla", precio=1.80, coste=[1.21, 1.14], temporada="verano", dia=1),
    dict(nombre="Atún claro en aceite de oliva", corto="Atún claro", precio=1.45, coste=[1.24, 1.19], temporada="plana", dia=0),
    dict(nombre="Bonito del norte en aceite de oliva", corto="Bonito", precio=3.20, coste=[2.24, 2.27], temporada="plana", dia=0),
    dict(nombre="Berberechos al natural", corto="Berberecho", precio=6.90, coste=[4.40, 4.55], temporada="navidad", dia=3),
    dict(nombre="Navajas al natural", corto="Navaja", precio=5.90, coste=[4.25, 4.42], temporada="navidad", dia=3),
    dict(nombre="Pulpo en aceite de oliva", corto="Pulpo", precio=4.80, coste=[3.42, 3.86], temporada="navidad", dia=2),
    dict(nombre="Chipirones en su tinta", corto="Chipirón", precio=2.30, coste=[1.70, 1.73], temporada="plana", dia=2),
]

# iso, id en el mapa, nombre, factor de precio, lat, lon, gustos en el orden de PRODUCTOS
PAISES = [
    ("ES", "724", "España", 1.00, 40.4, -3.7, [8, 6, 13, 5, 2.4, 1.0, 1.6, 3]),
    ("PT", "620", "Portugal", 0.97, 38.7, -9.1, [3, 2, 7, 1, 0.6, 0.5, 4, 3]),
    ("FR", "250", "Francia", 1.04, 48.9, 2.4, [6, 11, 2, 2, 0.6, 0.5, 0.8, 1]),
    ("IT", "380", "Italia", 1.02, 45.5, 9.2, [3, 2, 9, 1, 0.5, 0.5, 4, 3]),
    ("DE", "276", "Alemania", 1.05, 52.5, 13.4, [7, 4, 6, 1, 0.2, 0.2, 0.7, 1]),
    ("GB", "826", "Reino Unido", 1.07, 51.5, -0.1, [4, 9, 3, 2, 0.5, 0.4, 1.5, 1]),
    ("BE", "056", "Bélgica", 1.04, 50.8, 4.4, [9, 4, 2, 1, 0.3, 0.3, 0.7, 1]),
    ("NL", "528", "Países Bajos", 1.05, 52.4, 4.9, [5, 7, 3, 1, 0.2, 0.2, 0.7, 1]),
    ("CH", "756", "Suiza", 1.18, 47.4, 8.5, [2, 4, 2, 6, 0.6, 0.6, 1.5, 1]),
    ("US", "840", "Estados Unidos", 1.15, 40.7, -74.0, [4, 8, 2, 5, 1.2, 1.0, 5, 3]),
    ("CA", "124", "Canadá", 1.12, 45.5, -73.6, [4, 7, 2, 3, 0.6, 0.5, 2, 1]),
    ("MX", "484", "México", 1.03, 19.4, -99.1, [4, 3, 6, 1, 0.5, 0.5, 7, 4]),
    ("JP", "392", "Japón", 1.16, 35.7, 139.7, [1, 3, 1, 3, 2.5, 2.0, 6, 2]),
    ("AE", "784", "Emiratos Árabes", 1.14, 25.2, 55.3, [2, 4, 8, 2, 0.2, 0.2, 0.7, 1]),
]

# nombre, iso, días entre pedidos, cajas por pedido, crecimiento anual, último pedido posible
CLIENTES = [
    ("Supermercados Galicia", "ES", 6, 46, 1.04, None),
    ("Distribuidor Madrid", "ES", 8, 44, 1.06, None),
    ("Distribuidor Barcelona", "ES", 9, 38, 1.05, None),
    ("Cadena Valencia", "ES", 10, 34, 0.98, None),
    ("Mayorista Sevilla", "ES", 12, 30, 1.00, date(2026, 9, 18)),
    ("Distribuidor Zaragoza", "ES", 14, 24, 1.03, None),
    ("Mayorista Málaga", "ES", 13, 26, 1.08, None),
    ("Distribuidor Asturias", "ES", 12, 22, 1.02, None),
    ("Distribuidor Canarias", "ES", 21, 40, 1.05, None),
    ("Hostelería Santiago", "ES", 8, 9, 1.02, None),
    ("Hostelería Donostia", "ES", 11, 11, 1.10, None),
    ("Tienda gourmet Bilbao", "ES", 13, 8, 1.07, None),
    ("Tienda gourmet Madrid", "ES", 11, 10, 1.12, None),
    ("Tienda online propia", "ES", 5, 6, 1.35, None),
    ("Distribuidor Oporto", "PT", 14, 34, 1.08, None),
    ("Tienda gourmet Lisboa", "PT", 21, 12, 1.10, None),
    ("Distribuidor París", "FR", 11, 44, 1.10, None),
    ("Mayorista Lyon", "FR", 16, 32, 1.05, None),
    ("Cadena Nantes", "FR", 18, 34, 1.12, None),
    ("Tienda gourmet Burdeos", "FR", 20, 11, 1.06, None),
    ("Importador Milán", "IT", 16, 38, 1.07, None),
    ("Tienda gourmet Roma", "IT", 24, 12, 1.04, None),
    ("Distribuidor Hamburgo", "DE", 17, 36, 1.04, None),
    ("Cadena Berlín", "DE", 18, 30, 1.00, date(2026, 9, 3)),
    ("Importador Londres", "GB", 16, 36, 1.09, None),
    ("Tienda gourmet Edimburgo", "GB", 28, 10, 1.05, None),
    ("Distribuidor Bruselas", "BE", 20, 26, 1.03, None),
    ("Importador Róterdam", "NL", 22, 26, 1.06, None),
    ("Tienda gourmet Zúrich", "CH", 24, 16, 1.08, None),
    ("Importador Nueva York", "US", 19, 48, 1.28, None),
    ("Tienda online California", "US", 24, 22, 1.40, None),
    ("Distribuidor Miami", "US", 30, 30, 1.15, None),
    ("Importador Montreal", "CA", 30, 22, 1.05, date(2026, 8, 12)),
    ("Importador Ciudad de México", "MX", 27, 38, 1.12, None),
    ("Importador Tokio", "JP", 32, 28, 1.18, None),
    ("Distribuidor Dubái", "AE", 34, 26, 1.10, None),
]

TEMPORADA = {
    "plana": [1, 1, 1, 1, 1, 1.05, 1.05, 0.85, 1, 1, 1.05, 1.05],
    "verano": [0.7, 0.75, 0.9, 1.1, 1.4, 1.65, 1.5, 1.05, 0.85, 0.8, 0.9, 1.0],
    "navidad": [0.5, 0.6, 0.75, 0.85, 0.85, 0.85, 0.9, 0.75, 0.95, 1.4, 2.2, 2.3],
}
VOLUMEN_MES = [0.72, 0.8, 0.92, 0.98, 1.1, 1.18, 1.12, 0.72, 0.95, 1.08, 1.3, 1.32]
FESTIVOS = {(1, 1), (1, 6), (5, 1), (7, 25), (8, 15), (10, 12), (11, 1), (12, 6), (12, 8), (12, 25)}
DIAS_NACIONAL = [1.25, 1.05, 0.85, 1.2, 0.6]
DIAS_EXPORTACION = [0.3, 1.7, 0.6, 1.5, 0.25]


def elegir_dia(rng, objetivo, pesos):
    lunes = objetivo - timedelta(days=objetivo.weekday())
    opciones = [lunes + timedelta(days=i) for i in range(5)]
    validas = [(d, pesos[i]) for i, d in enumerate(opciones)
               if (d.month, d.day) not in FESTIVOS and INICIO <= d <= FIN]
    if not validas:
        return None
    return rng.choices([d for d, _ in validas], [p for _, p in validas])[0]


def elegir_productos(rng, gustos, dia, cuantos):
    pesos = [gustos[i] * TEMPORADA[p["temporada"]][dia.month - 1] * (2.0 if p["dia"] == dia.weekday() else 1)
             for i, p in enumerate(PRODUCTOS)]
    elegidos = []
    for _ in range(cuantos):
        i = rng.choices(range(len(pesos)), pesos)[0]
        elegidos.append(i)
        pesos[i] = 0
    return elegidos


def generar_ventas():
    rng = random.Random(1912)
    paises = {p[0]: p for p in PAISES}
    lineas = []
    for c, (_, iso, cada, cajas, crece, fin) in enumerate(CLIENTES):
        _, _, _, factor, _, _, gustos = paises[iso]
        pesos_dia = DIAS_NACIONAL if iso == "ES" else DIAS_EXPORTACION
        cursor = INICIO + timedelta(days=rng.uniform(0, cada))
        while cursor <= FIN:
            dia = elegir_dia(rng, cursor, pesos_dia)
            if dia and (fin is None or dia <= fin):
                volumen = VOLUMEN_MES[dia.month - 1] * (crece if dia >= CORTE else 1)
                total = cajas * volumen * rng.lognormvariate(0, 0.28)
                productos = elegir_productos(rng, gustos, dia, rng.choices([1, 2, 3, 4], [2, 4, 4, 2])[0])
                reparto = [rng.uniform(0.6, 1.4) for _ in productos]
                for p, r in zip(productos, reparto):
                    # las conservas caras se piden en menos cantidad
                    caro = (2.2 / PRODUCTOS[p]["precio"]) ** 0.55
                    n = max(1, round(total * r / sum(reparto) * caro))
                    precio = round(PRODUCTOS[p]["precio"] * factor * rng.uniform(0.98, 1.02) * 100)
                    lineas.append([(dia - INICIO).days, c, p, n, precio])
            cursor += timedelta(days=cada * rng.uniform(0.75, 1.25))
    lineas.sort()
    return lineas


def caso_retirada(lineas):
    """Reparte los envíos de mejillón de noviembre entre dos lotes fabricados con la misma materia prima."""
    desde = (date(2026, 11, 9) - INICIO).days
    pendientes = [[d, c, n * LATAS_POR_CAJA] for d, c, p, n, _ in lineas if p == 0 and d >= desde]
    lotes = [dict(codigo="F-261104", fecha="2026-11-04", latas=4200, envios=[]),
             dict(codigo="F-261105", fecha="2026-11-05", latas=4600, envios=[])]
    for lote in lotes:
        queda = lote["latas"]
        while pendientes and queda > 0:
            d, c, latas = pendientes[0]
            sale = min(queda, latas)
            lote["envios"].append(dict(cliente=c, fecha=(INICIO + timedelta(days=d)).isoformat(), latas=sale))
            queda -= sale
            pendientes[0][2] -= sale
            if pendientes[0][2] == 0:
                pendientes.pop(0)
            if lote is lotes[1] and queda <= 1500:
                break
        lote["almacen"] = queda
    return dict(entrada=dict(codigo="ME-2611-03", producto="Mejillón cocido", kg=640,
                             proveedor="Bateas do Sur", fecha="2026-11-03"), fabricados=lotes)


def proyectar(lon, lat):
    """Proyección Natural Earth."""
    l, p = math.radians(lon), math.radians(lat)
    p2, p4 = p * p, p ** 4
    x = l * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4)))
    y = p * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)))
    escala = 1000 / (2 * math.pi * 0.8707)
    return 500 + x * escala, 262 - y * escala


def simplificar(geo, tolerancia):
    """Douglas-Peucker sin recursión, midiendo sobre el mapa ya proyectado."""
    if len(geo) < 3:
        return geo
    puntos = [proyectar(*p) for p in geo]
    conservar = {0, len(puntos) - 1}
    pila = [(0, len(puntos) - 1)]
    while pila:
        a, b = pila.pop()
        (x1, y1), (x2, y2) = puntos[a], puntos[b]
        largo = math.hypot(x2 - x1, y2 - y1)
        peor, indice = 0, None
        for i in range(a + 1, b):
            x, y = puntos[i]
            if largo:
                dist = abs((y2 - y1) * x - (x2 - x1) * y + x2 * y1 - y2 * x1) / largo
            else:
                dist = math.hypot(x - x1, y - y1)
            if dist > peor:
                peor, indice = dist, i
        if indice is not None and peor > tolerancia:
            conservar.add(indice)
            pila += [(a, indice), (indice, b)]
    return [geo[i] for i in sorted(conservar)]


def generar_mapa():
    topo = json.loads((AQUI / "countries-50m.json").read_text(encoding="utf8"))
    (kx, ky), (tx, ty) = topo["transform"]["scale"], topo["transform"]["translate"]
    arcos, en_europa = [], []
    for arco in topo["arcs"]:
        x = y = 0
        geo = []
        for dx, dy in arco:
            x, y = x + dx, y + dy
            lon = x * kx + tx
            # los contornos cruzan el meridiano 180: se deja que la longitud siga de largo
            lon += 360 * round((geo[-1][0] - lon) / 360) if geo else 0
            geo.append((lon, y * ky + ty))
        europa = any(-26 < lon < 46 and 32 < lat < 72 for lon, lat in geo)
        arcos.append(simplificar(geo, 0.05 if europa else 0.3))
        en_europa.append(europa)

    def anillo(indices):
        geo = []
        for i in indices:
            tramo = arcos[i] if i >= 0 else arcos[~i][::-1]
            giro = 360 * round((geo[-1][0] - tramo[0][0]) / 360) if geo else 0
            geo += [(lon + giro, lat) for lon, lat in (tramo[1:] if geo else tramo)]
        giro = -360 * round(sum(lon for lon, _ in geo) / len(geo) / 360)
        europa = any(en_europa[i if i >= 0 else ~i] for i in indices)
        puntos = [tuple(round(v, 2 if europa else 1) for v in proyectar(lon + giro, lat)) for lon, lat in geo]
        area = abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(puntos, puntos[1:]))) / 2
        return puntos if area > (0.05 if europa else 0.8) else None

    paises = []
    sur_de_francia = proyectar(0, 40)[1]
    for geo in topo["objects"]["countries"]["geometries"]:
        if geo["properties"]["name"] == "Antarctica" or geo["type"] not in ("Polygon", "MultiPolygon"):
            continue
        poligonos = [geo["arcs"]] if geo["type"] == "Polygon" else geo["arcs"]
        trazo = ultramar = ""
        for poligono in poligonos:
            for indices in poligono:
                puntos = anillo(indices)
                if not puntos:
                    continue
                d = "M" + "L".join(f"{x:g} {y:g}" for x, y in puntos[:-1]) + "Z"
                if geo.get("id") == "250" and puntos[0][1] > sur_de_francia:
                    ultramar += d
                else:
                    trazo += d
        paises += [[codigo, d] for codigo, d in ((geo.get("id", ""), trazo), ("", ultramar)) if d]

    x0, y0 = proyectar(-19.5, 59)
    x1, y1 = proyectar(26, 35.5)
    return dict(paises=paises, mundo=[70, 10, 860, 450],
                europa=[round(x0, 1), round(y0, 1), round(x1 - x0, 1), round(y1 - y0, 1)],
                origen=[round(v, 2) for v in proyectar(-8.8, 42.5)])


def main():
    lineas = generar_ventas()
    datos = dict(
        inicio=INICIO.isoformat(), corte=(CORTE - INICIO).days, fin=(FIN - INICIO).days,
        latasPorCaja=LATAS_POR_CAJA,
        productos=[{k: p[k] for k in ("nombre", "corto", "coste")} for p in PRODUCTOS],
        paises=[dict(iso=p[0], id=p[1], nombre=p[2], xy=[round(v, 2) for v in proyectar(p[5], p[4])]) for p in PAISES],
        clientes=[[c[0], [p[0] for p in PAISES].index(c[1])] for c in CLIENTES],
        lineas=[v for linea in lineas for v in linea],
        retirada=caso_retirada(lineas),
        mapa=generar_mapa(),
    )
    salida = AQUI / "datos.json"
    salida.write_text(json.dumps(datos, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
    resumen(datos, lineas)
    print(f"{salida.name}: {salida.stat().st_size / 1024:.0f} KB, {len(lineas)} líneas de venta")


def resumen(datos, lineas):
    for nombre, desde, hasta, periodo in (("Año anterior", 0, datos["corte"], 0), ("Últimos 12 meses", datos["corte"], 9999, 1)):
        sel = [l for l in lineas if desde <= l[0] < hasta]
        venta = sum(l[3] * LATAS_POR_CAJA * l[4] / 100 for l in sel)
        latas = sum(l[3] * LATAS_POR_CAJA for l in sel)
        coste = sum(l[3] * LATAS_POR_CAJA * PRODUCTOS[l[2]]["coste"][periodo] for l in sel)
        fuera = sum(l[3] * LATAS_POR_CAJA * l[4] / 100 for l in sel if datos["clientes"][l[1]][1] != 0)
        print(f"{nombre}: {venta:,.0f} EUR, {latas:,} latas, margen {1 - coste / venta:.1%}, exporta {fuera / venta:.1%}")
        for titulo, clave, nombres in (
            ("País", lambda l: datos["clientes"][l[1]][1], [p["nombre"] for p in datos["paises"]]),
            ("Producto", lambda l: l[2], [p["corto"] for p in datos["productos"]]),
            ("Día", lambda l: (INICIO + timedelta(days=l[0])).weekday(), ["L", "M", "X", "J", "V"]),
        ):
            suma = {}
            for l in sel:
                k = clave(l)
                v, u = suma.get(k, (0, 0))
                suma[k] = (v + l[3] * LATAS_POR_CAJA * l[4] / 100, u + l[3] * LATAS_POR_CAJA)
            orden = sorted(suma.items(), key=lambda kv: -kv[1][0])
            print(f"  {titulo}: " + ", ".join(f"{nombres[k]} {v / 1000:.0f}k/{u / 1000:.0f}k" for k, (v, u) in orden))
    for lote in datos["retirada"]["fabricados"]:
        print(lote["codigo"], [(CLIENTES[e["cliente"]][0], e["fecha"], e["latas"]) for e in lote["envios"]], "almacén", lote["almacen"])


if __name__ == "__main__":
    main()
