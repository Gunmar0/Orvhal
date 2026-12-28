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
      } else if (temArvore(c, l)) {
        // a árvore é desenhada depois, por cima do chão
      } else if (temPedra(c, l)) {
        const borda = c <= 0 || l <= 0 || c >= TAMANHO - 1 || l >= TAMANHO - 1;
        sprite(borda ? 'muro' : mapa ? 'lapide' : 'pedra', x + 24, y + 24);
      } else if (!mapa && c >= 46 && c <= 53 && (l === 49 || l === 50)) {   // estrada da cripta
        caixa('#3d3a45', x + 1, y + 1, 46, 46);
        caixa('#4b4754', x + 5, y + 5, 38, 38);
      } else if (!mapa && c >= 46 && c <= 53 && (l === 48 || l === 51) && c % 2 === 0) {
        sprite('lapide', x + 24, y + 24);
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
  if (!mapa && !masmorra) desenharPortalVerde(CENTRO - camX, CENTRO - camY);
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
