// masmorra em grupo (Menu → Masmorra)
const janelaMasmorra = document.getElementById('janelaMasmorra');
document.getElementById('abrirMasmorra').onclick = () => {
  document.getElementById('entrarMasmorra').hidden = masmorra;
  document.getElementById('sairMasmorra').hidden = !masmorra;
  janelaMasmorra.hidden = false;
};
function pedirMasmorra(acao) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify({ masmorra: acao }));
  janelaMasmorra.hidden = true;
}
document.getElementById('entrarMasmorra').onclick = () => pedirMasmorra('entrar');
document.getElementById('sairMasmorra').onclick = () => pedirMasmorra('sair');
document.getElementById('fecharMasmorra').onclick = () => janelaMasmorra.hidden = true;

const baseSemMasmorra = irParaBase;
irParaBase = () => {                         // lá dentro, o ponto de partida é a entrada da sala
  if (!masmorra) return baseSemMasmorra();
  heroi.x = CENTRO;
  heroi.y = (SALA.fim - 1) * BLOCO;
};

const receberSemMasmorra = receber;
receber = m => {
  if (m.mapa !== undefined && classe) masmorra = m.mapa >= 10;   // antes de o jogo trocar de mapa
  receberSemMasmorra(m);
  if (m.recado) aviso = { texto: m.recado, tempo: 5 };
  if (m.mapa === undefined) return;
  const s = m.salaMasmorra;
  texto('faseMasmorra', !s ? '' : s.vencida ? 'Masmorra vencida!' : `Fase ${s.fase}/${s.total} · Inimigos ${s.inimigos} · Vidas ${s.vidas}`);
  if (masmorra) document.querySelector('p').textContent = 'Masmorra de Orvhal';
};

const minimapaSemMasmorra = desenharMinimapa;
desenharMinimapa = () => {
  minimapaSemMasmorra();
  if (masmorra) document.getElementById('minimapa').hidden = true;
};
