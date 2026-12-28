// visual em pixel art: substitui desenhos simples por versões com mais detalhe e sombra
Object.assign(CORES, { 1: '#5f636e', h: '#d2503f', e: '#b9b2a0', j: '#3f8fc4', t: '#b8862f' });

function telaPequena(largura, altura, desenho) {
  const c = document.createElement('canvas');
  c.width = largura; c.height = altura;
  const g = c.getContext('2d');
  const r = (cor, x, y, l, a) => { g.fillStyle = CORES[cor] || cor; g.fillRect(x, y, l, a); };
  r.bloco = (x, y, l, a, cor = 'p') => { r('k', x - 1, y - 1, l + 2, a + 2); r(cor, x, y, l, a); };
  r.bola = (cor, cx, cy, raio) => {
    for (let y = -raio; y <= raio; y++) { const m = Math.round(Math.sqrt(raio * raio - y * y)); r(cor, cx - m, cy + y, m * 2 + 1, 1); }
  };
  r.imagem = img => g.drawImage(img, 0, 0);
  desenho(r);
  return c;
}

// ---------- monstros (metade do desenho; a outra é o espelho) ----------
const espelhado = metade => metade.map(l => l + [...l].reverse().join(''));
const MONSTROS_NOVOS = {
  cinzento: ['.....kkk', '...kkccc', '..kccngg', '..kngggg', '.kgkkggg', '.kgkookg', '.kg1kkgg', 'kkgggg1o', 'kgkgg1kk', 'kgkg1gko', 'kgk1ggg1', 'kk.kg11g', '...kgg1k', '..kg1gk.', '..kkkkk.'],
  chefe: ['y........', 'yy.......', '.yy...kkk', '.tyy.kddd', '..ttkdrhh', '...kdrrhh', '..kdkkrrr', '..kdrookr', '..kdrroyr', '.kkdrkwkw', 'kddkdkkkk', 'kdrdkdwkw', 'kdkkddroo', 'kk.kddrrd', '...kddkkk', '..kddk...', '..kkkk...'],
  esqueleto: ['.....kkk', '...kkwww', '..kwwwww', '..kwkkww', '..kwkzkw', '..kewwwk', '...kewkw', '....kkkk', '..kkwkww', '.kwkwwkk', '.kwkkwww', '.kk.kkkw', '...kwekk', '...kek..', '..kkkk..'],
  espectro: ['.....kkk', '...kkzzz', '..kzzzzw', '..kzjjzz', '.kzjkkjz', '.kzjkwjz', '.kzzjjzz', 'kzzzzzkk', 'kjzzzzkj', 'kjkzzzzz', '.k.kjzzz', '...kjzjz', '..kjkjzj', '..k..kjk', '......k.'],
  rei: ['..y...y..', '..yy..yy.', '..yyyyyyy', '..tyryyhy', '..kkkkkkk', '.kwwwwwww', '.kwkkkwww', '.kwkzkwwk', '..kekkwkk', '...kwkwkw', '.ddkkkkkk', 'ddhdkwwwy', 'dhhdwkyyz', 'ddhdkwwwy', 'dkddtkkkt', 'kk.dd..dd', '...kk..kk']
};
for (const [nome, metade] of Object.entries(MONSTROS_NOVOS)) {
  const linhas = espelhado(metade);
  IMAGENS[nome] = telaPequena(linhas[0].length, linhas.length, r =>
    linhas.forEach((linha, y) => [...linha].forEach((letra, x) => { if (CORES[letra]) r(letra, x, y, 1, 1); })));
}

// ---------- pedras, muro, mato ----------
IMAGENS.pedra = telaPequena(16, 14, r => {
  r('#1d171a', 1, 11, 15, 2);                                   // sombra
  r.bola('k', 7, 7, 6); r.bola('q', 7, 7, 5); r.bola('p', 6, 6, 3); r('n', 4, 4, 4, 1); r('n', 3, 5, 2, 2);
  r.bola('k', 13, 10, 2); r.bola('p', 13, 10, 1);
  r('k', 8, 6, 1, 3); r('k', 9, 9, 2, 1); r('a', 2, 10, 4, 2); r('a', 3, 9, 2, 1);
});
IMAGENS.tufo = telaPequena(10, 7, r => {
  for (const [x, y] of [[1, 3], [3, 1], [5, 2], [7, 0], [8, 3]]) r('a', x, y, 1, 6 - y);
  r('#728255', 3, 1, 1, 2); r('#728255', 7, 0, 1, 2); r('#3f4a2f', 1, 6, 8, 1);
});

