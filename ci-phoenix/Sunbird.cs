// Sunbird de mentira: demora como se baixasse uma atualização, abre o Phoenix com a DLL dele e sai.
using System; using System.Diagnostics; using System.IO; using System.Threading; using System.Windows.Forms;
static class SunbirdFalso {
  [STAThread] static void Main() {
    string pasta = Path.GetDirectoryName(Application.ExecutablePath);
    Thread.Sleep(int.Parse(File.ReadAllText(Path.Combine(pasta, "demora.txt"))));
    string phoenix = Path.Combine(Path.GetDirectoryName(pasta), "DiscordPhoenix", "app", "Discord.exe");
    var inicio = new ProcessStartInfo(phoenix) { UseShellExecute = false };
    inicio.EnvironmentVariables["TESTE_DLL"] = Path.Combine(pasta, "phoenix.dll");
    Process.Start(inicio);
  }
}
