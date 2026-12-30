// personagens da história: um por mapa, no meio da base. Usa o mesmo "pintor" dos monstros (36-monstros.js).
Object.assign(TONS, {
  pele: ['#9a6b4f', '#c4926e', '#e8c39e', '#f6dcc0'], peleEscura: ['#5f3b29', '#86573d', '#ad7853', '#c9956c'], peleVerde: ['#4a5a42', '#6b7d58', '#8d9f72', '#adbd92'],
  la: ['#4a3a38', '#6e5750', '#94796c', '#b89c8a'], neve: ['#8390a8', '#b3bfd0', '#dde5ee', '#ffffff'], musgo: ['#26331f', '#3f4d31', '#56633f', '#728255'],
  azul: ['#1f2d55', '#2f4a80', '#4a70b0', '#7ba0d6'], areia: ['#8a6a3c', '#b8935a', '#dcbc80', '#f3dfae'], sangue: ['#4a1520', '#74202c', '#a3342a', '#c9554a'],
  luz: ['#b8782a', '#e8a83e', '#ffd35a', '#fff6d0'], luzFundo: ['#8a5220', '#b8782a', '#e8a83e', '#ffd35a'], carvao: ['#1b1116', '#2b2226', '#403438', '#57495a']
});
const rosto = (p, y, pele, olho = '#1b1116') => {          // cabeça com olhos e uma sombra de nariz
  p.bola(pele, 0.5, y, 4.8, 4.8);
  p.ponto(olho, -2, y, 1, 2); p.ponto(olho, 3, y, 1, 2); p.ponto(TONS[pele][1], 0, y + 1, 2, 1);
};
const botas = (p, tom, abre = 3.5) => { for (const x of [-abre, abre + 1]) { p.membro(tom, [[x, -7], [x, -2]], 1.9); p.bola(tom, x + 0.3, -1.2, 2.6, 1.3); } };
const PERSONAGENS = {                                       // v: 0 ou 1, a respiração (o corpo sobe um ponto)
  mirta(p, v) {                                             // xale, lenço vermelho e lanterna
    const b = -v;
    p.poligono('carvao', [[-6, -15 + b], [7, -15 + b], [10, -1], [-9, -1]]);
    p.poligono('la', [[-4, -11 + b], [5, -11 + b], [6, -3], [-5, -3]]); p.ponto('#4a3a38', -2, -7, 2, 2); p.ponto('#1b1116', 2, -5, 2, 1);
    p.poligono('sangue', [[-8, -11 + b], [-6, -19 + b], [7, -19 + b], [9, -11 + b], [0.5, -14 + b]]);
    p.bola('neve', 0.5, -24 + b, 5.6, 5.4); rosto(p, -23 + b, 'pele');
    p.poligono('sangue', [[-6, -24 + b], [-5, -29 + b], [0.5, -31 + b], [6, -29 + b], [7, -24 + b], [4, -26 + b], [-3, -26 + b]]);
    p.ponto('#dde5ee', -3, -26 + b, 2, 1); p.ponto('#a3685a', -1, -20 + b, 3, 1);
    p.membro('carvao', [[7, -16 + b], [11, -13 + b]], 1.8); p.bola('pele', 12, -13 + b, 1.6);
    p.ponto('#0b0609', 12, -11 + b, 1, 2); p.bola('ferrugem', 12.5, -6 + b, 3, 3.4); p.ponto(v ? '#ffd35a' : '#ff7a2f', 11, -8 + b, 3, 4); p.ponto('#fff1b8', 12, -7 + b, 1, 2);
  },
  osvin(p, v) {                                             // chapéu largo, casaco e pá
    const b = -v;
    p.membro('couro', [[11, -28], [11, -4]], 0.9); p.poligono('ferro', [[8, -5], [14, -5], [13, 0], [11, 1.5], [9, 0]]); p.membro('couro', [[9, -28], [13, -28]], 0.9);
    botas(p, 'carvao', 2.5);
    p.poligono('pedra', [[-6, -18 + b], [7, -18 + b], [8, -4], [2, -4], [1, -9], [0, -4], [-7, -4]]);
    p.ponto('#1b1116', 0, -17 + b, 1, 8); for (const y of [-15, -12]) p.ponto('#b8862f', 2, y + b, 1, 1);
    p.membro('pedra', [[-6, -16 + b], [-9, -11 + b], [-6, -8 + b]], 1.8); p.bola('pele', -6, -8 + b, 1.6);
    p.membro('pedra', [[7, -16 + b], [10, -13 + b]], 1.8); p.bola('pele', 11, -13 + b, 1.7);
    rosto(p, -22 + b, 'pele'); p.poligono('neve', [[-4, -20 + b], [5, -20 + b], [3, -14 + b], [0.5, -12 + b], [-2, -14 + b]]); p.ponto('#85737f', -1, -18 + b, 4, 1);
    p.bola('carvao', 0.5, -26 + b, 9.5, 1.6); p.poligono('carvao', [[-4, -26 + b], [-3, -32 + b], [4, -32 + b], [5, -26 + b]]); p.ponto('#5a2226', -3, -28 + b, 8, 1);
  },
  yrsa(p, v) {                                              // capuz de pele e arco
    const b = -v;
    p.membro('couro', [[-9, -30], [-13, -24], [-14, -15], [-13, -7], [-9, -1]], 0.9); for (let y = -29; y < -1; y++) p.ponto('#dde5ee', -9, y, 1, 1);
    botas(p, 'la', 3);
    p.poligono('azul', [[-6, -18 + b], [7, -18 + b], [8, -5], [-7, -5]]); p.membro('neve', [[-7, -5], [8, -5]], 1.4); p.ponto('#5c3a22', -6, -10 + b, 13, 2); p.ponto('#ffd35a', 0, -10 + b, 2, 2);
    p.membro('azul', [[7, -16 + b], [10, -11 + b], [8, -7 + b]], 1.8); p.bola('couro', 8, -7 + b, 1.7);
    p.membro('azul', [[-6, -16 + b], [-10, -15 + b]], 1.8); p.bola('couro', -11, -15 + b, 1.7);
    p.bola('neve', 0.5, -23 + b, 7.4, 7); rosto(p, -22.5 + b, 'pele', '#2f4a80');
    p.poligono('luz', [[-4, -24 + b], [-3, -27 + b], [4, -27 + b], [5, -24 + b], [1, -25 + b]], false);
    p.membro('luz', [[-4, -19 + b], [-4, -13 + b]], 0.9); p.ponto('#a3342a', -4, -13 + b, 1, 1);
    p.membro('neve', [[-5, -17 + b], [6, -17 + b]], 1.6);
  },
  bram(p, v) {                                              // armadura queimada, sem elmo, barba e espada no chão
    const b = -v;
    p.poligono('sangue', [[-7, -19 + b], [8, -19 + b], [10, -2], [6, -4], [2, -1], [-4, -4], [-9, -2]]);
    botas(p, 'pedra', 3.5);
    p.poligono('ferro', [[-6, -19 + b], [7, -19 + b], [6, -8 + b], [-5, -8 + b]]); p.poligono('pedra', [[-6, -9 + b], [7, -9 + b], [8, -5], [-7, -5]]);
    p.ponto('#403438', -4, -15 + b, 3, 2); p.ponto('#403438', 2, -12 + b, 3, 1); p.ponto('#ff7a2f', 0, -17 + b, 2, 3); p.ponto('#ffd35a', 0, -16 + b, 1, 1);
    p.bola('ferro', -7.5, -18 + b, 3.2, 2.6); p.bola('pedra', 8.5, -18 + b, 3.2, 2.6);
    p.membro('ferro', [[11, -11], [11, -1]], 1.1); p.membro('ouro', [[8, -12], [14, -12]], 0.8); p.ponto('#5c3a22', 11, -15, 1, 3);
    p.membro('ferro', [[9, -16 + b], [11, -14 + b]], 1.8); p.bola('pele', 11, -14 + b, 1.7);
    p.membro('ferro', [[-8, -16 + b], [-9, -10 + b]], 1.8); p.bola('pele', -9, -9 + b, 1.6);
    rosto(p, -24 + b, 'pele'); p.poligono('la', [[-4, -23 + b], [-2, -21 + b], [3, -21 + b], [5, -23 + b], [4, -18 + b], [0.5, -16 + b], [-3, -18 + b]]); p.ponto('#4a2d20', -1, -20 + b, 3, 1);
    p.poligono('la', [[-5, -24 + b], [-4, -29 + b], [1, -30 + b], [6, -28 + b], [6, -24 + b], [4, -26 + b], [-3, -26 + b]]); p.ponto('#a3342a', 3, -26 + b, 1, 3);
  },
  lodo(p, v) {                                              // chapéu de junco, cajado torto e frascos
    const b = -v;
    p.membro('couro', [[-11, -1], [-11, -20], [-9, -26], [-12, -30]], 1.1); p.bola('musgo', -12, -30, 2, 1.8); p.ponto(v ? '#7be07b' : '#c6ffe0', -11, -24, 2, 2);
    p.poligono('musgo', [[-5, -17 + b], [6, -17 + b], [9, -1], [5, -3], [1, -1], [-4, -3], [-8, -1]]);
    p.poligono('la', [[-3, -13 + b], [4, -13 + b], [4, -5], [-3, -5]]); p.ponto('#5c3a22', -5, -11 + b, 12, 1);
    for (const [x, c] of [[-4, '#7be07b'], [0, '#d2503f'], [4, '#6fd3ff']]) { p.ponto('#0b0609', x - 1, -10 + b, 4, 4); p.ponto(c, x, -9 + b, 2, 2); }
    p.membro('musgo', [[-5, -15 + b], [-10, -14 + b]], 1.7); p.bola('peleVerde', -11, -14 + b, 1.6);
    p.membro('musgo', [[6, -15 + b], [9, -10 + b]], 1.7); p.bola('peleVerde', 9, -9 + b, 1.6);
    p.membro('neve', [[-4, -20 + b], [-5, -13 + b]], 1.1); p.membro('neve', [[5, -20 + b], [6, -13 + b]], 1.1);
    rosto(p, -21 + b, 'peleVerde', '#ffd35a'); p.ponto('#4a5a42', -1, -18 + b, 4, 1);
    p.poligono('areia', [[-11, -23 + b], [-4, -28 + b], [1, -31 + b], [5, -28 + b], [12, -23 + b], [0.5, -25 + b]]); p.ponto('#8a6a3c', -5, -26 + b, 11, 1); p.ponto('#7be07b', 5, -30 + b, 2, 2);
  },
  tarek(p, v) {                                             // turbante, óculos escuros e uma lente
    const b = -v;
    botas(p, 'couro', 3);
    p.poligono('areia', [[-6, -18 + b], [7, -18 + b], [9, -4], [-8, -4]]); p.poligono('azul', [[-1, -18 + b], [2, -18 + b], [3, -4], [-2, -4]]); p.ponto('#a3342a', -7, -11 + b, 15, 2);
    p.membro('areia', [[-6, -16 + b], [-9, -11 + b], [-7, -8 + b]], 1.8); p.bola('peleEscura', -7, -8 + b, 1.6);
    p.membro('areia', [[7, -16 + b], [11, -18 + b]], 1.8); p.bola('peleEscura', 12, -18 + b, 1.7);
    p.bola('ouro', 13, -23 + b, 3.8); p.bola('alma', 13, -23 + b, 2.6, 2.6, false); p.ponto('#ffffff', 12, -25 + b, 1, 2);
    rosto(p, -22 + b, 'peleEscura'); p.ponto('#0b0609', -4, -23 + b, 10, 1); p.bola('carvao', -1.5, -22 + b, 1.8); p.bola('carvao', 3.5, -22 + b, 1.8); p.ponto('#6fd3ff', -2, -23 + b, 1, 1); p.ponto('#6fd3ff', 3, -23 + b, 1, 1);
    p.poligono('carvao', [[-3, -19 + b], [4, -19 + b], [2, -15 + b], [-1, -15 + b]]);
    p.bola('neve', 0.5, -27.5 + b, 6.6, 3.6); p.membro('areia', [[-5, -26 + b], [5, -30 + b]], 0.8, false); p.ponto('#d2503f', 0, -28 + b, 2, 2);
    p.membro('neve', [[-5, -26 + b], [-8, -20 + b], [-8, -15 + b]], 1.2);
  },
  ivara(p, v) {                                             // galhos na cabeça, folhas e a mão com a semente
    const b = -v;
    for (const l of [-1, 1]) { p.membro('couro', [[l * 3 + 0.5, -26 + b], [l * 7 + 0.5, -31 + b], [l * 6 + 0.5, -36 + b]], 0.8); p.membro('couro', [[l * 7 + 0.5, -31 + b], [l * 11 + 0.5, -34 + b]], 0.8); p.bola('sangue', l * 11 + 0.5, -34 + b, 1.6); p.bola('sangue', l * 6 + 0.5, -36 + b, 1.6); }
    p.poligono('sangue', [[-6, -24 + b], [7, -24 + b], [8, -10 + b], [5, -13 + b], [-4, -13 + b], [-7, -10 + b]]);
    p.poligono('musgo', [[-5, -18 + b], [6, -18 + b], [5, -11 + b], [9, -2], [5, -4], [2, 0], [-2, -4], [-5, 0], [-8, -3], [-4, -11 + b]]);
    for (const [x, y] of [[-3, -8], [2, -6], [4, -10], [-5, -4], [0, -13]]) p.ponto(x % 2 ? '#a3342a' : '#728255', x, y, 2, 1);
    p.membro('couro', [[-5, -16 + b], [-9, -10 + b]], 1.4); p.membro('couro', [[-9, -10 + b], [-10, -7 + b]], 0.8);
    p.membro('couro', [[6, -16 + b], [10, -13 + b]], 1.4); p.bola('pele', 11, -13 + b, 1.6); p.bola('luz', 11.5, -17 + b - v, 1.8, 2.2); p.ponto('#fff6d0', 11, -18 + b - v, 1, 1);
    rosto(p, -23 + b, 'pele', '#2f8f4f'); p.poligono('sangue', [[-5, -23 + b], [-5, -28 + b], [0.5, -29 + b], [6, -28 + b], [6, -23 + b], [3, -26 + b], [-2, -26 + b]]); p.ponto('#56633f', 0, -27 + b, 2, 1);
  },
  dorn(p, v) {                                              // capacete com vela, venda nos olhos, barba e picareta
    const b = -v;
    p.membro('couro', [[10, -24], [10, -1]], 1); p.poligono('ferro', [[3, -22], [6, -26], [10, -27], [14, -26], [18, -21], [13, -24], [8, -24]]);
    botas(p, 'couro', 3.5);
    p.poligono('ferrugem', [[-7, -16 + b], [8, -16 + b], [8, -4], [-7, -4]]); p.ponto('#5c3a22', -5, -16 + b, 2, 9); p.ponto('#5c3a22', 5, -16 + b, 2, 9); p.ponto('#5c3a22', -6, -8 + b, 14, 2); p.ponto('#ffd35a', 0, -8 + b, 2, 2);
    p.membro('la', [[-7, -14 + b], [-10, -9 + b], [-8, -6 + b]], 2.2); p.bola('pele', -8, -6 + b, 1.9);
    p.membro('la', [[8, -14 + b], [10, -12 + b]], 2.2); p.bola('pele', 10, -12 + b, 2);
    rosto(p, -20 + b, 'pele'); p.ponto('#dcd6c6', -4, -21 + b, 10, 3); p.ponto('#a59c94', -4, -19 + b, 10, 1);
    p.poligono('osso', [[-5, -18 + b], [6, -18 + b], [6, -13 + b], [3, -9 + b], [0.5, -7 + b], [-2, -9 + b], [-5, -13 + b]]); p.ponto('#85737f', -1, -16 + b, 4, 1); for (const x of [-2, 1, 3]) p.ponto('#b9b2a0', x, -13 + b, 1, 3);
    p.poligono('ouro', [[-6, -22 + b], [-5, -26 + b], [0.5, -28 + b], [6, -26 + b], [7, -22 + b]]); p.ponto('#f2efe6', 0, -31 + b, 2, 4); p.ponto(v ? '#ffd35a' : '#ff7a2f', 0, -34 + b, 2, 3); p.ponto('#fff1b8', 0, -32 + b, 1, 1);
  },
  noa(p, v) {                                               // óculos na testa, casaco azul e mapa aberto
    const b = -v;
    botas(p, 'couro', 3);
    p.poligono('azul', [[-6, -18 + b], [7, -18 + b], [9, -4], [3, -6], [-2, -6], [-8, -4]]); p.poligono('neve', [[-2, -18 + b], [3, -18 + b], [2, -9 + b], [-1, -9 + b]]);
    p.poligono('luz', [[-6, -17 + b], [-3, -20 + b], [4, -20 + b], [7, -17 + b], [0.5, -15 + b]]); p.membro('luz', [[-6, -17 + b], [-11 - v, -14 + b], [-13, -10 + b + v]], 1.2);
    p.membro('azul', [[-6, -15 + b], [-7, -10 + b], [-4, -9 + b]], 1.7); p.membro('azul', [[7, -15 + b], [9, -10 + b], [6, -9 + b]], 1.7);
    p.poligono('areia', [[-5, -13 + b], [7, -13 + b], [8, -5 + b], [-6, -5 + b]]); p.ponto('#a3342a', 3, -10 + b, 2, 2); for (const [x, y] of [[-3, -11], [-2, -10], [-1, -9], [0, -9], [1, -10]]) p.ponto('#5c3a22', x, y + b, 1, 1); p.ponto('#4a70b0', -4, -8 + b, 3, 1);
    p.bola('pele', -5, -9 + b, 1.5); p.bola('pele', 7, -9 + b, 1.5);
    p.bola('couro', 0.5, -24 + b, 6, 5.6); rosto(p, -23 + b, 'pele'); p.poligono('couro', [[-5, -23 + b], [-4, -28 + b], [1, -30 + b], [6, -28 + b], [6, -23 + b], [2, -26 + b], [-2, -25 + b]]); p.membro('couro', [[-5, -23 + b], [-6, -18 + b]], 1.3);
    p.ponto('#0b0609', -5, -29 + b, 12, 1); p.bola('ouro', -2, -29 + b, 2); p.bola('ouro', 3.5, -29 + b, 2); p.ponto('#6fd3ff', -2, -30 + b, 1, 2); p.ponto('#6fd3ff', 3, -30 + b, 1, 2);
    p.ponto('#1b1116', -2, -24 + b, 1, 2); p.ponto('#1b1116', 3, -24 + b, 1, 2);
  },
  vhar(p, v) {                                              // alma do rei: feita de luz, flutua e segura a corrente partida
    const b = -3 - v * 2;
    p.poligono('luzFundo', [[-7, -20 + b], [8, -20 + b], [10, -6 + b], [8, 0 + b], [5, -4 + b], [2, 2 + b], [-2, -3 + b], [-5, 1 + b], [-9, -5 + b]]);
    p.poligono('luz', [[-4, -19 + b], [5, -19 + b], [5, -7 + b], [0.5, -3 + b], [-4, -7 + b]]); p.membro('neve', [[-6, -19 + b], [7, -19 + b]], 1.8); for (const x of [-5, -1, 3, 6]) p.ponto('#0b0609', x, -19 + b, 1, 1);
    p.membro('luzFundo', [[-7, -17 + b], [-9, -11 + b], [-5, -10 + b]], 1.7); p.membro('luzFundo', [[8, -17 + b], [10, -11 + b], [6, -10 + b]], 1.7); p.bola('luz', -5, -10 + b, 1.6); p.bola('luz', 6, -10 + b, 1.6);
    for (const [x, y] of [[-3, -9], [0, -8], [3, -9]]) { p.bola('pedra', x, y + b, 1.6, 1.3); p.ponto('#fff6d0', x, y + b, 1, 1); }
    rosto(p, -25 + b, 'luz', '#7a4a1a'); p.poligono('neve', [[-4, -23 + b], [5, -23 + b], [3, -17 + b], [0.5, -15 + b], [-2, -17 + b]]); p.ponto('#b8782a', -1, -21 + b, 4, 1);
    p.poligono('ouro', [[-5, -28 + b], [-6, -34 + b], [-3, -31 + b], [0.5, -36 + b], [4, -31 + b], [7, -34 + b], [6, -28 + b]]); p.ponto('#d2503f', 0, -31 + b, 2, 2);
    for (const [x, y] of [[-13, -8], [13, -14], [-11, -24], [11, -28]]) p.ponto('#ffd35a99', x, y - v * 3, 1, 2);
  }
};
const folhasPersonagem = {};
function quadroPersonagem(npc, v) {              // cada desenho é feito uma vez só
  const chave = npc + v;
  if (!folhasPersonagem[chave]) {
    const p = pintor(1), c = document.createElement('canvas');
    PERSONAGENS[npc](p, v);
    c.width = MONSTRO_L; c.height = MONSTRO_A;
    const g = c.getContext('2d');
    p.px.forEach((cor, i) => { if (cor) { g.fillStyle = cor; g.fillRect(i % MONSTRO_L, Math.floor(i / MONSTRO_L), 1, 1); } });
    folhasPersonagem[chave] = c;
  }
  return folhasPersonagem[chave];
}
function desenharPersonagem(npc, x, y) {         // (x, y) = os pés, na tela
  const v = Math.floor(performance.now() / 700) % 2;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(x), Math.round(y));
  ctx.fillStyle = 'rgba(0, 0, 0, .28)';
  ctx.beginPath(); ctx.ellipse(0, 0, 19, 5, 0, 0, 7); ctx.fill();
  if (npc === 'vhar') ctx.globalAlpha = 0.88;
  ctx.scale(2, 2);
  ctx.drawImage(quadroPersonagem(npc, v), -MONSTRO_PE_X, -MONSTRO_PE_Y);
  ctx.restore();
}
