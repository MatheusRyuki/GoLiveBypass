// uso: node testar.mjs <nome da versão> <golive-gui montado>
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [versao, gui] = process.argv.slice(2);
const LOCAL = 'C:\\teste\\João Silva\\AppData\\Local';
const PS = path.join(process.env.SystemRoot, 'System32\\WindowsPowerShell\\v1.0\\powershell.exe');
const chavePath = Object.keys(process.env).find((k) => k.toLowerCase() === 'path');
const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
const PHOENIX = 'Discord\\phoenix-2.0.101989\\Discord.exe';
const COMUM = 'Discord\\app-1.0.9275\\Discord.exe';
const PROPRIA = 'DiscordPhoenix\\app\\Discord.exe';

function abertos() {
  const cmd = "[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false); Get-Process Discord -ErrorAction SilentlyContinue | ForEach-Object { $_.Path + '|' + $_.MainWindowTitle }; exit 0";
  const linhas = execFileSync(PS, ['-NoProfile', '-Command', cmd], { encoding: 'utf8' }).split(/\r?\n/).filter(Boolean);
  if (linhas.length === 0) return 'nada';
  return linhas.map((l) => { const [exe, janela] = l.split('|'); return `${path.win32.basename(path.win32.dirname(exe))} ${janela ? '(com janela)' : '(SEM janela)'}`; }).join(' + ');
}

async function caso(nome, { abrir, lento = false, vezes = 1 }) {
  spawnSync('taskkill', ['/F', '/T', '/IM', 'Discord.exe'], { stdio: 'ignore' });
  for (const exe of abrir) spawn(path.join(LOCAL, exe), [], { detached: true, stdio: 'ignore' }).unref();
  await dorme(3000);
  const antes = abertos();
  const saida = 'C:\\teste\\saida.json';
  fs.rmSync(saida, { force: true });
  const env = { ...process.env, LOCALAPPDATA: LOCAL, TESTE_SAIDA: saida, TESTE_FECHAR: String(vezes) };
  if (lento) env[chavePath] = `C:\\teste\\lento;${env[chavePath]}`;
  const app = spawn(path.join(gui, 'node_modules\\electron\\dist\\electron.exe'), [gui], { env, stdio: 'ignore' });
  const saiu = new Promise((r) => app.on('exit', () => r(true)));
  for (let i = 0; i < 120 && !fs.existsSync(saida); i += 1) await dorme(500);
  await dorme(3000);
  const depois = abertos();
  const encerrou = await Promise.race([saiu, dorme(60_000).then(() => false)]);
  await dorme(4000);
  const semApp = abertos();
  if (!encerrou) app.kill();
  const r = fs.existsSync(saida) ? fs.readFileSync(saida, 'utf8') : 'sem resposta';
  console.log(`${versao} | ${nome}\n    aberto antes:        ${antes}\n    depois da operação:  ${depois}\n    com o app encerrado: ${semApp}${encerrou ? '' : ' (o app não saiu sozinho)'}\n    ${r}`);
}

await caso('Phoenix aberto, fecha duas vezes', { abrir: [PHOENIX], vezes: 2 });
await caso('Phoenix aberto, PowerShell lento', { abrir: [PHOENIX], lento: true });
if (process.argv[4] !== 'curto') {
  await caso('Discord comum aberto', { abrir: [COMUM] });
  await caso('os dois abertos', { abrir: [PHOENIX, COMUM] });
  await caso('Phoenix em pasta própria', { abrir: [PROPRIA] });
}
spawnSync('taskkill', ['/F', '/T', '/IM', 'Discord.exe'], { stdio: 'ignore' });
const log = path.join(LOCAL, 'GoLiveBypass\\logs\\gui.log');
if (fs.existsSync(log)) console.log(fs.readFileSync(log, 'utf8').split(/\r?\n/).filter((l) => /\] \[discord\] (inicio|scan\.fonte)|error/.test(l)).slice(-12).map((l) => `    log: ${l.slice(0, 200)}`).join('\n'));
