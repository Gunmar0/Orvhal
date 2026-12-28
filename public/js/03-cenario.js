// animações e cenário
// ---------- animações ----------
const passos = new Map();   // lembra onde cada um estava
function animado(chave, nome, x, y, mx, my, escala = 3, bote = null) {
  const agora = performance.now();
  const p = passos.get(chave) || { x: mx, y: my, ate: 0, lado: 1 };
  if (Math.hypot(mx - p.x, my - p.y) > 0.3) {
    p.ate = agora + 150;
    if (Math.abs(mx - p.x) > 0.3) p.lado = mx < p.x ? -1 : 1;
    p.x = mx; p.y = my;
  }
  passos.set(chave, p);
  const andando = agora < p.ate;
  const quadro = Math.floor(agora / 130) % 2;

  // ataque em andamento perto deste personagem?
  const golpe = (nome === 'guerreiro' || nome === 'mago') &&
    golpes.find(g => g.fim > agora && g.mago === (nome === 'mago') && Math.hypot(g.x0 - mx, g.y0 - my) < 48);
  let fase = 0;
  if (golpe) {
    fase = Math.min(1, Math.max(0, 1 - (golpe.fim - agora) / DURACAO));
    const d = Math.hypot(golpe.x - mx, golpe.y - my) || 1;
    bote = { x: (golpe.x - mx) / d, y: (golpe.y - my) / d };
    p.lado = golpe.x < mx ? -1 : 1;
  }
  if (bote) {                                  // avança em direção ao alvo
    const forca = golpe ? Math.sin(fase * Math.PI) * 9 : 9;
    x += bote.x * forca; y += bote.y * forca;
  }

  const img = IMAGENS[nome], l = img.width, a = img.height;
  const pernas = 3, meio = Math.floor(l / 2);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(x), Math.round(y - a * escala / 2));
  ctx.scale(p.lado * escala, escala);
  if (andando) {                               // corpo balança e as pernas alternam
    ctx.drawImage(img, 0, 0, l, a - pernas, -l / 2, -quadro, l, a - pernas);
    ctx.drawImage(img, 0, a - pernas, meio, pernas, -l / 2, a - pernas - (quadro ? 1 : 0), meio, pernas);
    ctx.drawImage(img, meio, a - pernas, l - meio, pernas, -l / 2 + meio, a - pernas - (quadro ? 0 : 1), l - meio, pernas);
  } else {
    ctx.drawImage(img, -l / 2, 0);
  }
  ctx.restore();

  if (golpe && !golpe.mago) {                  // espada girando
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(bote.y, bote.x) - 1.4 + fase * 2.8);
    ctx.translate(26, 0);
    ctx.rotate(Math.PI / 4);
    sprite('arma', 0, 0);
    ctx.restore();
  } else if (golpe) {                          // brilho do cajado
    ctx.fillStyle = 'rgba(111, 211, 255, 0.45)';
    ctx.beginPath();
    ctx.arc(x + p.lado * 15, y - 16, 6 + fase * 8, 0, 7);
    ctx.fill();
  }
}
const DURACAO = 250;       // quanto dura cada golpe na tela (ms)

