// Sunbird de mentira: demora como se baixasse uma atualização, abre o Phoenix com a DLL dele e sai.
using System; using System.Diagnostics; using System.IO; using System.Threading; using System.Windows.Forms;
static class SunbirdFalso {
  [STAThread] static void Main() {
    try {
      string pasta = Path.GetDirectoryName(Application.ExecutablePath);
      Thread.Sleep(int.Parse(File.ReadAllText(Path.Combine(pasta, "demora.txt"))));
      string phoenix = Path.Combine(Path.GetDirectoryName(pasta), "DiscordPhoenix", "app", "Discord.exe");
      Environment.SetEnvironmentVariable("TESTE_DLL", Path.Combine(pasta, "phoenix.dll"));
      Process p = Process.Start(new ProcessStartInfo(phoenix) { UseShellExecute = false });
      File.AppendAllText(@"C:\teste\sunbird.txt", DateTime.Now.ToString("HH:mm:ss") + " abriu " + p.Id + "\r\n");
    } catch (Exception e) { File.AppendAllText(@"C:\teste\sunbird.txt", e + "\r\n"); }
  }
}
