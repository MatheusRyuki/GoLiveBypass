// Baixa os programas oficiais, confere o sha256 e abre o pacote do Phoenix (tar em brotli).
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import zlib from 'node:zlib';

const destino = process.argv[2];
fs.mkdirSync(destino, { recursive: true });
const ARQUIVOS = [
  ['DiscordSetup.exe', 'https://discord.com/api/downloads/distributions/app/installers/latest?channel=stable&platform=win&arch=x64', null],
  // A versão do Phoenix que o Sunbird usa hoje.
  ['phoenix.distro', 'https://stable.dl2.discordapp.net/distro/phoenix/stable/win/x64/2.0.101652/full.distro', '37705f6d8f3443f8824a8a745a30a50ba896f7043ea3eb25be118a285b93f328'],
  ['sunbird-setup.exe', 'https://github.com/sunbird-tools/sunbird/releases/download/v0.8.7/sunbird-windows-x86_64.exe', '1f012c6ac2d8e68f50eb3e2af623d8de65f28d659b06eaa5e26bfd44591a0294'],
  ['vesktop-setup.exe', 'https://github.com/Vencord/Vesktop/releases/download/v1.7.3/Vesktop-Setup-1.7.3.exe', '70467bc7051f30741b10d217e58ae9745683f9ee35c345baaba402518a196508'],
];
await Promise.all(ARQUIVOS.map(async ([nome, url, sha]) => {
  const arquivo = path.join(destino, nome);
  const resposta = await fetch(url);
  if (!resposta.ok) throw new Error(`${nome}: HTTP ${resposta.status}`);
  await pipeline(Readable.fromWeb(resposta.body), fs.createWriteStream(arquivo));
  const hash = createHash('sha256');
  await pipeline(fs.createReadStream(arquivo), hash);
  const visto = hash.digest('hex');
  if (sha && visto !== sha) throw new Error(`${nome}: sha256 diferente`);
  console.log(`${nome} ${fs.statSync(arquivo).size} ${visto}`);
}));
await pipeline(
  fs.createReadStream(path.join(destino, 'phoenix.distro')),
  zlib.createBrotliDecompress({ params: { [zlib.constants.BROTLI_DECODER_PARAM_LARGE_WINDOW]: 1 } }),
  fs.createWriteStream(path.join(destino, 'phoenix.tar')),
);
const tar = spawnSync(path.join(process.env.SystemRoot, 'System32\\tar.exe'), ['-xf', path.join(destino, 'phoenix.tar'), '-C', destino], { stdio: 'inherit' });
if (tar.status !== 0) throw new Error('tar falhou');
console.log(fs.readdirSync(path.join(destino, 'files')).join(' '));
