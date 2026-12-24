// powershell.exe de mentira: a varredura do app (-EncodedCommand) não responde no prazo, como nas
// máquinas dos relatos. Todo o resto vai para o PowerShell de verdade.
using System; using System.Diagnostics; using System.Threading;
static class PowerShellLento {
  static int Main(string[] args) {
    if (Array.IndexOf(args, "-EncodedCommand") >= 0) { Thread.Sleep(60000); return 1; }
    string linha = Environment.CommandLine;
    int fim = linha.StartsWith("\"") ? linha.IndexOf('"', 1) + 1 : linha.IndexOf(' ');
    string resto = fim > 0 && fim < linha.Length ? linha.Substring(fim) : "";
    string real = Environment.GetFolderPath(Environment.SpecialFolder.System) + @"\WindowsPowerShell\v1.0\powershell.exe";
    using (var p = Process.Start(new ProcessStartInfo(real, resto) { UseShellExecute = false })) { p.WaitForExit(); return p.ExitCode; }
  }
}