// ---------- enfeites do chão ----------
const enfeite = (l, a, f) => telaPequena(l, a, f);
const ENFEITES = [
  enfeite(8, 5, r => { r('q', 1, 2, 3, 2); r('p', 1, 2, 2, 1); r('q', 5, 1, 2, 2); r('q', 6, 4, 2, 1); }),           // pedrinhas
  enfeite(8, 7, r => { r('a', 2, 3, 1, 4); r('a', 5, 2, 1, 5); r('v', 1, 1, 3, 3); r('w', 2, 2, 1, 1); r('v', 4, 0, 3, 3); r('y', 5, 1, 1, 1); }), // flores
  enfeite(10, 8, r => { r('#1d171a', 1, 1, 1, 3); r('#1d171a', 2, 3, 3, 1); r('#1d171a', 4, 4, 1, 3); r('#1d171a', 5, 6, 4, 1); })                 // rachadura
];

// ---------- árvores (maiores que o quadrado; só o tronco bloqueia) ----------
const galho = (r, x, y, dx, n) => { for (let i = 0; i < n; i++) { r('k', x + dx * i - 1, y - i - 1, 4, 3); } for (let i = 0; i < n; i++) r('b', x + dx * i, y - i, 2, 2); };
const arvoreViva = telaPequena(26, 32, r => {
  r('#1d171a', 5, 28, 17, 3);
  r.bloco(11, 17, 4, 12, 'b'); r('m', 12, 17, 1, 12); r.bloco(9, 28, 8, 2, 'b');
  for (const [x, y, raio] of [[13, 8, 8], [7, 14, 6], [19, 14, 6], [13, 15, 7]]) r.bola('k', x, y, raio);
  for (const [x, y, raio] of [[13, 8, 7], [7, 14, 5], [19, 14, 5], [13, 15, 6]]) r.bola('#3f4d31', x, y, raio);
  for (const [x, y, raio] of [[12, 7, 5], [6, 13, 3], [18, 12, 3], [11, 14, 3]]) r.bola('a', x, y, raio);
  for (const [x, y] of [[9, 4], [13, 3], [6, 11], [17, 10], [11, 12], [8, 6], [20, 13]]) r('#728255', x, y, 2, 1);
});
const arvoreSeca = telaPequena(26, 32, r => {
  r('#141f21', 6, 28, 15, 3);
  galho(r, 11, 19, -1, 9); galho(r, 13, 15, 1, 10); galho(r, 11, 12, -1, 6); galho(r, 6, 15, 0, 6); galho(r, 20, 9, 0, 5); galho(r, 12, 9, 0, 8);
  r.bloco(11, 9, 4, 20, 'b'); r('m', 12, 9, 1, 20); r.bloco(9, 28, 8, 2, 'b'); r('k', 12, 21, 2, 3);
});
desenharArvores = (camX, camY) => {
  if (masmorra) return;
  ctx.imageSmoothingEnabled = false;
  const l0 = Math.floor(camY / BLOCO) - 1, c0 = Math.floor(camX / BLOCO) - 1;
  const l1 = Math.ceil((camY + tela.height) / BLOCO) + 2, c1 = Math.ceil((camX + tela.width) / BLOCO) + 1;
  for (let l = l0; l <= l1; l++) for (let c = c0; c <= c1; c++) {
    if (l < 1 || c < 1 || l >= TAMANHO - 1 || c >= TAMANHO - 1 || naCripta(c, l) || temPedra(c, l)) continue;
    const sorte = ((Math.imul(c, 73856093) ^ Math.imul(l, 19349663)) >>> 3) % 19;   // espalha sem formar fileiras
    if (sorte < ENFEITES.length && !(mapa && sorte === 1) && !Object.values(BASES).some(b => Math.hypot(c * BLOCO + 24 - b.x, l * BLOCO + 24 - b.y) < 140)) {
      const e = ENFEITES[sorte];
      ctx.drawImage(e, c * BLOCO + 6 + (c * 7) % 14 - camX, l * BLOCO + 8 + (l * 5) % 16 - camY, e.width * 3, e.height * 3);
    }
  }
  const arvore = mapa ? arvoreSeca : arvoreViva;
  for (let l = l0; l <= l1; l++) for (let c = c0; c <= c1; c++)        // de cima para baixo, para se sobreporem certo
    if (temArvore(c, l)) ctx.drawImage(arvore, c * BLOCO - 15 - camX, l * BLOCO - 50 - camY, 78, 96);
};

