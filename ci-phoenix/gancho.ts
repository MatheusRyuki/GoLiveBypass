
// Só no ramo de teste: chama as funções reais do app na ordem de uma troca de rota e sai pelo app.quit().
if (process.env.TESTE_SAIDA) {
  void (async () => {
    await app.whenReady();
    await new Promise((r) => setTimeout(r, 3000));
    const inicio = Date.now();
    const installs = await getDiscordInstallsAsync({ forceRefresh: true });
    const varredura = Date.now() - inicio;
    for (let i = 0; i < Number(process.env.TESTE_FECHAR ?? 1); i += 1) await killDiscord();
    const voltou = await startDiscordAndConfirm(installs, "teste");
    fs.writeFileSync(process.env.TESTE_SAIDA!, JSON.stringify({ voltou, varredura, total: Date.now() - inicio }));
    await new Promise((r) => setTimeout(r, Number(process.env.TESTE_FICAR ?? 8000)));
    app.quit();
  })().catch((e) => { fs.writeFileSync(process.env.TESTE_SAIDA!, JSON.stringify({ erro: String(e?.stack ?? e) })); app.quit(); });
}
