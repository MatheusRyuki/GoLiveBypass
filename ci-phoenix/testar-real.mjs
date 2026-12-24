// O mesmo teste com os programas de verdade, na pasta de usuário da máquina do GitHub.
// uso: node testar-real.mjs <nome da versão> <golive-gui montado> <pasta dos downloads> <pasta das fotos>
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { abertos, abrir, dorme, fechar, mostrarLog, powershell, rodarApp } from './comum.mjs';

const [versao, gui, baixados, fotos] = process.argv.slice(2);
const LOCAL = process.env.LOCALAPPDATA;
const PHOENIX = path.join(LOCAL, 'Discord\\phoenix-2.0.101652');
const PROPRIA = path.join(LOCAL, 'DiscordPhoenix\\app');
const SUNBIRD = path.join(LOCAL, 'Sunbird\\sunbird.exe');
fs.mkdirSync(fotos, { recursive: true });

let numero = 0;
const fotografar = (rotulo) => {
  const arquivo = path.join(fotos, `${versao}-${rotulo}.png`);
  try {
    powershell(`Add-Type -AssemblyName System.Windows.Forms,System.Drawing; $t=[Windows.Forms.Screen]::PrimaryScreen.Bounds; $b=New-Object Drawing.Bitmap $t.Width,$t.Height; $g=[Drawing.Graphics]::FromImage($b); $g.CopyFromScreen(0,0,0,0,$b.Size); $b.Save('${arquivo}')`);
  } catch (e) { console.log(`    sem foto: ${String(e.message).split('\n')[0].slice(0, 120)}`); }
};
const esperar = async (pronto, segundos) => { for (let i = 0; i < segundos; i += 1) { if (pronto()) return true; await dorme(1000); } return false; };

async function caso(nome, abrirPrograma, vezes = 1) {
  numero += 1;
  fechar();
  await dorme(2000);
  abrirPrograma();
  if (!await esperar(() => /com janela/.test(abertos()), 90)) console.log(`    ${nome}: nenhuma janela em 90 s (${abertos()})`);
  await dorme(10_000);
  await rodarApp({ versao, nome, gui, vezes, espera: 15_000, foto: (passo) => fotografar(`${numero}-${passo}`) });
}

// O Discord comum, pelo instalador oficial. Ele abre o Discord no fim.
console.log('instalando o Discord comum');
abrir(path.join(baixados, 'DiscordSetup.exe'), ['-s']);
const instalado = () => fs.existsSync(path.join(LOCAL, 'Discord\\Discord.exe')) && fs.readdirSync(path.join(LOCAL, 'Discord')).some((n) => /^app-\d/.test(n));
if (!await esperar(instalado, 180)) console.log('    o Discord comum não instalou em 3 min');
await dorme(20_000);
fotografar('0-discord-instalado');
fechar();
spawnSync('taskkill', ['/F', '/IM', 'DiscordSetup.exe'], { stdio: 'ignore' });
console.log(`    pasta do Discord: ${fs.existsSync(path.join(LOCAL, 'Discord')) ? fs.readdirSync(path.join(LOCAL, 'Discord')).join(' ') : 'não existe'}`);

// O Phoenix, na pasta em que o atualizador do Discord o deixa.
fs.cpSync(path.join(baixados, 'files'), PHOENIX, { recursive: true });
await caso('Phoenix de verdade, fecha duas vezes', () => abrir(path.join(PHOENIX, 'Discord.exe')), 2);
await caso('Discord comum de verdade', () => abrir(path.join(LOCAL, 'Discord\\Discord.exe')));

// O Sunbird, com o Phoenix na pasta em que ele mesmo instala.
fs.mkdirSync(path.dirname(PROPRIA), { recursive: true });
fs.cpSync(path.join(baixados, 'files'), PROPRIA, { recursive: true });
abrir(path.join(baixados, 'sunbird-setup.exe'), ['--discord', path.dirname(PROPRIA)]);
await esperar(() => /com o Sunbird/.test(abertos()), 120);
await dorme(10_000);
fotografar('0-sunbird-instalado');
console.log(`    Sunbird instalado: ${fs.existsSync(path.dirname(SUNBIRD)) ? fs.readdirSync(path.dirname(SUNBIRD)).join(' ') : 'não'} | ${abertos()}`);
await caso('Phoenix de verdade com o Sunbird, fecha duas vezes', () => abrir(SUNBIRD), 2);

// O Vesktop, sem o Discord comum rodando.
spawnSync(path.join(baixados, 'vesktop-setup.exe'), ['/S'], { stdio: 'ignore', timeout: 180_000 });
const VESKTOP = [path.join(LOCAL, 'vesktop\\Vesktop.exe'), path.join(LOCAL, 'Programs\\vesktop\\Vesktop.exe')].find((p) => fs.existsSync(p));
console.log(`    Vesktop em: ${VESKTOP?.replace(LOCAL, '%LOCALAPPDATA%') ?? 'não instalou'}`);
if (VESKTOP) await caso('Vesktop de verdade', () => abrir(VESKTOP));
fechar();
mostrarLog(LOCAL);