// ---------- bases: portaria de pedra com a cor da nação e tenda do mercador ----------
function portaria(cor, clara) {                // 44 x 52; o vão do portal fica no meio
  return telaPequena(44, 52, r => {
    r('#1d171a', 2, 49, 40, 3);
    for (const x of [3, 31]) {                   // torres
      r.bloco(x, 12, 10, 38, 'p');
      for (let y = 15; y < 50; y += 5) { r('q', x, y, 10, 1); r('q', x + (y % 10 ? 3 : 6), y - 4, 1, 4); }
      r('n', x, 12, 2, 38);
      r.bloco(x - 1, 9, 12, 3, 'n');
      for (const dx of [0, 4, 8]) r.bloco(x + dx - 1, 5, 3, 3, 'p');
      r.bloco(x + 2, 19, 6, 14, cor); r(clara, x + 4, 22, 2, 6); r(clara, x + 3, 24, 4, 2); r('k', x + 4, 32, 2, 2);
    }
    for (let i = 0; i < 9; i++) { r('k', 21 - i, 4 + i, 2 + i * 2, 1); r('p', 22 - i, 5 + i, i * 2, 1); r('n', 21 - i, 5 + i, 1, 1); r('n', 22 + i, 5 + i, 1, 1); }
    r.bloco(13, 13, 18, 4, 'q');
    r.bloco(19, 7, 6, 6, cor); r(clara, 21, 9, 2, 2);
    for (const x of [13, 29]) { r.bloco(x, 18, 2, 30, 'n'); }
    r.bloco(10, 49, 24, 2, 'q');
  });
}
const PORTARIAS = { brasa: portaria('r', 'y'), pacto: portaria('v', 'w') };
const TENDA = telaPequena(30, 22, r => {
  r('#1d171a', 2, 19, 26, 3);
  r('b', 4, 8, 2, 13); r('b', 24, 8, 2, 13);
  for (let i = 0; i < 8; i++) {                // toldo listrado
    const x = 14 - i * 2, l = 2 + i * 4;
    r('k', x - 1, i, l + 2, 1);
    for (let j = 0; j < l; j++) r(Math.floor((x + j) / 4) % 2 ? 'r' : 'w', x + j, i, 1, 1);
  }
  for (let x = 0; x < 30; x += 4) { r('r', x, 8, 3, 2); r('k', x, 10, 3, 1); }
  r.bloco(3, 16, 24, 4, 'm'); r('b', 3, 18, 24, 1);
  r.bloco(1, 14, 5, 6, 'b'); r('t', 1, 16, 5, 1); r.bloco(25, 15, 4, 5, 'b'); r('y', 26, 16, 2, 1);
  r('h', 9, 14, 2, 2); r('z', 13, 14, 2, 2); r('a', 18, 14, 2, 2);
});
// portaria e tenda são cenário: ficam atrás de quem passa na frente
IMAGENS.arco = IMAGENS.barraca = telaPequena(1, 1, () => {});
const arvoresSemBases = desenharArvores;
desenharArvores = (camX, camY) => {
  arvoresSemBases(camX, camY);
  if (masmorra || !online) return;
  ctx.imageSmoothingEnabled = false;
  for (const [lado, b] of Object.entries(BASES)) {
    ctx.drawImage(PORTARIAS[lado], b.x - camX - 66, b.y - camY - 80 - 78, 132, 156);
    ctx.drawImage(TENDA, b.x - camX - 45, b.y - camY + 66 - 33, 90, 66);
  }
};

