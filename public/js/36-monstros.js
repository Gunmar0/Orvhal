// monstros animados do Campo e das Criptas: 0 = parado, 1 a 4 = andando, 5 a 8 = atacando.
// Cada monstro é montado por partes (perna, braço, cabeça...); cada parte ganha luz, sombra e contorno sozinha.
const MONSTRO_L = 88, MONSTRO_A = 72, MONSTRO_PE_X = 40, MONSTRO_PE_Y = 66;     // tamanho do quadro e onde ficam os pés
const TONS = {                                  // do escuro ao claro
  cinza: ['#3d3f48', '#5f636e', '#8b8f99', '#c9ced6'], pedra: ['#2b2c34', '#3d3f48', '#5f636e', '#8b8f99'],
  osso: ['#85737f', '#b9b2a0', '#dcd6c6', '#f2efe6'], ossoFundo: ['#57495a', '#85737f', '#a59c94', '#b9b2a0'],
  alma: ['#24567a', '#3f8fc4', '#6fd3ff', '#e8fbff'], almaFundo: ['#1b3f5c', '#24567a', '#3f8fc4', '#6fd3ff'],
  carne: ['#5a2226', '#7d2a28', '#a3342a', '#d2503f'], carneFundo: ['#3a171b', '#5a2226', '#7d2a28', '#a3342a'],
  ouro: ['#7a5234', '#b8862f', '#ffd35a', '#fff1b8'], ferro: ['#57495a', '#8b8f99', '#c9ced6', '#ffffff'],
  ferrugem: ['#5c3a22', '#7a5234', '#8b8f99', '#c9ced6'], manto: ['#3a171b', '#5a2226', '#7d2a28', '#a3342a'], couro: ['#3b2517', '#5c3a22', '#7a5234', '#946642']
};
const PRETO = '#0b0609';
// altura na tela: herói e monstros comuns com cerca de 60 pontos, chefes com cerca de 75 (1/4 a mais)
const TAMANHO_DESENHO = { cinzento: 0.97, esqueleto: 0.88, espectro: 0.76, chefe: 0.71, rei: 0.655 };
function pintor(k = 1) {                        // k reduz o desenho sem engrossar nem borrar os pixels
  const L = MONSTRO_L, A = MONSTRO_A, px = new Array(L * A).fill(null);
  const em = (x, y) => x >= 0 && y >= 0 && x < L && y < A;
  const p = { px };
  // forma(x, y) diz se o ponto pertence à parte; o contorno só aparece em volta dela
  p.parte = (tom, forma, contorno = true) => {
    const dentro = [];
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let y = 0; y < A; y++) for (let x = 0; x < L; x++) if (forma((x - MONSTRO_PE_X) / k, (y - MONSTRO_PE_Y) / k)) {
      dentro[y * L + x] = true; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    if (x1 < x0) return;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2 + 0.5, ry = (y1 - y0) / 2 + 0.5;
    if (contorno) for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++)
      if (em(x, y) && !dentro[y * L + x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => em(x + a, y + b) && dentro[(y + b) * L + x + a])) px[y * L + x] = PRETO;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (dentro[y * L + x]) {
      const luz = -(x - cx) / rx * 0.45 - (y - cy) / ry * 0.75;     // luz vem de cima, à esquerda
      px[y * L + x] = TONS[tom][luz > 0.62 ? 3 : luz > -0.12 ? 2 : luz > -0.62 ? 1 : 0];
    }
  };
  p.bola = (tom, cx, cy, rx, ry = rx, c) => p.parte(tom, (x, y) => ((x - cx) / (rx + 0.3)) ** 2 + ((y - cy) / (ry + 0.3)) ** 2 <= 1, c);
  p.membro = (tom, pontos, r, c) => p.parte(tom, (x, y) => pontos.slice(1).some(([bx, by], i) => {
    const [ax, ay] = pontos[i], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(x - ax - dx * t, y - ay - dy * t) <= Math.max(r, 0.6 / k);
  }), c);
  p.poligono = (tom, v, c) => p.parte(tom, (x, y) => {
    let d = false;
    for (let i = 0, j = v.length - 1; i < v.length; j = i++)
      if ((v[i][1] > y) !== (v[j][1] > y) && x < (v[j][0] - v[i][0]) * (y - v[i][1]) / (v[j][1] - v[i][1]) + v[i][0]) d = !d;
    return d;
  }, c);
  p.ponto = (cor, x, y, l = 1, a = 1) => {
    const x0 = Math.round(Math.round(x) * k), y0 = Math.round(Math.round(y) * k);
    const larg = Math.max(1, Math.round(l * k)), alt = Math.max(1, Math.round(a * k));
    for (let j = 0; j < alt; j++) for (let i = 0; i < larg; i++) {
      const X = x0 + i + MONSTRO_PE_X, Y = y0 + j + MONSTRO_PE_Y;
      if (em(X, Y)) px[Y * L + X] = cor;
    }
  };
  // rastro do golpe: arco semitransparente que só ocupa espaço vazio
  p.rastro = (cor, cx, cy, r0, r1, a0, a1) => {
    for (let y = 0; y < A; y++) for (let x = 0; x < L; x++) {
      const dx = (x - MONSTRO_PE_X) / k - cx, dy = (y - MONSTRO_PE_Y) / k - cy, d = Math.hypot(dx, dy), g = Math.atan2(dy, dx), t = (g - a0) / (a1 - a0);
      if (t >= 0 && t <= 1 && d <= r1 && d >= r1 - (r1 - r0) * t && !px[y * L + x]) px[y * L + x] = cor + (d > r1 - 1.6 ? 'e6' : t > 0.5 ? '99' : '55');
    }
  };
  return p;
}
// passo dos quadros: d = balanço das pernas, s = corpo sobe, ataque de 1 a 4
const passoDe = q => ({ d: [0, 1, 0, -1, 0][q] || 0, s: q === 2 || q === 4 ? 1 : 0, pe: q === 2 ? 1 : q === 4 ? -1 : 0, a: q > 4 ? q - 4 : 0 });

