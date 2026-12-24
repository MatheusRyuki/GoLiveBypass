// uso: node testar.mjs <nome da versão> <golive-gui montado>
import fs from 'node:fs';
import path from 'node:path';
import { abrir, dorme, fechar, mostrarLog, rodarApp, trocarDll } from './comum.mjs';

const [versao, gui] = process.argv.slice(2);
const LOCAL = 'C:\\teste\\João Silva\\AppData\\Local';
const PHOENIX = 'Discord\\phoenix-2.0.101989\\Discord.exe';
const COMUM = 'Discord\\app-1.0.9275\\Discord.exe';
const PROPRIA = 'DiscordPhoenix\\app\\Discord.exe';
const SUNBIRD = 'Sunbird\\sunbird.exe';
const VESKTOP = 'vesktop\\Vesktop.exe';

async function caso(nome, { programas, lento = false, vezes = 1, preparo = 3000, depoisDeAbrir = () => {} }) {
  fechar();
  for (const exe of programas) abrir(path.join(LOCAL, exe));
  await dorme(preparo);
  depoisDeAbrir();
  await rodarApp({ versao, nome, gui, vezes, env: { LOCALAPPDATA: LOCAL, ...(lento ? { PASTA_NA_FRENTE: 'C:\\teste\\lento' } : {}) } });
}

await caso('Phoenix aberto, fecha duas vezes', { programas: [PHOENIX], vezes: 2 });
await caso('Phoenix aberto, PowerShell lento', { programas: [PHOENIX], lento: true });
await caso('Phoenix em pasta própria', { programas: [PROPRIA] });
// Quem só tem o Phoenix: com a varredura estourando o prazo, a lista de clientes volta vazia.
fechar();
await dorme(1500);
fs.renameSync(path.join(LOCAL, 'Discord'), path.join(LOCAL, 'Guardado'));
fs.renameSync(path.join(LOCAL, 'vesktop'), path.join(LOCAL, 'Guardado2'));
await caso('só o Phoenix instalado, em pasta própria, PowerShell lento', { programas: [PROPRIA], lento: true });
fechar();
await dorme(1500);
fs.renameSync(path.join(LOCAL, 'Guardado'), path.join(LOCAL, 'Discord'));
fs.renameSync(path.join(LOCAL, 'Guardado2'), path.join(LOCAL, 'vesktop'));
await caso('Phoenix com o Sunbird, que demora 15 s, fecha duas vezes', { programas: [SUNBIRD], vezes: 2, preparo: 19_000 });
await caso('Sunbird que se atualizou com o Phoenix aberto', { programas: [SUNBIRD], preparo: 19_000, depoisDeAbrir: () => trocarDll(path.join(LOCAL, 'Sunbird')) });
await caso('Discord comum aberto', { programas: [COMUM] });
await caso('os dois abertos', { programas: [PHOENIX, COMUM] });
await caso('Vesktop aberto', { programas: [VESKTOP] });
await caso('Vesktop aberto, fecha duas vezes', { programas: [VESKTOP], vezes: 2 });
fechar();
mostrarLog(LOCAL);
if (fs.existsSync('C:\\teste\\sunbird.txt')) console.log(`    sunbird de mentira:\n${fs.readFileSync('C:\\teste\\sunbird.txt', 'utf8')}`);