// ---------- heróis: um visual para cada nação ----------
// Cada herói é montado por peças num quadro de 32x32, olhando para a direita.
// Para mudar as cores de uma nação, edite as linhas abaixo.
const CORES_HEROI = {
  brasa: { metal: '#e0a93a', luz: '#ffe28a', sombra: '#9a6a1f', pano: '#b8322a', panoLuz: '#e25743', panoSombra: '#7a1f22', brilho: '#ff9a2f', olho: '#241418', barba: '#f4f1e8', barbaSombra: '#bdb6a8' },
  pacto: { metal: '#7d8296', luz: '#c3c8da', sombra: '#484c60', pano: '#7a4bc4', panoLuz: '#a67cec', panoSombra: '#46296f', brilho: '#6fe3ff', olho: '#241418', barba: '#d9d4ea', barbaSombra: '#9890b4' }
};
function herói(desenho) {                       // desenha as peças e passa um contorno escuro em volta
  const miolo = document.createElement('canvas');
  miolo.width = miolo.height = 32;
  const g = miolo.getContext('2d');
  const r = (cor, x, y, l = 1, a = 1) => { g.fillStyle = cor; g.fillRect(x, y, l, a); };
  r.linhas = (cor, y, lista) => lista.forEach(([x, l], i) => r(cor, x, y + i, l, 1));   // forma linha por linha
  desenho(r);
  const dados = g.getImageData(0, 0, 32, 32).data;
  const cheio = (x, y) => x >= 0 && x < 32 && y >= 0 && y < 32 && dados[(y * 32 + x) * 4 + 3] > 0;
  return telaPequena(32, 32, f => {
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++)
      if (!cheio(x, y) && (cheio(x - 1, y) || cheio(x + 1, y) || cheio(x, y - 1) || cheio(x, y + 1))) f('#0b0609', x, y, 1, 1);
    f.imagem(miolo);
  });
}
const PELE = '#efc39a', PELE_SOMBRA = '#c4906c', COURO = '#6b4226', COURO_LUZ = '#96623a';