const DESENHO_MONSTRO = {
  cinzento(p, q) {                              // bruto de cinza com brasa por dentro
    const { d, s, pe, a } = passoDe(q), i = [0, -2, -2, 4, 2][a], b = -s + [0, 0, -1, 3, 1][a];
    const perna = (x, k, sobe) => { p.membro('pedra', [[x, -9 + b], [x + k * 3, -3 - sobe]], 2.6); p.bola('pedra', x + k * 3 + 1, -1.5 - sobe, 3.4, 1.6); };
    const braco = (x, lado, frente) => {
      const m = a ? [null, [x + lado * 4 - 1, -25], [x + lado * 2, -34], [x + 9, -4], [x + 5, -6]][a] : [x + lado * 3 - d * lado * 3, -5 + b - Math.abs(d)];
      const c = a ? [null, [x + lado * 5, -18], [x + lado * 5, -25], [x + 6, -11], [x + 4, -11]][a] : [x + lado * 3, -12 + b];
      p.membro(frente ? 'cinza' : 'pedra', [[x + i, -18 + b], c, m], 2.5);
      p.bola(frente ? 'cinza' : 'pedra', m[0], m[1], 3.4, 3.1);
      p.ponto('#ff7a2f', m[0], m[1] - 1, 1, 2);
    };
    braco(8, 1, false);
    perna(4, -d, pe < 0 ? 2 : 0); perna(-4, d, pe > 0 ? 2 : 0);
    p.bola('cinza', i * 0.5, -14 + b, 9, 7.5);
    p.bola('pedra', i * 0.5 + 2, -10 + b, 4.5, 3, false);
    for (const [x, y] of [[-3, -15], [-2, -14], [-2, -13], [-1, -12], [0, -12], [1, -11], [1, -10], [4, -14], [3, -13]]) p.ponto((x + q) % 3 ? '#ff7a2f' : '#ffd35a', x + i * 0.5, y + b);
    const hx = i + 1, hy = -23 + b;
    p.poligono('cinza', [[hx - 8, hy + 5], [hx - 8, hy - 1], [hx - 5, hy - 5], [hx - 1, hy - 6], [hx + 5, hy - 5], [hx + 8, hy - 1], [hx + 8, hy + 5], [hx + 4, hy + 7], [hx - 4, hy + 7]]);
    p.membro('pedra', [[hx - 6, hy - 2], [hx - 1, hy - 1]], 0.9, false); p.membro('pedra', [[hx + 7, hy - 2], [hx + 2, hy - 1]], 0.9, false);
    p.ponto('#3d3f48', hx + 1, hy - 5, 1, 2); p.ponto('#3d3f48', hx + 2, hy - 4, 1, 2);
    p.ponto(PRETO, hx - 4, hy - 1, 4, 3); p.ponto(PRETO, hx + 2, hy - 1, 4, 3);
    p.ponto('#ff7a2f', hx - 3, hy, 2, 2); p.ponto('#ff7a2f', hx + 3, hy, 2, 2); p.ponto('#ffd35a', hx - 2, hy); p.ponto('#ffd35a', hx + 4, hy);
    if (a === 2 || a === 3) { p.ponto(PRETO, hx - 2, hy + 3, 6, 3); p.ponto('#ff7a2f', hx - 1, hy + 4, 4, 1); } else p.ponto(PRETO, hx - 2, hy + 4, 6, 1);
    braco(-8, -1, true);
    if (a === 3) for (const [x, y, l] of [[20, -2, 3], [24, -5, 2], [18, -8, 2], [22, -9, 1], [-2, -1, 2], [26, -1, 2]]) p.ponto(y % 2 ? '#8b8f99' : '#ff7a2f', x, y, l, l > 2 ? 2 : 1);
    if (a === 4) for (const [x, y] of [[22, -4], [26, -7], [19, -10]]) p.ponto('#8b8f9999', x, y, 2, 2);
  },
  esqueleto(p, q) {                             // guerreiro morto com espada enferrujada
    const { d, s, pe, a } = passoDe(q), i = [0, -2, -2, 5, 3][a], b = -s + [0, 0, -1, 1, 0][a];
    const perna = (x, k, sobe, tom) => { p.membro(tom, [[x, -10 + b], [x + k * 2 + 1, -6 - sobe], [x + k * 4, -2 - sobe]], 1.2); p.membro(tom, [[x + k * 4, -1 - sobe], [x + k * 4 + 3, -1 - sobe]], 0.9); };
    // braço de trás
    p.membro('ossoFundo', [[-5 + i, -19 + b], [-8 + i * 0.5 + d, -14 + b], [a === 3 ? -8 : -6 + d * 2, -10 + b]], 1.1);
    perna(3, -d, pe < 0 ? 2 : 0, 'ossoFundo'); perna(-3, d, pe > 0 ? 2 : 0, 'osso');
    if (a > 2) p.membro('osso', [[3, -10], [8, -6], [9, -2]], 1.2);
    p.poligono('couro', [[-5, -12 + b], [6, -12 + b], [5, -7 + b], [2, -9 + b], [0, -5 + b], [-3, -9 + b]]);
    p.bola('ossoFundo', i * 0.6, -16.5 + b, 5.5, 5);
    p.ponto(PRETO, -4 + i * 0.6, -18 + b, 9, 1); p.ponto(PRETO, -4 + i * 0.6, -16 + b, 9, 1); p.ponto(PRETO, -3 + i * 0.6, -14 + b, 7, 1);
    p.ponto('#f2efe6', i * 0.6, -21 + b, 2, 9);
    const hx = i + 1, hy = -27 + b;
    p.bola('osso', hx + 1, hy + 5, 4, 2);
    p.bola('osso', hx, hy, 6.5, 5.2);
    p.ponto(PRETO, hx - 3, hy, 3, 3); p.ponto(PRETO, hx + 2, hy, 3, 3); p.ponto('#6fd3ff', hx - 2, hy + 1, 1, 1); p.ponto('#6fd3ff', hx + 3, hy + 1, 1, 1);
    p.ponto(PRETO, hx + 1, hy + 3, 1, 1);
    for (const x of [-2, 0, 2, 4]) p.ponto(PRETO, hx + x, hy + 5, 1, 2);
    p.ponto('#85737f', hx - 3, hy - 4, 1, 2); p.ponto('#85737f', hx - 2, hy - 3, 1, 1);
    // braço da espada: [cotovelo, mão, ponta]
    const [c, m, t] = [[[9, -15 + b], [11 + d, -12 + b], [15 + d, -26 + b]], [[7, -23], [5, -29], [-8, -38]], [[8, -26], [9, -32], [3, -46]], [[13, -16], [17, -12], [31, -8]], [[10, -13], [14, -8], [27, -2]]][a];
    if (a === 3) p.rastro('#f2efe6', 6, -17, 14, 27, -1.6, 0.35);
    if (a === 4) p.rastro('#f2efe6', 6, -14, 22, 26, -0.6, 0.45);
    const ux = (t[0] - m[0]) / Math.hypot(t[0] - m[0], t[1] - m[1]), uy = (t[1] - m[1]) / Math.hypot(t[0] - m[0], t[1] - m[1]);
    p.membro('ferrugem', [m, t], 1.3);
    p.membro('couro', [[m[0] - uy * 3 + ux * 2, m[1] + ux * 3 + uy * 2], [m[0] + uy * 3 + ux * 2, m[1] - ux * 3 + uy * 2]], 0.8);
    p.membro('osso', [[5 + i, -19 + b], c, m], 1.2);
    p.bola('osso', m[0], m[1], 1.5);
  },
  espectro(p, q) {                              // alma que flutua, com cauda rasgada
    const { a } = passoDe(q), v = [0, 1, 2, 1, 0, 0, 1, 2, 1][q], i = [0, -3, -3, 6, 3][a], b = -5 - (a ? 0 : v);
    const onda = k => Math.round(Math.sin(q * Math.PI / 2 + k) * 2);
    const cauda = (tom, dx, m) => p.poligono(tom, [[dx - 8 + i * 0.3, -17 + b], [dx + 9 + i * 0.3, -17 + b], [dx + 8 + onda(0) - i * 0.4, -5 + b], [dx + 9 + onda(0) - m - i, 3 + b], [dx + 4 + onda(1) - i * 0.6, -3 + b], [dx + 1 + onda(2) - i, 5 + b], [dx - 3 + onda(1) - i * 0.6, -3 + b], [dx - 8 + onda(3) - i, 2 + b], [dx - 8 + onda(0) - i * 0.4, -6 + b]]);
    const mao = (x, y, tom, lado) => { p.bola(tom, x, y, 2.2, 2); for (const k of [-2, 0, 2]) p.membro(tom, a > 2 ? [[x + 1, y + k * 0.6], [x + 5, y + k]] : a ? [[x + k * 0.6, y - 1], [x + k, y - 5]] : [[x + k * 0.6 + lado, y + 1], [x + k + lado * 2, y + 5]], 0.6); };
    const longe = a ? [null, [11, -30], [12, -37], [21, -20], [15, -18]][a] : [14, -14 + b + onda(1) * 0.5];
    p.membro('almaFundo', [[6 + i, -18 + b], [(6 + i + longe[0]) / 2 + 2, (-16 + b + longe[1]) / 2], longe], 2); mao(longe[0], longe[1], 'almaFundo', 1);
    cauda('almaFundo', 0, 2);
    p.bola('alma', i * 0.6, -16 + b, 8, 6.5);
    const hx = i + 1, hy = -23 + b;
    p.poligono('almaFundo', [[hx - 9, hy + 6], [hx - 8, hy - 4], [hx - 3, hy - 9], [hx + 4, hy - 9], [hx + 8, hy - 3], [hx + 8, hy + 6]]);
    p.bola('alma', hx + 0.5, hy + 0.5, 6.5, 6);
    p.ponto('#0f2438', hx - 3, hy - 1, 3, 3); p.ponto('#0f2438', hx + 3, hy - 1, 3, 3); p.ponto('#ffffff', hx - 2, hy, 1, 1); p.ponto('#ffffff', hx + 4, hy, 1, 1);
    const boca = a === 2 || a === 3 ? 4 : a ? 3 : 2; p.ponto('#0f2438', hx, hy + 3, 3, boca);
    const perto = a ? [null, [-16, -29], [-16, -36], [18, -13], [12, -12]][a] : [-13, -13 + b + onda(3) * 0.5];
    p.membro('alma', [[-6 + i, -17 + b], [(-6 + i + perto[0]) / 2 - (a > 2 ? 0 : 1), (-15 + b + perto[1]) / 2], perto], 2); mao(perto[0], perto[1], 'alma', -1);
    if (a === 2) for (const [x, y] of [[-17, -45], [12, -46], [-21, -40], [17, -41]]) p.ponto('#e8fbff', x, y, 2, 2);
    if (a === 3) for (const y of [-21, -16, -11]) { p.ponto('#e8fbff', 26, y, 9, 1); p.ponto('#6fd3ffaa', 23, y + 1, 9, 1); }
    if (a === 4) for (const y of [-19, -13]) p.ponto('#6fd3ff77', 26, y, 7, 1);
    for (const [x, y] of [[-13, -4], [13, -2]]) p.ponto('#6fd3ff99', x + onda(2), y - v * 2, 1, 2);
  },
  chefe(p, q) {                                 // demônio da brasa: chifres dourados e garras
    const { d, s, pe, a } = passoDe(q), i = [0, -2, -3, 5, 3][a], b = -s + [0, 0, -2, 4, 2][a];
    const perna = (x, k, sobe) => { p.membro('carneFundo', [[x, -14 + b], [x + k * 2 + 1, -8 - sobe], [x + k * 4, -4 - sobe]], 3.6); p.bola('carneFundo', x + k * 4 + 1, -2 - sobe, 5, 2.2); for (const g of [-2, 1, 4]) p.ponto('#f2efe6', x + k * 4 + g, -1 - sobe, 1, 2); };
    const braco = (x, lado, tom) => {
      const m = a ? [null, [x + lado * 6 - 1, -37], [x + lado * 2, -46], [x + 13, -7], [x + 7, -9]][a] : [x + lado * 5 - d * lado * 4, -11 + b - Math.abs(d)];
      const c = a ? [null, [x + lado * 8, -28], [x + lado * 7, -35], [x + 9, -18], [x + 6, -19]][a] : [x + lado * 6, -20 + b];
      p.membro(tom, [[x + i, -29 + b], c, m], 3.5); p.bola(tom, m[0], m[1], 4.4, 4);
      const vira = a === 1 || a === 2 ? -1 : 1;
      for (const g of [-3, 0, 3]) p.membro('osso', [[m[0] + g, m[1] + vira * 4], [m[0] + g + (a === 3 ? 2 : 0), m[1] + vira * 6]], 0.8);
    };
    if (a === 3) { p.rastro('#ff7a2f', 6, -26, 14, 34, -1.5, 0.6); }
    braco(12, 1, 'carneFundo');
    perna(6, -d, pe < 0 ? 3 : 0); perna(-6, d, pe > 0 ? 3 : 0);
    p.bola('carne', i * 0.5, -23 + b, 13, 11);
    p.bola('carneFundo', i * 0.5 + 1, -20 + b, 7.5, 6, false);
    for (const [x, y, l] of [[-4, -26, 3], [-2, -25, 3], [0, -24, 3], [2, -25, 3], [4, -26, 3], [0, -23, 2], [1, -22, 2], [-3, -20, 4], [0, -19, 3], [3, -20, 4], [1, -18, 1]]) p.ponto((x + q) % 3 ? '#ff7a2f' : '#ffd35a', i * 0.5 + x, y + b, l, 1);
    p.poligono('couro', [[-10, -14 + b], [11, -14 + b], [8, -8 + b], [4, -11 + b], [1, -5 + b], [-3, -11 + b], [-7, -8 + b]]);
    p.ponto('#ffd35a', -1, -13 + b, 4, 2);
    const hx = i + 1, hy = -37 + b;
    for (const l of [-1, 1]) p.poligono('ouro', [[hx + l * 6, hy - 4], [hx + l * 13, hy - 6], [hx + l * 14, hy - 15], [hx + l * 17, hy - 7], [hx + l * 14, hy], [hx + l * 7, hy + 2]]);
    p.bola('carne', hx, hy, 9.5, 8);
    p.membro('carneFundo', [[hx - 6, hy - 4], [hx - 1, hy - 1]], 1, false); p.membro('carneFundo', [[hx + 8, hy - 4], [hx + 3, hy - 1]], 1, false);
    p.ponto(PRETO, hx - 6, hy - 2, 5, 3); p.ponto(PRETO, hx + 3, hy - 2, 5, 3); p.ponto('#ffd35a', hx - 5, hy - 1, 3, 2); p.ponto('#ffd35a', hx + 4, hy - 1, 3, 2); p.ponto('#ff7a2f', hx - 5, hy, 3, 1); p.ponto('#ff7a2f', hx + 4, hy, 3, 1);
    const boca = a === 2 || a === 3 ? 6 : 4;
    p.ponto(PRETO, hx - 5, hy + 3, 12, boca); p.ponto('#ff7a2f', hx - 3, hy + 5, 8, boca - 3); for (const x of [-4, -1, 2, 5]) { p.ponto('#f2efe6', hx + x, hy + 3, 1, 2); p.ponto('#f2efe6', hx + x, hy + 2 + boca, 1, 1); }
    braco(-12, -1, 'carne');
    if (a === 3) for (const [x, y] of [[30, -3], [34, -7], [27, -1], [20, -1], [5, -1], [33, -14]]) p.ponto(x % 2 ? '#ffd35a' : '#ff7a2f', x, y, 2, 2);
    if (a === 4) for (const [x, y] of [[30, -8], [34, -13], [25, -5]]) p.ponto('#ff7a2faa', x, y, 2, 2);
  },
  rei(p, q) {                                   // rei das Criptas: coroa, manto e espadão
    const { d, s, pe, a } = passoDe(q), i = [0, -2, -3, 5, 3][a], b = -s + [0, 0, -1, 2, 1][a];
    p.poligono('manto', [[-12 + i, -33 + b], [12 + i, -33 + b], [14 - d, -10], [13 - d * 2 - i, -2], [8 - d * 2 - i, -5], [2 - d * 2 - i, -1], [-6 - d * 2 - i, -4], [-13 - d * 2 - i, -1], [-15 - d - i * 0.6, -12]]);
    const perna = (x, k, sobe, tom) => { p.membro(tom, [[x, -14 + b], [x + k * 2 + 1, -8 - sobe], [x + k * 4, -3 - sobe]], 1.9); p.bola('ouro', x + k * 4 + 1, -1.5 - sobe, 3.6, 1.6); };
    p.membro('ossoFundo', [[-9 + i, -30 + b], [-14 + i * 0.5 + d, -22 + b], [-11 + d * 2, -15 + b]], 1.8); p.bola('ossoFundo', -11 + d * 2, -14 + b, 2.4);
    perna(5, -d, pe < 0 ? 3 : 0, 'ossoFundo'); perna(-5, d, pe > 0 ? 3 : 0, 'osso');
    p.bola('ossoFundo', i * 0.6, -25 + b, 8.5, 8);
    for (const y of [-28, -25, -22]) p.ponto(PRETO, -7 + i * 0.6, y + b, 15, 1);
    p.ponto('#f2efe6', i * 0.6, -32 + b, 2, 14);
    p.poligono('manto', [[-8, -18 + b], [9, -18 + b], [6, -10 + b], [1, -6 + b], [-5, -10 + b]]); p.membro('ouro', [[-7, -18 + b], [8, -18 + b]], 1.2); p.ponto('#6fd3ff', 0, -19 + b, 2, 2);
    for (const l of [-1, 1]) p.bola('ouro', l * 10 + i, -32 + b, 4.5, 3.2);
    const hx = i + 1, hy = -41 + b;
    p.bola('osso', hx + 1, hy + 7, 5.5, 2.8); p.bola('osso', hx, hy, 8.5, 7);
    p.ponto(PRETO, hx - 5, hy, 4, 4); p.ponto(PRETO, hx + 3, hy, 4, 4); p.ponto('#6fd3ff', hx - 4, hy + 1, 3, 2); p.ponto('#6fd3ff', hx + 4, hy + 1, 3, 2);
    p.ponto(PRETO, hx + 1, hy + 4, 1, 2); for (const x of [-3, -1, 1, 3, 5]) p.ponto(PRETO, hx + x, hy + 7, 1, 2);
    p.poligono('ouro', [[hx - 9, hy - 3], [hx - 10, hy - 12], [hx - 6, hy - 8], [hx - 4, hy - 14], [hx, hy - 8], [hx + 1, hy - 15], [hx + 3, hy - 8], [hx + 6, hy - 14], [hx + 7, hy - 8], [hx + 11, hy - 12], [hx + 10, hy - 3]]);
    p.ponto('#d2503f', hx - 5, hy - 6, 2, 2); p.ponto('#6fd3ff', hx, hy - 6, 2, 2); p.ponto('#d2503f', hx + 5, hy - 6, 2, 2);
    const [c, m, t] = [[[16, -24 + b], [17 + d, -17 + b], [22 + d, -44 + b]], [[13, -36], [8, -43], [-14, -54]], [[14, -38], [13, -46], [-8, -54]], [[18, -25], [21, -18], [36, -3]], [[16, -21], [18, -13], [35, -2]]][a];
    if (a === 3) p.rastro('#6fd3ff', 8, -24, 14, 31, -1.6, 0.55);
    if (a === 4) p.rastro('#6fd3ff', 8, -20, 26, 30, -0.5, 0.55);
    const n = Math.hypot(t[0] - m[0], t[1] - m[1]), ux = (t[0] - m[0]) / n, uy = (t[1] - m[1]) / n;
    p.membro('ferro', [m, t], 2.1); p.membro('alma', [[m[0] + ux * 6, m[1] + uy * 6], [t[0] - ux * 5, t[1] - uy * 5]], 0.6, false);
    p.membro('ouro', [[m[0] - uy * 5 + ux * 3, m[1] + ux * 5 + uy * 3], [m[0] + uy * 5 + ux * 3, m[1] - ux * 5 + uy * 3]], 1.2);
    p.membro('osso', [[10 + i, -30 + b], c, m], 1.9); p.bola('osso', m[0], m[1], 2.6);
  }
};
function pixelsDoMonstro(nome, q) { const p = pintor(TAMANHO_DESENHO[nome]); DESENHO_MONSTRO[nome](p, q); return p.px; }
if (typeof module !== 'undefined') module.exports = { pixelsDoMonstro, DESENHO_MONSTRO, MONSTRO_L, MONSTRO_A, MONSTRO_PE_X, MONSTRO_PE_Y };
const folhasMonstro = {}, geladosMonstro = {};      // cada quadro é desenhado uma vez só
function quadroMonstro(nome, q, gelo) {
  const guarda = gelo ? geladosMonstro : folhasMonstro, chave = nome + q;
  if (!guarda[chave]) {
    const c = document.createElement('canvas');
    c.width = MONSTRO_L; c.height = MONSTRO_A;
    const g = c.getContext('2d');
    pixelsDoMonstro(nome, q).forEach((cor, i) => { if (cor) { g.fillStyle = cor; g.fillRect(i % MONSTRO_L, Math.floor(i / MONSTRO_L), 1, 1); } });
    if (gelo) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(120, 200, 255, .6)'; g.fillRect(0, 0, c.width, c.height); }
    guarda[chave] = c;
  }
  return guarda[chave];
}
// Cinzento e Demônio da Brasa: desenhos em imagem, 1 ponto da imagem = 1 ponto do jogo.
// linhas: 0 = andando (8 quadros), 1 = parado (4), 2 = atacando (5: puxa, ergue, bate, bate com menos fogo, volta)
const GOLPE_RAPIDO = [[0, 70], [1, 150], [2, 240], [3, 310], [4, 430]];           // [quadro, até que ms]
const FOLHA_MONSTRO = {
  cinzento: { l: 146, a: 116, peX: 68, peY: 111, passo: 95, golpe: GOLPE_RAPIDO },
  chefe: { l: 146, a: 116, peX: 68, peY: 111, passo: 105, golpe: GOLPE_RAPIDO, sombra: [37, 9], gelo: 102 },
  forjador: { l: 208, a: 188, peX: 96, peY: 181, passo: 135, golpe: [[0, 90], [1, 190], [2, 330], [3, 470], [4, 640]], sombra: [62, 15], gelo: 170, puxa: 350,
    poses: { brasas: [3, 0, 500], ferro: [3, 0, 450], onda: [3, 4, 700], correntes: [3, 4, 600], elos: [3, 4, 400], fornalha: [4, 0, 1500] } }
};
// poses: [linha, coluna, ms da primeira pose]. As 4 poses são: puxa, segura até o golpe sair, solta e volta. Sem pose própria, usa a martelada
const SOLTA = [[2, 330], [3, 700]];
for (const nome in FOLHA_MONSTRO) { const i = new Image(); i.src = 'monstro-' + nome + '.png'; FOLHA_MONSTRO[nome].imagem = i; }
function quadroDaFolha(nome, linha, coluna, gelo) {
  const f = FOLHA_MONSTRO[nome], guarda = gelo ? geladosMonstro : folhasMonstro, chave = nome + '-' + linha + '-' + coluna;
  if (!guarda[chave]) {
    const c = document.createElement('canvas');
    c.width = f.l; c.height = f.a;
    const g = c.getContext('2d');
    g.drawImage(f.imagem, coluna * f.l, linha * f.a, f.l, f.a, 0, 0, f.l, f.a);
    if (gelo) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(120, 200, 255, .6)'; g.fillRect(0, 0, f.l, f.a); }
    guarda[chave] = c;
  }
  return guarda[chave];
}
const ATAQUE_MONSTRO = [[5, 70], [6, 140], [7, 290], [8, 430]];    // [quadro, até que ms]
const memoriaMonstros = new Map();              // só guarda o lado e o tempo; a posição é sempre a do servidor
const animadoSemMonstros = animado;
animado = (chave, nome, x, y, mx, my, escala = 3, bote = null) => {
  if (!DESENHO_MONSTRO[nome]) return animadoSemMonstros(chave, nome, x, y, mx, my, escala, bote);
  const agora = performance.now(), m = monstros.find((o, n) => 'm' + (o.id ?? n) === chave) || {};
  let p = memoriaMonstros.get(chave);
  if (!p || agora - p.visto > 1000) p = { x: mx, y: my, ate: 0, lado: 1, atq: -1e9, tinha: false, preparo: false };
  memoriaMonstros.set(chave, p);
  p.visto = agora;
  if (Math.hypot(mx - p.x, my - p.y) > 0.3) {
    p.ate = agora + 150;
    if (Math.abs(mx - p.x) > 0.3) p.lado = mx < p.x ? -1 : 1;
    p.x = mx; p.y = my;
  }
  if (bote && !p.tinha) { p.atq = agora; if (Math.abs(bote.x) > 0.1) p.atqLado = bote.x < 0 ? -1 : 1; else p.atqLado = p.lado; }
  p.tinha = !!bote;
  const preparo = !!(m.chefe && m.perigos);     // chefe preparando a área: segura o golpe no alto
  const folha = FOLHA_MONSTRO[nome];
  const mirando = !!(folha && folha.poses && m.mira && !preparo), poses = folha && folha.poses;
  if (preparo && !p.preparo || mirando && !p.mirando) p.desde = agora;
  if (poses && preparo) p.golpe = m.perigos[0].golpe;
  if (mirando) { p.golpe = 'ferro'; if (Math.abs(m.mira.x - mx) > 4) p.lado = m.mira.x < mx ? -1 : 1; }
  if (poses && poses[p.golpe] && (p.preparo && !preparo || p.mirando && !mirando && !preparo)) { p.solta = agora; p.pose = poses[p.golpe]; }
  p.mirando = mirando;
  if (p.preparo && !preparo && !(poses && poses[p.golpe])) { p.atq = agora - (folha ? folha.golpe[1][1] : 140); p.atqLado = p.lado; }
  p.preparo = preparo;
  const t = agora - p.atq, golpe = ATAQUE_MONSTRO.find(a => t < a[1]);
  let q = 0;
  if (m.gelado) q = 0;
  else if (golpe) { q = golpe[0]; p.lado = p.atqLado; }
  else if (preparo) q = 6;
  else if (agora < p.ate || nome === 'espectro') q = 1 + Math.floor((agora + (m.id || 0) * 97) / 140) % 4;
  const pe = Math.round(y + IMAGENS[nome].height * escala / 2);      // os pés ficam onde sempre ficaram
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(x), pe);
  ctx.fillStyle = 'rgba(0, 0, 0, .28)';
  ctx.beginPath(); ctx.ellipse(0, 0, ...((folha && folha.sombra) || (m.chefe ? [27, 7] : [19, 5])), 0, 0, 7); ctx.fill();
  if (folha && folha.imagem.complete && folha.imagem.naturalWidth) {
    const passo = agora + (m.id || 0) * 97, bate = folha.golpe.find(a => t < a[1]);
    let linha = 1, coluna = Math.floor(passo / 260) % 4;
    const pose = poses && (preparo || mirando) && poses[p.golpe], solta = p.solta && SOLTA.find(a => agora - p.solta < a[1]);
    if (m.gelado) coluna = 0;
    else if (pose) { linha = pose[0]; coluna = pose[1] + (agora - p.desde < pose[2] ? 0 : 1); }
    else if (solta && !preparo) { linha = p.pose[0]; coluna = p.pose[1] + solta[0]; }
    else if (bate) { linha = 2; coluna = bate[0]; }
    else if (preparo) { linha = 2; coluna = agora - p.desde < (folha.puxa || 0) ? 0 : 1; }
    else if (agora < p.ate) { linha = 0; coluna = Math.floor(passo / folha.passo) % 8; }
    ctx.scale(p.lado, 1);
    ctx.drawImage(quadroDaFolha(nome, linha, coluna, m.gelado), -folha.peX, -folha.peY);
  } else {                                        // os outros monstros (e estes dois enquanto a imagem não chega)
    ctx.scale(p.lado * 2, 2);
    ctx.drawImage(quadroMonstro(nome, q, m.gelado), -MONSTRO_PE_X, -MONSTRO_PE_Y);
  }
  ctx.restore();
  if (m.gelado) { const l = (folha && folha.gelo) || (m.chefe ? 78 : 58); ctx.imageSmoothingEnabled = false; ctx.drawImage(ESTACAS, Math.round(x - l / 2), Math.round(pe - l * 0.42), l, l / 2); }
};
