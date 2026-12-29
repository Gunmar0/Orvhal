// Ermo Gelado (terceira região): monstros, cenário, portal do gelo e neve
for (const [nome, metade] of Object.entries({
  lobo: ['........', '.kk.....', '.kck....', '.kcgk...', '.kcggkkk', '..kggggg', '..kgzkgg', '..kggggg', '...kgccc', '..kgkcck', '..kggkwk', '.kgggkkk', '.kggkggc', '.kgk.kgc', '.kkk.kkk'],
  golem: ['....kkkk', '...kzzzz', '...kzjjz', '...kzkwz', '.kkkjzzz', 'kzzzkkkk', 'kzwzkzwz', 'kzzjkzzj', 'kjjjkjzz', 'kzzk.kjj', 'kwzk.kzk', 'kkkk.kzz', '....kzwk', '....kzzk', '....kkkk'],
  tita: ['w........', 'zw.......', 'kzw..w..w', '.kzw.zkzz', '..kzkkkkk', '...kjjzzz', '..kjzzzzz', '..kjwwzzj', '..kjzkwzz', '.kkkjzzjj', 'kzzkkkkkk', 'kzwzkjwww', 'kzzjkjzww', 'kjjjkujzw', 'kzzk.kujj', 'kkk..kjjk', '....kkkkk']
})) IMAGENS[nome] = desenharLinhas(espelhado(metade));

IMAGENS.gelo_pedra = telaPequena(16, 14, r => {
  r('#3a485f', 1, 11, 15, 2);
  r.bola('k', 7, 7, 6); r.bola('#6f8fb5', 7, 7, 5); r.bola('#9fc6e8', 6, 6, 3); r('w', 4, 3, 5, 2); r('w', 3, 5, 2, 1);
  r.bola('k', 13, 10, 2); r.bola('#9fc6e8', 13, 10, 1);
});
IMAGENS.neve = telaPequena(10, 7, r => { r('#8fa3bd', 1, 4, 8, 2); r('#dbe8f5', 2, 3, 5, 2); r('w', 3, 2, 2, 1); });
IMAGENS.pinheiro = telaPequena(26, 32, r => {
  r('#3a485f', 5, 28, 17, 3);
  r.bloco(12, 24, 3, 6, 'b');
  for (const [topo, meia] of [[14, 11], [8, 9], [2, 7]]) {
    for (let i = 0; i < 11; i++) {
      const l = Math.round(meia * (i + 1) / 11);
      r('k', 12 - l, topo + i, l * 2 + 3, 1);
      r('#2f5450', 13 - l, topo + i, l * 2 + 1, 1);
      if (i < 4 || i === 10) r('#dbe8f5', 13 - l, topo + i, i === 10 ? l : l * 2 + 1, 1);
    }
  }
});

const arvoresSemGelo = desenharArvores;
desenharArvores = (camX, camY) => {
  arvoresSemGelo(camX, camY);
  const b = BASES[nacao];
  if (masmorra || mapa !== 1 || !b) return;                 // portal do gelo, só nas Criptas
  const x = b.x + geloDx() - camX, y = b.y - camY, t = performance.now() / 300;
  const oval = (cor, rx, ry) => { ctx.fillStyle = cor; ctx.beginPath(); ctx.ellipse(x, y - 8, rx, ry, 0, 0, 7); ctx.fill(); };
  const aberto = ermoLiberado();
  oval('#0b0609', 23, 31);
  oval('#9fc6e8', 20, 28);
  oval(aberto ? '#24567a' : '#3b3b45', 14, 22);
  oval(aberto ? '#8fd8ff' : '#6a6a75', 9 + Math.sin(t) * 2, 16 + Math.cos(t) * 2);
  if (aberto) oval('#ffffff', 3, 7);
  ctx.fillStyle = '#dbe8f5';
  ctx.font = '13px serif';
  ctx.fillText('Ermo Gelado', x - ctx.measureText('Ermo Gelado').width / 2, y + 36);
};

const moedasSemNeve = desenharMoedas;
desenharMoedas = (camX, camY) => {
  moedasSemNeve(camX, camY);
  if (mapa !== 2 || masmorra) return;                       // neve caindo, presa ao mundo
  const t = performance.now() / 1000, l = tela.width + 40, a = tela.height + 40;
  ctx.fillStyle = 'rgba(255, 255, 255, .7)';
  for (let i = 0; i < 70; i++) {
    const x = (((i * 137 + Math.sin(t + i) * 20 - camX) % l) + l) % l - 20;
    const y = (((i * 89 + t * (30 + i % 5 * 9) - camY) % a) + a) % a - 20;
    ctx.fillRect(Math.round(x), Math.round(y), i % 4 ? 2 : 3, i % 4 ? 2 : 3);
  }
};