function guerreiro(c, lado) {
  return herói(r => {
    // capa
    r.linhas(c.pano, 13, [[7, 6], [6, 6], [6, 5], [5, 6], [5, 6], [5, 5], [4, 6], [4, 6], [4, 6], [4, 5], [4, 5], [5, 3]]);
    r(c.panoSombra, 5, 19, 2, 6); r(c.panoSombra, 8, 17, 1, 7);
    // pernas e botas
    for (const x of [11, 17]) { r(c.sombra, x, 24, 4, 3); r(c.metal, x + 1, 24, 2, 2); r(COURO, x, 27, 4, 3); r(COURO_LUZ, x + 1, 27, 2, 1); r(COURO, x + 4, 28, 1, 2); }
    // peitoral largo
    r(c.metal, 10, 14, 12, 8); r(c.luz, 11, 15, 2, 5); r(c.sombra, 19, 15, 3, 7);
    r(c.pano, 14, 16, 4, 8); r(c.panoLuz, 14, 16, 1, 8); r(c.luz, 15, 17, 2, 3);        // tabardo
    r(COURO, 10, 21, 12, 2); r(c.luz, 15, 21, 2, 2);                                    // cinto
    r(c.metal, 11, 23, 3, 1); r(c.metal, 18, 23, 3, 1);
    // ombreiras
    for (const x of [7, 19]) { r(c.metal, x + 1, 13, 4, 1); r(c.metal, x, 14, 6, 3); r(c.luz, x + 1, 14, 3, 1); r(c.sombra, x, 16, 6, 1); }
    // elmo com o rosto à mostra
    r(c.metal, 12, 4, 8, 1); r(c.metal, 11, 5, 10, 4); r(c.luz, 12, 5, 3, 2); r(c.sombra, 18, 5, 3, 4);
    r(PELE, 13, 9, 7, 3); r(c.metal, 11, 9, 2, 4); r(c.metal, 20, 9, 1, 4);
    r(c.olho, 15, 10); r(c.olho, 18, 10); r(c.metal, 16, 9, 1, 2);                      // olhos e proteção do nariz
    r(COURO, 13, 12, 7, 2); r(COURO_LUZ, 15, 12, 3, 1);                                 // barba
    r(c.sombra, 11, 8, 10, 1);
    if (lado === 'brasa') { r.linhas(c.pano, 0, [[11, 4], [10, 9], [10, 11], [9, 4]]); r(c.panoLuz, 12, 1, 6, 1); r(c.panoSombra, 9, 4, 2, 3); }   // penacho
    else for (const [x, d] of [[10, -1], [21, 1]]) { r('#ece6d6', x, 6, 1, 2); r('#ece6d6', x + d, 4, 1, 3); r('#ece6d6', x + d * 2, 2, 1, 3); r('#b9b2a0', x, 7); }   // chifres
    // espada grande
    r('#dfe6f2', 26, 3, 3, 16); r('#ffffff', 26, 3, 1, 16); r('#9aa3b5', 28, 4, 1, 15); r('#dfe6f2', 27, 2, 1, 1);
    r(c.luz, 24, 19, 7, 2); r(c.sombra, 24, 20, 7, 1); r(COURO, 26, 21, 3, 3); r(c.luz, 26, 24, 3, 2);
    r(c.metal, 22, 18, 4, 2); r(PELE, 25, 21, 2, 2);                                    // braço e mão
    // escudo com o símbolo da nação
    r.linhas(c.luz, 15, [[3, 10], [3, 10], [3, 10], [3, 10], [3, 10], [3, 10], [3, 10], [4, 8], [4, 8], [5, 6], [6, 4], [7, 2]]);
    r.linhas(c.pano, 16, [[4, 8], [4, 8], [4, 8], [4, 8], [4, 8], [4, 8], [5, 6], [5, 6], [6, 4], [7, 2]]);
    r(c.panoSombra, 9, 16, 3, 6);
    if (lado === 'brasa') { r(c.brilho, 7, 17, 2, 2); r(c.brilho, 6, 19, 4, 4); r('#ffe28a', 7, 20, 2, 3); }          // chama
    else { r('#efeaff', 6, 17, 4, 4); r('#efeaff', 7, 21, 2, 2); r(c.panoSombra, 6, 18, 1, 2); r(c.panoSombra, 9, 18, 1, 2); }   // caveira
  });
}
function mago(c) {
  return herói(r => {
    // manto longo que abre embaixo
    r.linhas(c.pano, 15, [[10, 11], [9, 13], [9, 13], [10, 11], [10, 11], [10, 11], [9, 13], [9, 13], [8, 15], [8, 15], [7, 17], [7, 17], [7, 17], [6, 19]]);
    r(c.panoSombra, 9, 22, 3, 6); r(c.panoSombra, 19, 17, 3, 11); r(c.panoLuz, 12, 22, 1, 6);
    r(c.luz, 6, 28, 19, 1); r(c.metal, 15, 23, 2, 5);                                    // barras douradas/prateadas
    r(COURO, 10, 21, 11, 2); r(c.brilho, 15, 21, 2, 2);                                  // cinto com pedra
    r(COURO_LUZ, 10, 29, 4, 1); r(COURO_LUZ, 18, 29, 4, 1);
    // mangas largas
    r.linhas(c.panoLuz, 15, [[8, 4], [7, 5], [6, 5], [6, 5], [5, 5]]); r(c.metal, 5, 19, 5, 1); r(PELE, 6, 20, 2, 2);
    r.linhas(c.panoLuz, 16, [[20, 4], [20, 6], [21, 5], [22, 4]]);
    // rosto, sobrancelhas e barba comprida
    r(PELE, 12, 10, 9, 4); r(PELE_SOMBRA, 12, 10, 9, 1); r(c.olho, 15, 11); r(c.olho, 18, 11); r(PELE_SOMBRA, 17, 12, 1, 2);
    r.linhas(c.barba, 13, [[11, 4], [11, 11], [11, 11], [12, 9], [12, 9], [13, 7], [13, 6], [14, 4], [15, 2]]);
    r(c.barba, 19, 13, 3, 1); r(c.barbaSombra, 12, 15, 1, 3); r(c.barbaSombra, 18, 16, 2, 3); r(c.barbaSombra, 15, 18, 1, 2);
    r(c.barbaSombra, 16, 14, 3, 1);
    // chapéu pontudo de aba larga
    r.linhas(c.pano, 0, [[8, 2], [8, 4], [9, 5], [11, 5], [11, 7], [11, 8], [10, 10], [10, 11]]);
    r(c.panoLuz, 13, 3, 1, 5); r(c.panoSombra, 18, 5, 2, 3);
    r(c.luz, 10, 7, 11, 2); r(c.brilho, 17, 7, 2, 2);                                    // fita
    r(c.pano, 6, 9, 20, 2); r(c.panoLuz, 6, 9, 20, 1); r(c.panoSombra, 7, 10, 18, 1);    // aba
    // cajado com orbe
    r(COURO, 26, 8, 2, 22); r(COURO_LUZ, 26, 8, 1, 22);
    r(c.luz, 24, 6, 1, 3); r(c.luz, 29, 6, 1, 3); r(c.luz, 25, 8, 4, 1);
    r(c.brilho, 25, 2, 4, 6); r(c.brilho, 24, 3, 6, 4); r('#ffffff', 25, 3, 2, 2);
    r(PELE, 25, 19, 4, 3); r(PELE_SOMBRA, 25, 21, 4, 1);
  });
}
const HEROIS = {};
for (const [lado, cores] of Object.entries(CORES_HEROI)) HEROIS[lado] = { guerreiro: guerreiro(cores, lado), mago: mago(cores) };

