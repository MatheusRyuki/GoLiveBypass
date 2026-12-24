import type { ScriptResult } from "./linux-helper";

/**
 * Consultas ao tunel no Linux que rodam sozinhas, sem a pessoa pedir. O script le o tunel com
 * `sudo -n`, que nunca abre janela, mas cada recusa vira um erro no journal: com o app aberto eram
 * cerca de 800 por hora (#532). Depois da primeira recusa as consultas seguem sem tentar o sudo,
 * ate uma operacao com senha terminar bem.
 */
export function createLinuxReadAccess(runScript: (args: string[]) => Promise<ScriptResult>) {
  let refused = false;
  let passwordOperations = 0;
  return {
    async read(mode: "--status" | "--probe"): Promise<ScriptResult> {
      const startedAt = passwordOperations;
      const args = [mode, "--json", "--non-interactive"];
      const result = await runScript(refused ? [...args, "--no-sudo"] : args);
      // Uma consulta que comecou antes da senha nao desfaz a autorizacao que veio depois.
      if (startedAt === passwordOperations && result.stdout.includes('"permissionDenied":true')) refused = true;
      return result;
    },
    retryAfterPassword(): void {
      passwordOperations += 1;
      refused = false;
    },
  };
}
