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
  r.imagem = (img, desce = 0) => g.drawImage(img, 0, -desce);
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
// Campo: campo.png tem 4 desenhos de 54 x 65: duas árvores, a pedra e a flor. Cada ponto vira 2 na tela.
// Enquanto a imagem carrega, o mapa usa os desenhos antigos.
const CAMPO = { l: 54, a: 65, escala: 2, arvores: null, flor: null };
const VENTO = [-1.4, -0.7, 0, 0.7, 1.4];         // quanto o topo se inclina em cada quadro do balanço
const FOLHA_CAMPO = new Image();
FOLHA_CAMPO.onload = () => {
  const { l, a, escala } = CAMPO;
  const recorte = (coluna, inclina, firme) => {  // cada linha anda um pouco; as de baixo (firme) ficam paradas
    const c = document.createElement('canvas');
    c.width = l; c.height = a;
    const g = c.getContext('2d');
    for (let y = 0; y < a; y++) {
      const altura = Math.max(0, a - firme - y) / (a - firme);
      g.drawImage(FOLHA_CAMPO, coluna * l, y, l, 1, Math.round(inclina * altura), y, l, 1);
    }
    return c;
  };
  CAMPO.arvores = [0, 1].map(n => VENTO.map(v => recorte(n, v, 18)));
  CAMPO.flor = VENTO.map(v => recorte(3, v * 4, 4));
  IMAGENS.pedra = telaPequena(l, 24, r => r.imagem(recorte(2, 0, 0), a - 24));
  IMAGENS.pedra.escala = escala;
};
FOLHA_CAMPO.src = 'campo.png';
const balanco = (c, l) => Math.round(2 + 2 * Math.sin(performance.now() / 700 + c * 0.9 + l * 0.6));   // quadro do vento, um pouco diferente em cada lugar
function pintarCampo(img, x, y) {               // x, y: o meio da base, no chão
  const { l, a, escala } = CAMPO;
  ctx.drawImage(img, Math.round(x - l * escala / 2), Math.round(y - a * escala), l * escala, a * escala);
}
function pintarArvore(c, l, camX, camY) {
  if (!mapa && CAMPO.arvores) return pintarCampo(CAMPO.arvores[(c + (l >> 1)) % 2][balanco(c, l)], c * BLOCO + 24 - camX, l * BLOCO + 50 - camY);
  const nome = (DADOS.MAPAS[mapa] || DADOS.MAPAS[0]).arvore;
  ctx.drawImage({ arvore: arvoreViva, arvore_seca: arvoreSeca }[nome] || IMAGENS[nome], c * BLOCO - 15 - camX, l * BLOCO - 50 - camY, 78, 96);
}
function folhasNoVento(c, l, x, y) {            // de vez em quando uma folha se solta da árvore e cai
  const t = (performance.now() / 6000 + (c * 7 + l * 3) % 10 / 10) % 1;
  if (t > 0.5) return;
  const f = t * 2;
  caixa(f * 12 % 1 < 0.5 ? '#7f873f' : '#515732', Math.round(x + 20 + f * 70 + Math.sin(f * 14) * 6), Math.round(y - 70 + f * 72), 4, f * 9 % 1 < 0.5 ? 2 : 4);
}