function pintarRetratos() {                     // a escolha de classe mostra o herói da sua nação
  if (!HEROIS[nacao]) return;
  for (const nome of ['guerreiro', 'mago']) {
    const c = document.querySelector(`canvas[data-arte="retrato_${nome}"]`);
    c.width = c.height = 32;
    c.getContext('2d').drawImage(HEROIS[nacao][nome], 0, 0);
  }
}
const menuSemRetratos = mostrarMenu;
mostrarMenu = () => { menuSemRetratos(); pintarRetratos(); };
pintarRetratos();

// ---------- gelo: o monstro fica azulado, preso em estacas ----------
const congelados = {};
function congelado(nome) {                      // mesma silhueta do monstro, coberta de geada
  if (!congelados[nome]) {
    const img = IMAGENS[nome];
    congelados[nome] = telaPequena(img.width, img.height, r => {
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(120, 200, 255, .6)'; g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = 'rgba(255, 255, 255, .75)';          // neve no topo e reflexos
      g.fillRect(0, 0, c.width, 4);
      for (let i = 0; i < 4; i++) g.fillRect(3 + i, 9 - i, 1, 1);
      g.globalCompositeOperation = 'source-over';
      r.imagem(c);
    });
  }
  return congelados[nome];
}
const ESTACAS = telaPequena(20, 10, r => {
  for (const [x, alto, larg] of [[1, 5, 3], [4, 9, 3], [8, 4, 3], [12, 6, 3], [15, 8, 3]]) {
    for (let i = 0; i < alto; i++) {
      const l = i < alto / 3 ? 1 : i < alto * 0.7 ? 2 : larg, y = 9 - alto + i;
      r('#24567a', x - 1, y, l + 2, 1); r('#8fd8ff', x, y, l, 1); r('#e8fbff', x, y, 1, 1);
    }
  }
  r('#e8fbff', 0, 9, 20, 1);
});

const animadoSimples = animado;
animado = (chave, nome, x, y, mx, my, escala = 3, bote = null) => {
  const original = IMAGENS[nome];
  let gelo = false;
  if (nome === 'guerreiro' || nome === 'mago') {          // chave: 'eu' ou 'j' + número
    const lado = chave === 'eu' ? nacao : (outros.find(o => 'j' + o.id === chave) || {}).nacao;
    if (HEROIS[lado]) { IMAGENS[nome] = HEROIS[lado][nome]; escala = 2; }
  } else if (monstros.some(m => m.gelado && 'm' + m.id === chave)) {
    gelo = true;
    IMAGENS[nome] = congelado(nome);
  }
  animadoSimples(chave, nome, x, y, mx, my, escala, gelo ? null : bote);
  IMAGENS[nome] = original;
  if (!gelo) return;
  const largura = original.width * escala + 10, base = y + original.height * escala / 2;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(ESTACAS, Math.round(x - largura / 2), Math.round(base - largura * 0.42), largura, largura / 2);
  const t = Math.floor(performance.now() / 220);        // brilhos piscando
  for (let i = 0; i < 3; i++) {
    const px = Math.round(x + Math.sin((t + i * 5) * 2.1) * largura * 0.42), py = Math.round(y + Math.cos((t + i * 3) * 1.7) * largura * 0.36);
    caixa('#ffffff', px - 1, py - 4, 3, 9);
    caixa('#ffffff', px - 4, py - 1, 9, 3);
  }
};