function desenhar() {
  const camX = Math.round(heroi.x - tela.width / 2);
  const camY = Math.round(heroi.y - tela.height / 2);
  caixa('#140d12', 0, 0, tela.width, tela.height);
  const l0 = Math.max(0, Math.floor(camY / BLOCO)), l1 = Math.min(TAMANHO, Math.ceil((camY + tela.height) / BLOCO));
  const c0 = Math.max(0, Math.floor(camX / BLOCO)), c1 = Math.min(TAMANHO, Math.ceil((camX + tela.width) / BLOCO));
  for (let l = l0; l < l1; l++) {
    for (let c = c0; c < c1; c++) {
      const x = c * BLOCO - camX, y = l * BLOCO - camY;
      caixa((mapa ? ['#1c2a2c', '#213134'] : ['#302529', '#2b2226'])[(c + l) % 2], x, y, BLOCO, BLOCO);
      const nacaoDoPiso = Object.keys(BASES).find(k =>       // praça calçada da base
        Math.hypot(c * BLOCO + 24 - BASES[k].x, l * BLOCO + 24 - BASES[k].y) < 125);
      if (masmorra) {                                // sala de pedra com paredes
        caixa(temPedra(c, l) ? '#0d080b' : ['#2a2230', '#261f2b'][(c + l) % 2], x, y, BLOCO, BLOCO);
        const parede = temPedra(c, l) && c >= SALA.ini && c <= SALA.fim && l >= SALA.ini && l <= SALA.fim;
        if (parede) sprite('muro', x + 24, y + 24);
      } else if (naCripta(c, l)) {
        // terreno limpo: a cripta é desenhada depois
      } else if (temArvore(c, l)) {
        // a árvore é desenhada depois, por cima do chão
      } else if (temPedra(c, l)) {
        const borda = c <= 0 || l <= 0 || c >= TAMANHO - 1 || l >= TAMANHO - 1;
        sprite(borda ? 'muro' : mapa ? 'lapide' : 'pedra', x + 24, y + 24);
      } else if (nacaoDoPiso) {
        caixa(nacaoDoPiso === 'brasa' ? '#4a3028' : '#352c4a', x + 2, y + 2, 44, 44);
        caixa(nacaoDoPiso === 'brasa' ? '#553a30' : '#403658', x + 6, y + 6, 36, 36);
      } else if ((c * 11 + l * 5) % 17 === 0) {
        sprite(mapa ? 'ossos' : 'tufo', x + 24, y + 26);
      }
    }
  }
  desenharArvores(camX, camY);
  if (masmorra) desenharSala(camX, camY);
  if (!mapa && !masmorra) desenharCripta(CENTRO - camX, CENTRO - camY);
  const x = tela.width / 2, y = tela.height / 2;
  animado('eu', classe === 'mago' ? 'mago' : 'guerreiro', x, y - 4, heroi.x, heroi.y);
}

// árvores dos mapas, desenhadas por cima do chão
function desenharArvores(camX, camY) {
  if (masmorra) return;
  const nome = mapa ? 'arvore_seca' : 'arvore';
  for (let l = Math.floor(camY / BLOCO) - 1; l <= Math.ceil((camY + tela.height) / BLOCO) + 1; l++)
    for (let c = Math.floor(camX / BLOCO) - 1; c <= Math.ceil((camX + tela.width) / BLOCO) + 1; c++)
      if (temArvore(c, l)) sprite(nome, c * BLOCO + 24 - camX, l * BLOCO + 6 - camY);
}

function desenharPortalVerde(x, y, nome = 'Masmorra') {          // entrada e saída da masmorra
  const t = performance.now() / 300;
  const oval = (cor, rx, ry) => { ctx.fillStyle = cor; ctx.beginPath(); ctx.ellipse(x, y - 8, rx, ry, 0, 0, 7); ctx.fill(); };
  oval('#0b0609', 23, 31);
  oval('#57495a', 20, 28);
  oval('#0f5c38', 14, 22);
  oval('#2fd07a', 9 + Math.sin(t) * 2, 16 + Math.cos(t) * 2);
  oval('#c6ffe0', 3, 7);
  for (let i = 0; i < 5; i++) caixa('#7dffb8', x + Math.cos(t + i * 1.3) * 26, y - 8 + Math.sin(t * 1.4 + i) * 32, 3, 3);
  ctx.fillStyle = '#7dffb8';
  ctx.font = '13px serif';
  ctx.fillText(nome, x - ctx.measureText(nome).width / 2, y + 36);
}

