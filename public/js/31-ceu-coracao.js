// Ilhas do Céu Partido e O Coração do Sol: monstros, cenário e ataques dos chefes
Object.assign(CORES, { W: '#dfe6ff', B: '#8fa0d8', D: '#3a4470', O: '#ffb03a', Y: '#fff2a8', K: '#1a0e22', P: '#7a3fb0' });
for (const [nome, metade] of Object.entries({
  harpia: ['........', '.....kkk', 'k...kMMM', 'Wk..kEEE', 'WWk.kEyE', 'WBWkkEEE', 'BWBWkkEk', 'kBWBWBBB', '.kBWBBBW', '..kBBkBB', '...kkkBB', '.....kBk', '.....ky.', '....kyky', '....k.k.'],
  sentinela: ['......kk', '.....kWW', '....kWBB', '....kBkk', '....kByy', '..kkkBkk', '.kWWBkkk', 'kWBBBWWB', 'kBBkBBBy', 'kBk.kBBB', 'kyk.kDDD', 'kkk.kBDD', '....kWBk', '....kBBk', '....kkkk'],
  tormenta: ['y.......y', 'yk.....ky', '.yk.kkkkk', '..kkDDDDD', '.kDDBBBBD', 'kDBBBBBBB', 'kDByyBBBB', 'kDBkyyBBB', 'kDBBBBBBB', 'kDDBBkkkk', '.kDDBkWkW', 'kkkDDBkkk', 'kWWkDDDDD', '.kkk.kDDk', '...kykkk.', '..ky.....', '..y......'],
  guardiao: ['.......k', '.....kkY', '....kYOO', '...kOOOO', '...kOkkk', '...kOkYk', 'kk.kOOkk', 'kYkkkOOO', 'kOkYOOYY', 'kOkOOrOY', 'kOkkOOOO', 'kOk.krrr', 'kkk.kOOk', '....kOOk', '....kkkk'],
  arauto: ['......kk', '.....kPP', '....kPKK', '...kPKKK', '...kPKyK', '...kPKKK', '..kkPPKK', '.kPKkPPP', 'kPKKPPPv', 'kKk.kPvv', '.k.kPPPv', '...kPKPP', '..kPKkPK', '..kKk.kK', '..kk...k'],
  eclipse: ['O...y...O', '.O..y..O.', '..kkkkkkk', '.kOOOOOOO', 'kOKKKKKKK', 'kOKKKKKKK', 'yOKYYKKKK', 'kOKKYYKKK', 'kOKKKKKKK', 'kOKKrrrrr', 'kOKKrYrYr', 'kOOKKKKKK', '.kOOOOOOO', 'kPkkkPPPP', 'kPPk.kPPP', 'kPk..kPPk', 'kk...kkkk']
})) IMAGENS[nome] = desenharLinhas(espelhado(metade));

IMAGENS.rocha_ceu = telaPequena(16, 14, r => {   // pedaço de ilha flutuando
  r('#3a4470', 3, 12, 10, 1);
  r.bloco(2, 3, 12, 4, 'B'); r('W', 3, 3, 10, 1); r.bloco(4, 7, 8, 3, 'D'); r('D', 6, 10, 4, 1); r('k', 7, 11, 2, 1); r('y', 10, 5, 2, 1);
});
IMAGENS.nuvem = telaPequena(10, 7, r => { r('#8fa0d8', 1, 4, 8, 2); r('#dfe6ff', 2, 2, 4, 3); r('#dfe6ff', 5, 3, 4, 2); });
IMAGENS.obelisco = telaPequena(26, 32, r => {
  r('#3a4470', 5, 29, 17, 2);
  r.bloco(9, 8, 8, 21, 'B'); r('W', 10, 9, 2, 19); r('D', 15, 9, 1, 19);
  for (let i = 0; i < 6; i++) { r('k', 12 - i, 2 + i, 2 + i * 2, 1); r('W', 13 - i, 3 + i, i * 2, 1); }
  r('y', 12, 13, 2, 4); r('y', 11, 20, 4, 1);
});
IMAGENS.brasa_viva = telaPequena(16, 14, r => {
  r('#2a1206', 1, 11, 15, 2);
  r.bola('k', 8, 7, 6); r.bola('d', 8, 7, 5); r('o', 5, 6, 3, 1); r('o', 8, 7, 1, 3); r('O', 8, 5, 3, 1); r('Y', 7, 7, 2, 1); r('o', 10, 9, 3, 1);
});
IMAGENS.fagulhas = telaPequena(10, 7, r => { r('#2a1206', 1, 5, 8, 1); r('o', 2, 3, 2, 2); r('O', 5, 4, 3, 1); r('Y', 7, 2, 1, 1); });
IMAGENS.pilar_solar = telaPequena(26, 32, r => {
  r('#2a1206', 4, 29, 19, 2);
  r.bloco(10, 9, 6, 20, 'd'); r('o', 12, 11, 2, 17); r('Y', 12, 15, 1, 6); r.bloco(8, 26, 10, 3, 'q');
  r.bola('k', 13, 7, 6); r.bola('O', 13, 7, 5); r.bola('Y', 12, 6, 2);
});

