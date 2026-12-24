"""Junta datos, estilos y código en un único demo_conservera.html que funciona sin internet."""
import json
from pathlib import Path

import qrcode

AQUI = Path(__file__).parent
WEB = AQUI / "web"
SALIDA = AQUI.parent / "demo_conservera.html"
MODULOS = ["comun.js", "mapas_proceso.js", "app.js", "casos.js", "panel.js", "modelo.js"]


def matriz_qr(texto):
    qr = qrcode.QRCode(version=1, error_correction=qrcode.constants.ERROR_CORRECT_M, border=0)
    qr.add_data(texto)
    qr.make(fit=False)
    return "".join("1" if celda else "0" for fila in qr.get_matrix() for celda in fila)


def main():
    codigos = {f"DA-{n}": matriz_qr(f"DA-{n}") for n in range(1019, 1081)}
    compactos = {c: f"{int(m, 2):x}" for c, m in codigos.items()}
    partes = {
        "/*{{CSS}}*/": (WEB / "estilos.css").read_text(encoding="utf8"),
        "/*{{DATOS}}*/null": (AQUI / "datos.json").read_text(encoding="utf8"),
        "/*{{QR}}*/null": json.dumps(compactos, separators=(",", ":")),
        "/*{{JS}}*/": "\n".join((WEB / m).read_text(encoding="utf8") for m in MODULOS if (WEB / m).exists()),
    }
    html = (WEB / "index.html").read_text(encoding="utf8")
    for marca, contenido in partes.items():
        if "</script" in contenido or "</style" in contenido:
            raise SystemExit(f"{marca} contiene una etiqueta de cierre")
        html = html.replace(marca, contenido)
    SALIDA.write_text(html, encoding="utf8")
    print(f"{SALIDA.name}: {SALIDA.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
