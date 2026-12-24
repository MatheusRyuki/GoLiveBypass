// O que os dois testes usam: abrir programas, ver o que está aberto e rodar o app de verdade.
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PS = path.join(process.env.SystemRoot, 'System32\\WindowsPowerShell\\v1.0\\powershell.exe');
const chavePath = Object.keys(process.env).find((k) => k.toLowerCase() === 'path');
export const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
export const powershell = (cmd) => execFileSync(PS, ['-NoProfile', '-Command', `[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false); ${cmd}; exit 0`], { encoding: 'utf8' });
export const fechar = () => { for (const exe of ['sunbird.exe', 'Discord.exe', 'discord_media.exe', 'Vesktop.exe']) spawnSync('taskkill', ['/F', '/T', '/IM', exe], { stdio: 'ignore' }); };
export const abrir = (exe, args = []) => spawn(exe, args, { detached: true, stdio: 'ignore', cwd: path.dirname(exe) }).unref();

/** O que o Sunbird faz quando se atualiza com o Phoenix aberto: a DLL em uso vira .old e entra uma nova. */
export function trocarDll(pasta) {
  const dll = path.join(pasta, 'phoenix.dll');
  fs.rmSync(`${dll}.old`, { force: true });
  fs.renameSync(dll, `${dll}.old`);
  fs.copyFileSync(`${dll}.old`, dll);
}

/** Uma pasta por programa aberto, se alguma janela dele aparece, e se a DLL do Sunbird está dentro. */
export function abertos() {
  const cmd = "Get-Process Discord,Vesktop -ErrorAction SilentlyContinue | ForEach-Object { $_.Path + '|' + $_.MainWindowHandle + '|' + ($_.Modules.ModuleName -contains 'phoenix.dll') + '|' + $_.MainWindowTitle }";
  const pastas = new Map();
  for (const linha of powershell(cmd).split(/\r?\n/).filter(Boolean)) {
    const [exe, janela, sunbird, titulo] = linha.split('|');
    const pasta = path.win32.basename(path.win32.dirname(exe));
    const visto = pastas.get(pasta) ?? { janela: false, sunbird: false };
    pastas.set(pasta, { janela: visto.janela || (janela !== '0' && (titulo || 'sem título')), sunbird: visto.sunbird || sunbird === 'True' });
  }
  if (pastas.size === 0) return 'nada';
  return [...pastas].map(([pasta, v]) => `${pasta} ${v.janela ? `(com janela: ${v.janela.slice(0, 40)})` : '(SEM janela)'}${v.sunbird ? ' (com o Sunbird)' : ''}`).join(' + ');
}

/** Fecha e reabre pelas funções reais do app, espera ele sair e conta o que ficou aberto em cada momento. */
export async function rodarApp({ versao, nome, gui, env = {}, vezes = 1, espera = 3000, foto = () => {} }) {
  const antes = abertos();
  foto('1-antes');
  const saida = 'C:\\teste\\saida.json';
  fs.mkdirSync('C:\\teste', { recursive: true });
  fs.rmSync(saida, { force: true });
  const ambiente = { ...process.env, TESTE_SAIDA: saida, TESTE_FECHAR: String(vezes), TESTE_FICAR: String(espera + 10_000), ...env };
  if (env.PASTA_NA_FRENTE) ambiente[chavePath] = `${env.PASTA_NA_FRENTE};${ambiente[chavePath]}`;
  const app = spawn(path.join(gui, 'node_modules\\electron\\dist\\electron.exe'), [gui], { env: ambiente, stdio: 'ignore' });
  const saiu = new Promise((r) => app.on('exit', () => r(true)));
  for (let i = 0; i < 260 && !fs.existsSync(saida); i += 1) await dorme(500);
  await dorme(espera);
  const depois = abertos();
  foto('2-depois');
  const encerrou = await Promise.race([saiu, dorme(60_000).then(() => false)]);
  await dorme(4000);
  const semApp = abertos();
  foto('3-sem-o-app');
  if (!encerrou) app.kill();
  const r = fs.existsSync(saida) ? fs.readFileSync(saida, 'utf8') : 'sem resposta';
  console.log(`${versao} | ${nome}\n    aberto antes:        ${antes}\n    depois da operação:  ${depois}\n    com o app encerrado: ${semApp}${encerrou ? '' : ' (o app não saiu sozinho)'}\n    ${r}`);
}

export function mostrarLog(local) {
  const log = path.join(local, 'GoLiveBypass\\logs\\gui.log');
  if (fs.existsSync(log)) console.log(fs.readFileSync(log, 'utf8').split(/\r?\n/).filter((l) => /\]\s*\[discord\] (inicio|reinicio)/.test(l)).map((l) => `    log: ${l.slice(0, 200)}`).join('\n'));
}
