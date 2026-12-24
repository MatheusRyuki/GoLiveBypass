// Discord de mentira. Na raiz é o iniciador: abre o cliente comum e sai, como nos relatos.
// Numa pasta de versão, abre uma janela com o nome da pasta e fica aberto.
using System; using System.Diagnostics; using System.IO; using System.Linq; using System.Windows.Forms;
static class DiscordFalso {
  [STAThread] static void Main() {
    string pasta = Path.GetDirectoryName(Application.ExecutablePath);
    string comum = Directory.GetDirectories(pasta, "app-*").FirstOrDefault();
    if (comum != null) {
      Process.Start(new ProcessStartInfo(Path.Combine(comum, "Discord.exe")) { UseShellExecute = false });
      return;
    }
    Application.Run(new Form { Text = "janela " + Path.GetFileName(pasta), Width = 320, Height = 120 });
  }
}