let sala = null;                             // o que o servidor conta sobre a masmorra
function desenharSala(camX, camY) {          // objetos da masmorra
  const posto = (nome, c, l, dy = 0) => sprite(nome, c * BLOCO + 24 - camX, l * BLOCO + 24 + dy - camY);
  const a = SALA.ini + 1, b = SALA.fim - 1;
  ctx.strokeStyle = 'rgba(181, 140, 255, .35)';   // círculo de runas no centro
  ctx.lineWidth = 3;
  for (const r of [70, 52]) { ctx.beginPath(); ctx.arc(CENTRO - camX, CENTRO - camY, r, 0, 7); ctx.stroke(); }
  for (let i = 0; i < 6; i++) caixa('rgba(181, 140, 255, .6)', CENTRO - camX + Math.cos(i) * 61 - 3, CENTRO - camY + Math.sin(i) * 61 - 3, 6, 6);
  for (const l of [a + 2, a + 4, a + 6]) { posto('lapide', a, l); posto('lapide', b, l); }
  for (const [c, l] of [[a + 1, a + 3], [b - 1, a + 5], [a + 2, b - 1], [b - 2, a + 1], [a + 3, a + 6]]) posto('ossos', c, l);
  posto('estandarte_pacto', a + 1, SALA.ini, -4);
  posto('estandarte_pacto', b - 1, SALA.ini, -4);
  posto('pedra', b - 1, b);                       // entulho
  const chama = Math.floor(performance.now() / 180) % 2 ? 'cinza1' : 'cinza2';
  for (const c of [a, b]) for (const l of [a, b]) posto(chama, c, l);
  if (sala && sala.perigo) {                 // o chefe vai explodir aqui: saia!
    ctx.fillStyle = 'rgba(255, 60, 40, .3)';
    ctx.strokeStyle = '#ff3b30';
    ctx.beginPath(); ctx.arc(sala.perigo.x - camX, sala.perigo.y - camY, 75, 0, 7); ctx.fill(); ctx.stroke();
  }
  if (sala && sala.saida) desenharPortalVerde(sala.saida.x - camX, sala.saida.y - camY, 'Saída');
}

