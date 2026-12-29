// Floresta Sangrenta e Minas Abissais: monstros, cenário e ataques dos chefes
Object.assign(CORES, { R: '#d8483a', M: '#9a2f3c', H: '#6b4a3a', E: '#c9a27a' });
for (const [nome, metade] of Object.entries({
  aranha: ['........', 'k.......', 'kk...kkk', '.kk.kMMM', '..kkMRMM', 'kk.kMMRM', '.kkkMMMR', '..kkkkkk', '.kkkkyMy', 'kk.kkMkM', 'k..k.kkk', '..kk.kwk', '..k...k.', '.kk.....', '........'],
  espinheiro: ['k......k', 'kk....kb', '.kbk..kb', '..kbkkbb', '...kbbbb', '..kbHbbb', '..kbbyyb', 'kkkbbkkb', 'kbbbHbbk', '.kkkbbbM', '...kbHbb', '..kbbbbk', '..kbk.kb', '.kbbk.kb', '.kkkk.kk'],
  anciao: ['M.......M', 'RM.k...kM', '.kbk..kbk', '..kbkkbbk', '...kbbbHb', '..kbHbbbb', '.kbbkkkbb', '.kbbkyykb', 'kkbbbkkbb', 'kbkbHbbkk', 'kbkbbkwkw', '.k.kbbkkk', '..kbHbMMM', '..kbbbbbb', '.kbbkkbbk', 'kbbk..kbb', 'kkkk..kkk'],
  mineiro: ['......yy', '....kkyw', '...kqqqq', '..kqqqqq', '...kwwww', '...kwkkw', '...kwwwk', '....kwkw', '..kkHHHH', '.kwkHEHH', '.kwkHHHE', '.kk.kHHH', '....kqqk', '...kqqk.', '...kkkk.'],
  verme: ['........', '....kkkk', '...kEEEE', '..kEkwkw', '..kEwkkk', '..kEkkkk', '..kEEwkw', '...kEEEE', '....kHEE', '...kEEHH', '..kHHEEE', '.kEEEHHk', '.kHHEEEE', '..kkHHHH', '....kkkk'],
  devorador: ['q.......q', 'qk.....kq', '.kk.kkkkk', '..kkqqqqq', '.kqqkRkqq', '.kqqkkkqq', 'kqqwkwkwk', 'kqkMMMMMM', 'kqkMkkkkk', 'kqkMMMMMM', 'kqqwkwkwk', '.kqqqqqqq', 'kk.kqqnqq', 'kqk.kkkkk', 'kkk..kqqk', '....kqqqk', '....kkkkk']
})) IMAGENS[nome] = desenharLinhas(espelhado(metade));

IMAGENS.cogumelo = telaPequena(16, 14, r => {
  r('#170b0e', 1, 11, 15, 2);
  r.bloco(6, 7, 4, 5, 'E'); r.bloco(2, 3, 12, 5, 'M'); r.bloco(4, 1, 8, 3, 'M'); r('R', 4, 2, 6, 2); r('w', 4, 4, 2, 2); r('w', 10, 3, 2, 2); r('w', 8, 6, 1, 1);
});
IMAGENS.espinhos = telaPequena(10, 7, r => { r('#170b0e', 1, 6, 8, 1); r('b', 1, 5, 8, 1); for (const x of [2, 5, 7]) { r('b', x, 2, 1, 3); r('M', x, 1, 1, 1); } r('R', 4, 4, 1, 1); });
IMAGENS.arvore_rubra = telaPequena(26, 32, r => {
  r('#170b0e', 5, 29, 17, 2);
  r.bloco(11, 16, 4, 14, 'b'); r('H', 12, 17, 1, 12); r('k', 9, 28, 2, 2); r('k', 15, 28, 2, 2);
  r.bola('k', 13, 11, 10); r.bola('d', 13, 11, 9); r.bola('M', 11, 9, 6); r.bola('R', 10, 7, 2);
  for (const [x, y] of [[17, 8], [8, 15], [18, 15], [14, 4]]) r('R', x, y, 2, 2);
});
IMAGENS.minerio = telaPequena(16, 14, r => {    // rocha com veios de ouro
  r('#0e0d12', 1, 11, 15, 2);
  r.bola('k', 8, 7, 6); r.bola('q', 8, 7, 5); r.bola('p', 6, 5, 2); r('y', 9, 5, 3, 1); r('o', 11, 6, 2, 2); r('y', 5, 9, 2, 1); r('w', 10, 5, 1, 1);
});
IMAGENS.trilho = telaPequena(10, 7, r => { for (const x of [1, 4, 7]) r('b', x, 1, 2, 5); r('g', 0, 2, 10, 1); r('g', 0, 4, 10, 1); });
IMAGENS.estalagmite = telaPequena(26, 32, r => {
  r('#0e0d12', 3, 29, 21, 2);
  for (const [meio, topo, meia] of [[13, 2, 6], [6, 14, 4], [20, 18, 4]])
    for (let y = topo; y < 30; y++) { const l = Math.max(1, Math.round(meia * (y - topo) / (30 - topo))); r('k', meio - l - 1, y, l * 2 + 2, 1); r('q', meio - l, y, l * 2, 1); r('p', meio - l, y, Math.max(1, l - 1), 1); }
});