const moedasSemCeu = desenharMoedas;
desenharMoedas = (camX, camY) => {
  moedasSemCeu(camX, camY);
  const chave = (DADOS.MAPAS[mapa] || {}).chave;
  if (masmorra || (chave !== 'ilhas' && chave !== 'coracao')) return;
  const t = performance.now() / 1000, l = tela.width + 40, a = tela.height + 40;
  for (let i = 0; i < 36; i++) {
    if (chave === 'ilhas') {                    // fiapos de nuvem passando
      const x = (((i * 137 + t * (30 + i % 4 * 12) - camX) % l) + l) % l - 20;
      const y = (((i * 89 - camY) % a) + a) % a - 20;
      caixa('rgba(223, 230, 255, .35)', Math.round(x), Math.round(y), 14 + i % 3 * 6, 3);
    } else {                                    // fagulhas subindo
      const x = (((i * 137 + Math.sin(t * 2 + i) * 22 - camX) % l) + l) % l - 20;
      const y = (((i * 89 - t * (40 + i % 5 * 12) - camY) % a) + a) % a - 20;
      caixa(i % 3 ? 'rgba(255, 176, 58, .85)' : 'rgba(255, 242, 168, .9)', Math.round(x), Math.round(y), 3, i % 4 ? 3 : 6);
    }
  }
};

const efeitosSemCeu = desenharEfeitos;
desenharEfeitos = (camX, camY) => {
  const nossos = ['trovoada', 'vendaval', 'supernova', 'eclipse'], agora = performance.now();
  const meus = efeitos.filter(e => nossos.includes(e.tipo) && agora - e.inicio < 600);
  efeitos = efeitos.filter(e => !nossos.includes(e.tipo));
  efeitosSemCeu(camX, camY);
  efeitos.push(...meus);
  for (const e of meus) {
    const f = (agora - e.inicio) / 600, x = e.x - camX, y = e.y - camY;
    ctx.save();
    ctx.globalAlpha = 1 - f;
    const linha = (cor, larg, pontos) => {
      ctx.strokeStyle = cor; ctx.lineWidth = larg; ctx.beginPath();
      pontos.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py));
      ctx.stroke();
    };
    if (e.tipo === 'trovoada') {                // raios caindo do céu
      linha('#dfe6ff', 3, Array.from({ length: 25 }, (_, i) => [x + Math.cos(i * Math.PI / 12) * e.raio, y + Math.sin(i * Math.PI / 12) * e.raio]));
      for (let i = -1; i <= 1; i++) {
        const raio = Array.from({ length: 6 }, (_, k) => [x + i * 34 + (k < 5 ? (k % 2 ? 11 : -11) : 0), y - 190 + k * 38 + Math.abs(i) * 12]);
        linha('#ffd35a', 7, raio); linha('#ffffff', 2, raio);
      }
    } else if (e.tipo === 'supernova') {        // explosão de luz
      for (const [cor, tam] of [['rgba(232, 80, 20, .5)', 1], ['rgba(255, 176, 58, .6)', 0.7], ['rgba(255, 242, 168, .8)', 0.4]]) {
        ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(x, y, e.raio * tam * Math.min(1, 0.3 + f * 2), 0, 7); ctx.fill();
      }
    } else {                                    // vendaval e lança do eclipse até o alvo
      const pontos = [[e.x0 - camX, e.y0 - camY], [x, y]];
      if (e.tipo === 'vendaval') {
        linha('#dfe6ff', 4, pontos);
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x, y, 10 + i * 9 + f * 20, f * 9 + i * 2, f * 9 + i * 2 + 4); ctx.stroke(); }
      } else {
        linha('#7a3fb0', 16, pontos); linha('#1a0e22', 8, pontos); linha('#ffb03a', 2, pontos);
      }
    }
    ctx.restore();
  }
};