// entrada da masmorra, desenhada com as mesmas cores e o mesmo tamanho de pixel do jogo (3x)
let desenhoCripta = null;
function montarCripta() {                     // 96 x 80 "pixels"; o pé da escada fica em (48, 66)
  const tela2 = document.createElement('canvas');
  tela2.width = 96; tela2.height = 80;
  const g = tela2.getContext('2d');
  const r = (letra, x, y, l, a) => { g.fillStyle = CORES[letra] || letra; g.fillRect(x, y, l, a); };
  const bloco = (x, y, l, a, cor = 'p') => { r('k', x - 1, y - 1, l + 2, a + 2); r(cor, x, y, l, a); };
  const tijolos = (x, y, l, a) => {
    for (let j = 0; j < a; j += 4) {
      r('q', x, y + j, l, 1);
      for (let i = (j % 8 ? 2 : 6); i < l; i += 8) r('q', x + i, y + j, 1, Math.min(4, a - j));
    }
  };
  // chão: terra, grama rala e caminho de pedras
  for (const [x, y, l] of [[8, 58, 80], [4, 62, 88], [6, 66, 84], [14, 70, 68], [30, 74, 36]]) r('#2f2a27', x, y, l, 4);
  for (let i = 0; i < 70; i++) r('a', 6 + (i * 37) % 84, 56 + (i * 11) % 19, 2, 1);
  for (const [x, y, l] of [[43, 67, 5], [49, 68, 6], [44, 71, 7], [52, 72, 4], [41, 75, 6], [48, 76, 7], [45, 79, 5]]) { r('q', x, y, l, 2); r('p', x, y, l - 1, 1); }
  // árvores secas
  const arvore = (x, lado) => {
    r('b', x, 24, 4, 36); r('m', x + 1, 24, 1, 36);
    for (const [px, py, n] of [[0, 30, 8], [0, 40, 6], [1, 24, 6]])
      for (let i = 1; i <= n; i++) r('b', x + lado * (i + px) + 1, py - i, 2, 2);
    for (let i = 1; i <= 5; i++) r('b', x - lado * i + 1, 34 - i, 2, 2);
    r('b', x + 1, 14, 2, 11);
  };
  arvore(9, -1); arvore(83, 1);
  // paredes laterais em ruína
  bloco(18, 36, 12, 24, 'p'); tijolos(18, 36, 12, 24);
  bloco(66, 36, 12, 24, 'p'); tijolos(66, 36, 12, 24);
  r('k', 17, 35, 5, 4); r('k', 74, 35, 5, 4);
  // corpo e telhado
  bloco(28, 27, 40, 33, 'q'); tijolos(28, 27, 40, 33);
  for (let i = 0; i < 13; i++) { r('k', 46 - i * 2, 9 + i, 4 + i * 4, 1); r(i % 4 === 3 ? 'q' : 'p', 47 - i * 2, 10 + i, 2 + i * 4, 1); }
  for (let i = 0; i < 13; i++) { r('n', 47 - i * 2, 10 + i, 2, 1); r('n', 47 + i * 2, 10 + i, 2, 1); }
  bloco(46, 6, 4, 5, 'n');
  // colunas com pináculos
  for (const x of [24, 63]) {
    bloco(x, 26, 9, 34, 'p'); tijolos(x, 26, 9, 34);
    bloco(x - 1, 23, 11, 3, 'n'); bloco(x - 1, 57, 11, 3, 'n');
    for (let i = 0; i < 9; i++) { const l = 1 + Math.floor(i / 2) * 2; r('k', x + 3 - Math.floor(i / 2), 13 + i, l + 2, 1); r('n', x + 4 - Math.floor(i / 2), 14 + i, l, 1); }
  }
  // caveira
  bloco(44, 18, 8, 6, 'w'); r('w', 45, 24, 6, 2); r('k', 45, 20, 2, 2); r('k', 49, 20, 2, 2); r('k', 47, 23, 2, 1); r('k', 46, 25, 1, 1); r('k', 49, 25, 1, 1);
  // arco e porta
  const arco = (cor, meia, topo) => { for (let y = topo; y < 56; y++) { const d = Math.min(1, (y - topo + 1) / meia); const l = Math.round(meia * Math.sqrt(1 - (1 - d) * (1 - d))); r(cor, 48 - l, y, l * 2, 1); } };
  arco('k', 14, 28); arco('n', 13, 29); arco('k', 10, 32); arco('#135236', 9, 33);
  for (const [x, y] of [[37, 40], [58, 40], [39, 33], [56, 33], [48, 29], [37, 48], [58, 48]]) r('q', x, y, 1, 2);
  // escada
  [[38, 56, 20], [36, 59, 24], [34, 62, 28]].forEach(([x, y, l]) => { bloco(x, y, l, 2, 'p'); r('c', x, y, l, 1); });
  r('#2f6b48', 40, 56, 16, 1);
  // hera
  for (const [x, y] of [[30, 24], [32, 22], [35, 19], [39, 15], [62, 24], [60, 21], [56, 17], [26, 56], [68, 55], [29, 50], [66, 30], [22, 37], [72, 38]]) { r('a', x, y, 3, 2); r('a', x + 1, y + 2, 2, 2); }
  // lápides e cruzes
  const lapide = (x, y) => { r('k', x + 1, y - 1, 6, 1); bloco(x, y + 1, 8, 9, 'p'); r('n', x + 1, y, 6, 1); r('k', x + 3, y + 3, 2, 5); r('k', x + 2, y + 4, 4, 1); r('a', x - 1, y + 10, 10, 1); };
  const cruz = (x, y) => { bloco(x + 2, y, 3, 10, 'p'); bloco(x, y + 2, 7, 2, 'p'); r('n', x + 2, y, 1, 10); r('a', x, y + 10, 7, 1); };
  lapide(3, 48); lapide(85, 48); lapide(10, 62); lapide(78, 62); cruz(23, 62); cruz(66, 62);
  // suportes das tochas
  for (const x of [27, 66]) { r('k', x, 40, 3, 6); r('m', x, 40, 3, 2); }
  return tela2;
}
function desenharCripta(x, y) {               // (x, y) é o pé da escada, no mundo
  if (!desenhoCripta) desenhoCripta = montarCripta();
  const esquerda = Math.round(x - 48 * 3), topo = Math.round(y - 66 * 3);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(desenhoCripta, esquerda, topo, 96 * 3, 80 * 3);
  const p = (cor, px, py, l, a) => caixa(cor, esquerda + px * 3, topo + py * 3, l * 3, a * 3);
  const t = performance.now() / 1000;
  for (let i = 0; i < 26; i++) {              // redemoinho do portal
    const raio = 1 + (i % 7), giro = t * 1.8 + i * 1.3;
    const px = Math.round(47.5 + Math.cos(giro) * raio), py = Math.round(45 + Math.sin(giro) * raio * 1.3);
    p(i % 5 === 0 ? '#c6ffe0' : i % 2 ? '#3fbf74' : '#248a55', px, py, i % 3 ? 1 : 2, 1);
  }
  const alto = Math.floor(t * 7) % 2;         // chamas das tochas
  for (const tx of [27, 66]) { p(CORES.o, tx, 36 - alto, 3, 4 + alto); p(CORES.y, tx + 1, 38 - alto, 1, 2 + alto); }
  ctx.restore();
}