const moedasSemFolhas = desenharMoedas;
desenharMoedas = (camX, camY) => {
  moedasSemFolhas(camX, camY);
  const chave = (DADOS.MAPAS[mapa] || {}).chave;
  if (masmorra || (chave !== 'floresta' && chave !== 'minas')) return;
  const t = performance.now() / 1000, l = tela.width + 40, a = tela.height + 40;
  for (let i = 0; i < 36; i++) {
    if (chave === 'floresta') {                 // folhas vermelhas caindo
      const x = (((i * 137 + Math.sin(t + i) * 34 - camX) % l) + l) % l - 20;
      const y = (((i * 89 + t * (24 + i % 5 * 6) - camY) % a) + a) % a - 20;
      caixa(i % 2 ? 'rgba(216, 72, 58, .8)' : 'rgba(154, 47, 60, .8)', Math.round(x), Math.round(y), 5, 3);
    } else {                                    // poeira e brilho de minério
      const x = (((i * 137 - camX) % l) + l) % l - 20;
      const y = (((i * 89 + t * (6 + i % 4 * 3) - camY) % a) + a) % a - 20;
      if (Math.sin(t * 1.6 + i * 2) > 0) caixa(i % 4 ? 'rgba(165, 151, 163, .45)' : 'rgba(255, 211, 90, .8)', Math.round(x), Math.round(y), 2, 2);
    }
  }
};

const efeitosSemFloresta = desenharEfeitos;
desenharEfeitos = (camX, camY) => {
  const nossos = ['raizes', 'espinho', 'desabamento', 'rocha'], agora = performance.now();
  const meus = efeitos.filter(e => nossos.includes(e.tipo) && agora - e.inicio < 600);
  efeitos = efeitos.filter(e => !nossos.includes(e.tipo));
  efeitosSemFloresta(camX, camY);
  efeitos.push(...meus);
  for (const e of meus) {
    const f = (agora - e.inicio) / 600, x = e.x - camX, y = e.y - camY;
    ctx.save();
    ctx.globalAlpha = 1 - f;
    if (e.tipo === 'raizes') {                  // raízes brotam do chão
      ctx.strokeStyle = '#9a2f3c'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, e.raio, 0, 7); ctx.stroke();
      const alto = 34 * Math.min(1, f * 3);
      for (let i = 0; i < 14; i++) {
        const px = x + Math.cos(i * 2.4) * e.raio * ((i % 5) / 5), py = y + Math.sin(i * 2.4) * e.raio * ((i % 5) / 5);
        caixa('#5c3a22', px - 3, py - alto, 6, alto); caixa('#d8483a', px - 2, py - alto - 4, 4, 5);
      }
    } else if (e.tipo === 'desabamento') {      // pedras caindo do teto
      ctx.fillStyle = 'rgba(165, 151, 163, .35)';
      ctx.beginPath(); ctx.arc(x, y, e.raio, 0, 7); ctx.fill();
      for (let i = 0; i < 12; i++) caixa(i % 3 ? '#85737f' : '#57495a', x + Math.cos(i * 2.4) * e.raio * ((i % 5) / 5), y + Math.sin(i * 2.4) * e.raio * ((i % 5) / 5) - 110 * Math.max(0, 1 - f * 2.5), 13, 11);
    } else {                                    // espinho ou pedra voando até o alvo
      const v = Math.min(1, f * 2.7), px = e.x0 + (e.x - e.x0) * v - camX, py = e.y0 + (e.y - e.y0) * v - camY;
      if (e.tipo === 'espinho') {
        ctx.strokeStyle = '#d8483a'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(px - (e.x - e.x0) * .15, py - (e.y - e.y0) * .15); ctx.lineTo(px, py); ctx.stroke();
      } else {
        ctx.fillStyle = '#85737f';
        ctx.beginPath(); ctx.arc(px, py, v < 1 ? 13 : 18 + f * 24, 0, 7); ctx.fill();
      }
    }
    ctx.restore();
  }
};
