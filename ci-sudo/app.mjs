// Abre o app como a pessoa abriria e usa a janela dele: clica, digita a senha, espera, desativa.
// uso: node app.mjs <senha|livre> <minutos> <pasta de saída>
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const [modo, minutos, saida] = process.argv.slice(2);
const APP = '/opt/golive/golive-gui';
const PORTA = 9333;
const SENHA = 'senha-de-teste';
const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
const diz = (texto) => console.log(new Date().toISOString().slice(11, 19), texto);
const marca = (nome) => { fs.appendFileSync(`${saida}/marcas`, `${nome}=${(Date.now() / 1000).toFixed(1)}\n`); diz(nome); };

const log = fs.openSync(`${saida}/app.log`, 'w');
const app = spawn(`${APP}/node_modules/electron/dist/electron`,
  [`--remote-debugging-port=${PORTA}`, '--remote-allow-origins=*', '--disable-gpu', APP],
  { stdio: ['ignore', log, log] });
let saiu = '';
app.on('error', (e) => { saiu = e.message; });
app.on('exit', (codigo, sinal) => { saiu = `código ${codigo}, sinal ${sinal}`; });

async function paginas() {
  try { return await (await fetch(`http://127.0.0.1:${PORTA}/json/list`)).json(); } catch { return []; }
}
const pagina = async (nome) => (await paginas()).find((p) => p.type === 'page' && p.url.includes(nome));

function avaliar(alvo, expression) {
  return new Promise((resolve, reject) => {
    if (!alvo) { reject(new Error('janela ausente')); return; }
    const ws = new WebSocket(alvo.webSocketDebuggerUrl);
    const prazo = setTimeout(() => { ws.close(); reject(new Error('a janela não respondeu')); }, 8000);
    const fim = (f, v) => { clearTimeout(prazo); try { ws.close(); } catch { /* já fechou */ } f(v); };
    ws.onopen = () => ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }));
    ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id === 1) fim(resolve, d.result?.result?.value); };
    ws.onclose = () => fim(resolve, undefined);
    ws.onerror = () => fim(reject, new Error('falha no canal da janela'));
  });
}
const estado = async () => JSON.parse(await avaliar(await pagina('index.html'),
  `JSON.stringify({ texto: document.getElementById('btnText').textContent.trim(), parado: document.getElementById('toggleBtn').disabled, erro: window.__erro || '' })`));

async function esperar(nome, segundos, teste) {
  const fim = Date.now() + segundos * 1000;
  let ultimo = '';
  while (Date.now() < fim) {
    if (saiu) throw new Error(`o app saiu: ${saiu}`);
    try { const v = await teste(); if (v) return v; } catch (e) { ultimo = e.message; }
    await dorme(500);
  }
  throw new Error(`${nome}: tempo esgotado (${ultimo})`);
}

// Um clique no botão principal. Responde a janela de senha quantas vezes ela aparecer.
async function clicar(nome, textoFinal) {
  marca(`clique_${nome}`);
  await avaliar(await pagina('index.html'),
    `window.__erro = ''; window.alert = (m) => { window.__erro = String(m); }; document.getElementById('toggleBtn').click(); 'ok'`);
  let senhas = 0;
  await esperar(nome, 240, async () => {
    const janela = await pagina('sudo-password.html');
    if (janela) {
      senhas += 1;
      diz(`a janela pediu a senha (${senhas})`);
      if (senhas > 3) throw new Error('senha pedida vezes demais');
      await avaliar(janela, `document.getElementById('pw').value = ${JSON.stringify(SENHA)}; document.getElementById('ok').click(); 'ok'`).catch(() => {});
      await dorme(1500);
      return false;
    }
    const s = await estado();
    if (s.erro) { diz(`ERRO NA JANELA: ${s.erro}`); process.exit(3); }
    return s.texto === textoFinal && !s.parado;
  });
  marca(`feito_${nome}`);
  diz(`senhas pedidas: ${senhas}`);
}

try {
  marca('aberto');
  await esperar('botão de ativar', 120, async () => { const s = await estado(); return s.texto === 'Ativar Bypass' && !s.parado; });
  await clicar('ativar', 'Desativar Bypass');
  await dorme(Number(minutos) * 60_000);
  const s = await estado();
  diz(`depois de ${minutos} min em segundo plano a janela diz: ${s.texto}`);
  marca('fim_espera');
  fs.writeFileSync(`${saida}/estado`, s.texto);
  await clicar('desativar', 'Ativar Bypass');
  await clicar('reativar', 'Desativar Bypass');
  await dorme(120_000);
  marca('fim');
  app.kill('SIGKILL');
  process.exit(0);
} catch (e) {
  diz(`FALHOU: ${e.message}`);
  try { const s = await estado(); diz(`janela: ${JSON.stringify(s)}`); } catch { /* sem janela */ }
  app.kill('SIGKILL');
  process.exit(1);
}
