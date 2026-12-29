// guerra das 21h: a Chama de Orvhal, o placar e o aviso de direção
let guerra = null;
const janelaGuerra = el('janelaGuerra'), placarGuerra = el('guerraPlacar');
cabecalho(janelaGuerra, 'fogo', 'Guerra das 21h', () => janelaGuerra.hidden = true);
JANELAS.push(janelaGuerra);
soUma.observe(janelaGuerra, { attributes: true, attributeFilter: ['hidden'] });
comIcone(el('abrirGuerra'), 'fogo');
el('abrirGuerra').onclick = () => janelaGuerra.hidden = false;

const tempo = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
function mostrarGuerra() {
  let linhas = '';
  if (guerra && classe && !masmorra) {
    if (guerra.fase === 'aviso') linhas = `Guerra em\n${tempo(guerra.resta)}`;
    else if (guerra.fase === 'ativa') {
      linhas = `Guerra ${tempo(guerra.resta)}\nBrasa ${guerra.brasa}\nCinzas ${guerra.pacto}`;
      if (guerra.tenho) linhas += '\nLeve a Chama\nà sua base!';
      else if (guerra.portador) linhas += `\nChama com\n${guerra.portador.nacao === 'brasa' ? 'a Brasa' : 'as Cinzas'}`;
      else if (guerra.pegando) linhas += `\nPegando ${guerra.pegando}/${guerra.precisa}s`;
    }
    else linhas = `${guerra.vencedor ? (guerra.vencedor === 'brasa' ? 'Brasa venceu!' : 'Cinzas venceu!') : 'Empate!'}\n${guerra.brasa} × ${guerra.pacto}`;
  }
  placarGuerra.hidden = !linhas;
  texto2(placarGuerra, linhas);
  document.body.classList.toggle('em-guerra', !!linhas);
}
const receberSemGuerra = receber;
receber = m => {
  receberSemGuerra(m);
  if (m.premioGuerra) {
    const p = m.premioGuerra;
    const pocoes = p.pocoes ? `, +${p.pocoes} ${p.pocoes === 1 ? 'poção' : 'poções'}` : '';
    const motivo = p.semRival ? 'Sem adversários: prêmio de empate\n' : '';
    aviso = { texto: `${motivo}Prêmio da guerra: +${p.ouro} ouro, +${p.xp} XP${pocoes}`, tempo: 8 };
    status.sinc = false;               // não deixa o aviso de "pegou poção" cobrir o prêmio
  }
  if (m.guerra === undefined) return;
  guerra = m.guerra;
  mostrarGuerra();
};

// a Chama no chão: sempre visível; acesa e colorida durante a guerra
function desenharChama(camX, camY) {
  if (masmorra || mapa || !online) return;
  const x = Math.round(CHAMA.x - camX), y = Math.round(CHAMA.y - camY), ativa = guerra && guerra.fase === 'ativa';
  const d = ativa && guerra.dentro;
  const dono = d && d.brasa !== d.pacto ? (d.brasa > d.pacto ? 'brasa' : 'pacto') : null;
  const cor = dono === 'brasa' ? '255, 138, 47' : dono === 'pacto' ? '181, 140, 255' : '230, 220, 200';
  ctx.save();
  ctx.fillStyle = `rgba(${cor}, ${ativa ? 0.12 : 0.05})`;
  ctx.strokeStyle = `rgba(${cor}, ${ativa ? 0.8 : 0.35})`;
  ctx.lineWidth = 4; ctx.setLineDash([14, 10]);
  ctx.beginPath(); ctx.arc(x, y, CHAMA.raio, 0, 7); ctx.fill(); ctx.stroke();
  ctx.restore();
  for (const [cor2, dx, dy, l, a] of [['#0b0609', -27, 6, 54, 24], ['#57495a', -24, 9, 48, 18], ['#85737f', -24, 9, 48, 6], ['#0b0609', -18, -6, 36, 15], ['#57495a', -15, -3, 30, 9]]) caixa(cor2, x + dx, y + dy, l, a);
  if (!ativa || guerra.portador) return;       // com alguém carregando, o altar fica apagado
  fogo(x, y - 6, dono === 'pacto');
}
function fogo(x, y, roxo, k = 1) {
  const q = Math.floor(performance.now() / 140) % 3;
  const tons = roxo ? ['#6a3fb0', '#b58cff', '#efe6ff'] : ['#d9471f', '#ff9a2f', '#ffe28a'];
  [[36, 42 + q * 6], [24, 30 + (2 - q) * 5], [12, 18 + q * 3]].forEach(([l, a], i) => {
    caixa(tons[i], x - l * k / 2, y - a * k, l * k, a * k);
    caixa(tons[i], x - l * k / 4 + (q - 1) * 3 * k, y - (a + 9) * k, l * k / 2, 9 * k);
  });
}
const arvoresSemChama = desenharArvores;
desenharArvores = (camX, camY) => { arvoresSemChama(camX, camY); desenharChama(camX, camY); };

// quem carrega a Chama aparece com o fogo sobre a cabeça
const portador = () => guerra && guerra.fase === 'ativa' && guerra.portador;
function alvoDaGuerra() {                      // para onde a seta aponta
  if (guerra.tenho) return BASES[nacao];
  return portador() || CHAMA;
}
// no minimapa, e uma seta apontando o caminho quando o alvo está longe
const minimapaSemGuerra = desenharMinimapa;
desenharMinimapa = () => {
  minimapaSemGuerra();
  const mini = el('minimapa');
  if (mini.hidden || mapa) return;
  const c = mini.getContext('2d'), k = 96 / (TAMANHO * BLOCO), p = portador() || CHAMA, x = p.x * k, y = p.y * k;
  c.fillStyle = '#000'; c.fillRect(x - 4, y - 4, 8, 8);
  c.fillStyle = '#ff8a2f'; c.fillRect(x - 2, y - 2, 4, 4);
};
const moedasSemGuerra = desenharMoedas;
desenharMoedas = (camX, camY) => {
  moedasSemGuerra(camX, camY);
  if (!guerra || guerra.fase === 'fim' || mapa || masmorra || !classe) return;
  const p = portador();
  if (p) {                                     // o fogo acompanha quem está com a Chama
    const o = guerra.tenho ? heroi : outros.find(o => o.id === p.id);
    if (o) fogo(Math.round(o.x - camX), Math.round(o.y - camY) - 76, p.nacao === 'pacto', 0.55);
  }
  const alvo = alvoDaGuerra(), dx = alvo.x - heroi.x, dy = alvo.y - heroi.y;
  if (Math.hypot(dx, dy) < 260) return;
  const a = Math.atan2(dy, dx);
  ctx.save();
  ctx.translate(tela.width / 2 + Math.cos(a) * 90, tela.height / 2 + Math.sin(a) * 90);
  ctx.rotate(a);
  ctx.fillStyle = '#ff8a2f'; ctx.strokeStyle = '#0b0609'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -11); ctx.lineTo(-8, 11); ctx.closePath(); ctx.stroke(); ctx.fill();
  ctx.restore();
};
