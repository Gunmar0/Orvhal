// masmorras nas regiões: portal verde, janela com as informações e aviso de peça de conjunto
let chanceConjunto = 2;
const masmorraDaqui = () => !masmorra && DADOS.MASMORRAS.find(d => d.mapa === mapa);
el('abrirMasmorra').onclick = () => {
  const linhas = DADOS.MASMORRAS.map(d => `${d.nome}\n${DADOS.MAPAS[d.mapa].nomeLongo || DADOS.MAPAS[d.mapa].nome} · nível ${d.nivel}${d.conjunto ? ` · conjunto ${DADOS.CONJUNTOS[d.conjunto].nome}` : ''}`);
  el('textoMasmorra').textContent = `${linhas.join('\n\n')}\n\nEntre pelo portal verde no centro do mapa, com 2 a 4 jogadores do mesmo grupo. 5 fases, 3 vidas extras e um baú por dia em cada masmorra. Peça de conjunto: ${chanceConjunto}% de chance a cada vitória.`;
  el('entrarMasmorra').hidden = !pertoDoPortal();
  el('sairMasmorra').hidden = !masmorra;
  janelaMasmorra.hidden = false;
};
const arvoresSemPortal = desenharArvores;      // desenhado no chão, por baixo do herói
desenharArvores = (camX, camY) => {
  arvoresSemPortal(camX, camY);
  const d = masmorraDaqui();
  if (!d || !d.mapa) return;                   // no campo já existe a cripta
  const x = CENTRO - camX, y = CENTRO - camY, t = performance.now() / 1000;
  ctx.save();
  caixa('#0b0609', x - 44, y - 58, 88, 70); caixa('#57495a', x - 40, y - 54, 80, 66);
  caixa('#0b0609', x - 26, y - 40, 52, 52);
  ctx.strokeStyle = '#2fd07a'; ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(x, y - 14, 20 - i * 6, 24 - i * 7, 0, t * (3 + i) + i, t * (3 + i) + i + 4.5); ctx.stroke(); }
  ctx.font = 'bold 13px serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#0b0609';
  ctx.strokeText(d.nome, x, y - 66); ctx.fillStyle = '#8dff96'; ctx.fillText(d.nome, x, y - 66);
  ctx.restore();
};
const minimapaSemPortal = desenharMinimapa;
desenharMinimapa = () => {
  minimapaSemPortal();
  const d = masmorraDaqui(), mini = el('minimapa');
  if (mini.hidden || !d || !d.mapa) return;
  const c = mini.getContext('2d');
  c.fillStyle = '#000'; c.fillRect(44, 44, 8, 8); c.fillStyle = '#2fd07a'; c.fillRect(46, 46, 4, 4);
};

const receberSemConjunto = receber;
receber = m => {
  receberSemConjunto(m);
  if (m.chanceConjunto !== undefined) chanceConjunto = m.chanceConjunto;
  if (m.salaMasmorra) document.querySelector('p').textContent = m.salaMasmorra.nome;
  if (m.pecaRara) aviso = { texto: `🌟 PEÇA DE CONJUNTO! ${m.pecaRara}`, tempo: 10 };
};
