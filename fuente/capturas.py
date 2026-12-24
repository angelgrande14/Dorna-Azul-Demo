"""Saca imágenes de partes de la web con Edge, para el PowerPoint y para revisar el resultado."""
import json
import os
import subprocess
import tempfile
from pathlib import Path

from PIL import Image

AQUI = Path(__file__).parent
WEB = AQUI.parent / "demo_conservera.html"
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
TEMPORAL = Path(tempfile.gettempdir()) / "demo_conservera_capturas"


def ejecutar_edge(html, *opciones):
    TEMPORAL.mkdir(exist_ok=True)
    pagina = TEMPORAL / "pagina.html"
    pagina.write_text(html, encoding="utf8")
    orden = [EDGE, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
             f"--user-data-dir={TEMPORAL / 'perfil'}", "--virtual-time-budget=4000", *opciones, pagina.as_uri()]
    return subprocess.run(orden, capture_output=True, timeout=120).stdout.decode("utf8", "replace")


def capturar(destino, selector=None, ancho=1400, alto=900, preparar="", escala=2, fondo="transparent", estilo=""):
    """Captura solo el elemento indicado (o la página entera) a un tamaño fijo."""
    aislar = "" if selector is None else f"""
      const el = document.querySelector({json.dumps(selector)});
      document.body.replaceChildren(el);
      document.body.style.background = {json.dumps(fondo)};
      document.documentElement.style.background = {json.dumps(fondo)};
      el.style.cssText += ';width:{ancho}px;margin:0;' + {json.dumps(estilo)};"""
    html = WEB.read_text(encoding="utf8").replace("</body>", f"<script>(() => {{{preparar}\n{aislar}}})()</script></body>")
    destino = Path(destino)
    # ventana ancha para que salga siempre la versión de ordenador; Edge le resta la barra a la altura y se recorta
    ejecutar_edge(html, f"--force-device-scale-factor={escala}", f"--window-size={max(ancho, 1400)},{alto + 200}",
                  "--default-background-color=00000000", f"--screenshot={destino}")
    with Image.open(destino) as imagen:
        recorte = imagen.crop((0, 0, round(ancho * escala), round(alto * escala)))
    recorte.save(destino, optimize=True)
    return destino


if __name__ == "__main__":
    salida = Path(os.environ.get("REVISION", TEMPORAL / "revision"))
    salida.mkdir(parents=True, exist_ok=True)
    capturar(salida / "mapa_hoy.png", "#mapa-hoy", 1600, 800, escala=1)
    capturar(salida / "mapa_app.png", "#mapa-app", 1600, 800, escala=1)
    print(salida)
