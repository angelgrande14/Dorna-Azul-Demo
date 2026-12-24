using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("Demo Dorna Azul")]
[assembly: AssemblyDescription("Abre la demo de la app de almacén")]
[assembly: AssemblyVersion("1.0.0.0")]

static class Lanzador
{
    const string ClaveEdge = @"HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe";

    [STAThread]
    static void Main()
    {
        try
        {
            string carpeta = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "DornaAzulDemo");
            Directory.CreateDirectory(carpeta);
            string pagina = Path.Combine(carpeta, "demo_conservera.html");
            using (Stream origen = Assembly.GetExecutingAssembly().GetManifestResourceStream("demo"))
            using (FileStream destino = File.Create(pagina))
                origen.CopyTo(destino);

            string edge = Registry.GetValue(ClaveEdge, "", null) as string;
            if (edge != null && File.Exists(edge))
                Process.Start(edge, "--app=" + new Uri(pagina).AbsoluteUri);
            else
                Process.Start(pagina);
        }
        catch (Exception error)
        {
            MessageBox.Show("No se ha podido abrir la demo.\n\n" + error.Message, "Dorna Azul", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }
}
