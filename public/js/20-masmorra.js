// masmorra em grupo (Menu → Masmorra)
const janelaMasmorra = document.getElementById('janelaMasmorra');
document.getElementById('abrirMasmorra').onclick = () => {
  document.getElementById('entrarMasmorra').hidden = !pertoDoPortal();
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

const botaoPortal = document.getElementById('entrarPortal');
botaoPortal.onclick = () => pedirMasmorra('entrar');
const pertoDoPortal = () => classe && !masmorra && DADOS.MASMORRAS.some(d => d.mapa === mapa) && Math.hypot(heroi.x - CENTRO, heroi.y - CENTRO) < 80;
setInterval(() => botaoPortal.hidden = !pertoDoPortal(), 200);

let saindoDaSala = false;
const baseSemMasmorra = irParaBase;
irParaBase = () => {                         // lá dentro, o ponto de partida é a entrada da sala
  if (!masmorra && saindoDaSala) { heroi.x = CENTRO; heroi.y = CENTRO + 40; return; }
  if (!masmorra) return baseSemMasmorra();
  heroi.x = CENTRO;
  heroi.y = (SALA.fim - 1) * BLOCO;
};

const receberSemMasmorra = receber;
receber = m => {
  if (m.mapa !== undefined && classe) {          // antes de o jogo trocar de mapa
    saindoDaSala = masmorra && m.mapa < 10;
    masmorra = m.mapa >= 10;
  }
  if (m.mapa !== undefined && classe) noCampo = m.mapa === 0;
  receberSemMasmorra(m);
  saindoDaSala = false;
  if (m.recado) aviso = { texto: m.recado, tempo: 5 };
  if (m.mapa === undefined) return;
  const s = m.salaMasmorra;
  sala = s;
  texto('faseMasmorra', !s ? '' : s.vencida ? 'Masmorra vencida!' : s.esperando ? 'Esperando mais um jogador do grupo...' : `Fase ${s.fase}/${s.total} · Inimigos ${s.inimigos} · Vidas ${s.vidas} · ${s.relogio ? s.relogio + 's' : 'FÚRIA!'}`);
  if (masmorra) document.querySelector('p').textContent = 'Masmorra de Orvhal';
};

const minimapaSemMasmorra = desenharMinimapa;
desenharMinimapa = () => {
  minimapaSemMasmorra();
  if (masmorra) document.getElementById('minimapa').hidden = true;
};
