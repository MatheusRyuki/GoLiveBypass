import { promises as fs } from "fs";
import path from "path";

// O Phoenix oficial usa o mesmo nome do Discord comum (Discord.exe). So a pasta separa os dois:
// Discord\phoenix-<versao>\ ou, quando instalado em pasta propria, DiscordPhoenix\app\ (#513).
export function isPhoenixExecutable(exePath: string): boolean {
  return /\\(?:phoenix-\d[^\\]*|DiscordPhoenix\\app)\\[^\\]+\.exe$/i.test(exePath);
}

// O Windows nega abrir para escrita o exe de um processo vivo, e o Node devolve EBUSY. Nada e gravado.
async function isRunning(exePath: string): Promise<boolean> {
  try {
    await (await fs.open(exePath, "r+")).close();
    return false;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EBUSY";
  }
}

const realDisk = { listDirectory: (target: string): Promise<string[]> => fs.readdir(target), isRunning };

/**
 * O executavel do Phoenix aberto agora, por cliente (Discord, DiscordPTB, DiscordCanary). O tasklist
 * so da o nome, e a varredura que da o caminho usa o PowerShell, que estoura o prazo em maquina lenta
 * (#530, #537). Com o Discord comum tambem aberto nao devolve nada: ai vale o iniciador, como antes.
 */
export async function findOpenPhoenix(
  localAppData: string | undefined,
  flavours: readonly string[],
  disk: typeof realDisk = realDisk,
): Promise<Map<string, string>> {
  const open = new Map<string, string>();
  if (!localAppData) return open;
  for (const flavour of flavours) {
    const root = path.win32.join(localAppData, flavour);
    const versions = (await disk.listDirectory(root).catch(() => [])).filter((name) => /^(?:app|phoenix)-\d/i.test(name));
    const folders = [...versions.map((name) => path.win32.join(root, name)), path.win32.join(localAppData, "DiscordPhoenix", "app")];
    const running: string[] = [];
    for (const folder of folders) {
      const exePath = path.win32.join(folder, `${flavour}.exe`);
      if (await disk.isRunning(exePath)) running.push(exePath);
    }
    if (running.length > 0 && running.every(isPhoenixExecutable)) open.set(flavour, running[0]);
  }
  return open;
}
