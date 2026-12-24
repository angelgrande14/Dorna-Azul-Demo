"""Compila demo_conservera.exe, que lleva la web dentro. Hay que repetirlo cada vez que cambie la web."""
import os
import subprocess
from pathlib import Path

AQUI = Path(__file__).parent
WEB = AQUI.parent / "demo_conservera.html"
SALIDA = AQUI.parent / "demo_conservera.exe"
CSC = Path(os.environ["WINDIR"]) / "Microsoft.NET" / "Framework64" / "v4.0.30319" / "csc.exe"


def main():
    subprocess.run([str(CSC), "/nologo", "/target:winexe", "/optimize+", "/codepage:65001", f"/out:{SALIDA}",
                    "/reference:System.Windows.Forms.dll", f"/resource:{WEB},demo", str(AQUI / "lanzador.cs")], check=True)
    print(f"{SALIDA.name}: {SALIDA.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