desenharArvores = (camX, camY) => {
  if (masmorra) return;
  const noCampo = !mapa && CAMPO.arvores;
  ctx.imageSmoothingEnabled = false;
  const l0 = Math.floor(camY / BLOCO) - 1, c0 = Math.floor(camX / BLOCO) - 1;
  const l1 = Math.ceil((camY + tela.height) / BLOCO) + 2, c1 = Math.ceil((camX + tela.width) / BLOCO) + 1;
  for (let l = l0; l <= l1; l++) for (let c = c0; c <= c1; c++) {
    if (l < 1 || c < 1 || l >= TAMANHO - 1 || c >= TAMANHO - 1 || naCripta(c, l) || temPedra(c, l)) continue;
    const sorte = ((Math.imul(c, 73856093) ^ Math.imul(l, 19349663)) >>> 3) % 19;   // espalha sem formar fileiras
    if ((DADOS.MAPAS[mapa] || DADOS.MAPAS[0]).enfeites.includes(sorte) && !naPraca(c, l)) {
      if (noCampo && sorte === 1) { pintarCampo(CAMPO.flor[balanco(c, l)], c * BLOCO + 18 + (c * 7) % 14 - camX, l * BLOCO + 30 + (l * 5) % 16 - camY); continue; }
      const e = ENFEITES[sorte];
      ctx.drawImage(e, c * BLOCO + 6 + (c * 7) % 14 - camX, l * BLOCO + 8 + (l * 5) % 16 - camY, e.width * 3, e.height * 3);
    }
  }
  for (let l = l0; l <= l1; l++) for (let c = c0; c <= c1; c++)        // de cima para baixo, para se sobreporem certo
    if (temArvore(c, l)) {
      pintarArvore(c, l, camX, camY);
      if (noCampo) folhasNoVento(c, l, c * BLOCO + 24 - camX, l * BLOCO + 50 - camY);
    }
};
// as árvores que cobrem alguém são pintadas de novo por cima, meio transparentes, para ele não sumir
const ARVORE_CLARA = 0.7;                       // 1 = esconde de vez quem está atrás; menor = mostra mais
function arvoresNaFrente(seres) {
  if (masmorra) return [];
  const camX = Math.round(heroi.x - tela.width / 2), camY = Math.round(heroi.y - tela.height / 2), achadas = new Map();
  for (const s of seres) {
    if (Math.abs(s.x - heroi.x) > tela.width / 2 + 100 || Math.abs(s.y - heroi.y) > tela.height / 2 + 150) continue;
    const c0 = Math.floor(s.x / BLOCO), l0 = Math.floor((s.y + 24) / BLOCO);
    for (let l = l0; l <= l0 + 2; l++) for (let c = c0 - 2; c <= c0 + 2; c++) {
      const base = l * BLOCO + 24;              // o tronco: quem está acima desta linha está atrás da árvore
      if (s.y >= base || !temArvore(c, l) || achadas.has(c + ',' + l)) continue;
      achadas.set(c + ',' + l, { y: base, pintar: () => {
        ctx.save();
        ctx.globalAlpha = ARVORE_CLARA;
        ctx.imageSmoothingEnabled = false;
        pintarArvore(c, l, camX, camY);
        ctx.restore();
      } });
    }
  }
  return [...achadas.values()];
}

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
const FORJA_DESENHO = telaPequena(30, 22, r => {     // fornalha, telhado de pedra e bigorna
  r('#1d171a', 2, 19, 26, 3);
  r('b', 4, 8, 2, 13); r('b', 24, 8, 2, 13);
  for (let i = 0; i < 7; i++) { const x = 12 - i * 2, l = 6 + i * 4; r('k', x - 1, i, l + 2, 1); r(i % 2 ? 'q' : 'p', x, i, l, 1); }
  r.bloco(18, 1, 4, 5, 'q'); r('o', 19, 0, 2, 1);
  r.bloco(2, 11, 9, 9, 'q'); r('k', 4, 14, 5, 5); r('o', 5, 15, 3, 4); r('y', 6, 17, 1, 2);
  r.bloco(19, 14, 8, 2, 'g'); r('c', 19, 14, 8, 1); r.bloco(22, 16, 2, 2, 'g'); r.bloco(20, 18, 6, 2, 'q');
  r('b', 13, 12, 1, 6); r.bloco(11, 11, 5, 2, 'g');
});
// portaria e tenda são cenário: ficam atrás de quem passa na frente
IMAGENS.arco = IMAGENS.barraca = telaPequena(1, 1, () => {});
const arvoresSemBases = desenharArvores;
desenharArvores = (camX, camY) => {
  arvoresSemBases(camX, camY);
  if (masmorra || !online) return;
  ctx.imageSmoothingEnabled = false;
  for (const [lado, b] of Object.entries(BASES)) {
    for (const p of portaisDaBase()) ctx.drawImage(PORTARIAS[lado], b.x + p.dx - camX - 66, b.y - camY - 80 - 78, 132, 156);
    ctx.drawImage(TENDA, b.x + MERCADOR.dx - camX - 45, b.y - camY + 66 - 33, 90, 66);
    ctx.drawImage(FORJA_DESENHO, b.x + FERREIRO.dx - camX - 45, b.y - camY + 66 - 33, 90, 66);
  }
};

// ---------- cor de cada nação: o mesmo desenho dos heróis, trocando só as cores ----------
// Cada par é "letra do desenho: letra da nova cor" (as cores estão em CORES, no 02-arte.js).
const TROCA_CORES = {
  brasa: { guerreiro: {}, mago: { u: 'r' } },
  pacto: { guerreiro: { r: 'v', c: 'n', g: 'q', y: 'w' }, mago: { u: 'v', y: 'w' } }
};
const trocarCores = (linhas, troca) => linhas.map(l => [...l].map(letra => troca[letra] || letra).join(''));
const desenharLinhas = linhas => telaPequena(linhas[0].length, linhas.length, r =>
  linhas.forEach((linha, y) => [...linha].forEach((letra, x) => { if (CORES[letra]) r(letra, x, y, 1, 1); })));
const HEROIS = {};
for (const [lado, classes] of Object.entries(TROCA_CORES)) {
  HEROIS[lado] = {};
  for (const [nome, troca] of Object.entries(classes)) HEROIS[lado][nome] = desenharLinhas(trocarCores(ARTE[nome], troca));
}
// retratos.png: guerreiro e mago da Brasa, guerreiro e mago do Pacto, de corpo inteiro
const RETRATOS = new Image();
RETRATOS.onload = pintarRetratos;
RETRATOS.src = 'retratos.png';
function pintarRetratos() {                     // a escolha de classe usa as cores da sua nação
  if (!RETRATOS.complete || !RETRATOS.naturalWidth) return;
  document.querySelectorAll('canvas[data-retrato]').forEach(c => {
    const g = c.getContext('2d'), coluna = (nacao === 'pacto' ? 2 : 0) + (c.dataset.retrato === 'mago' ? 1 : 0);
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(RETRATOS, coluna * c.width, 0, c.width, c.height, 0, 0, c.width, c.height);
  });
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
    if (HEROIS[lado]) IMAGENS[nome] = HEROIS[lado][nome];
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
