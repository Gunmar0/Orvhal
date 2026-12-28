// animações e cenário
// ---------- animações ----------
// Tudo aqui é só visual: andar, respirar, atacar, levar dano e sumir.
const passos = new Map();      // o que cada personagem estava fazendo
let particulas = [];           // poeira, fumaça, faíscas e números de dano
const DURACAO = 340;           // quanto dura cada golpe na tela (ms)
const silhuetas = new WeakMap();
const FLUTUAM = ['espectro'];

function silhueta(img) {                       // versão branca do desenho, para o "piscar" do dano
  if (!silhuetas.has(img)) {
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    silhuetas.set(img, c);
  }
  return silhuetas.get(img);
}
function memoria(chave, mx, my) {
  const agora = performance.now();
  let p = passos.get(chave);
  if (!p || agora - p.visto > 500 || Math.hypot(mx - p.x, my - p.y) > 140)      // apareceu agora ou viajou
    p = { x: mx, y: my, vx: mx, vy: my, ate: 0, lado: p ? p.lado : 1, andado: 0, quadro: 0, dano: 0, botada: 0, botando: false, preparo: false, pancada: 0, visto: agora };
  passos.set(chave, p);
  return p;
}
const soltar = (q, vida) => particulas.push(Object.assign(q, { inicio: performance.now(), vida }));

function notarDano(chave, vida, mx, my, heroiFerido) {    // a vida caiu: pisca, treme e mostra o número
  const p = memoria(chave, mx, my);
  if (p.hp !== undefined && vida < p.hp - 0.4) {
    p.dano = performance.now();
    soltar({ tipo: 'numero', x: mx + Math.random() * 16 - 8, y: my - 26, texto: Math.round(p.hp - vida), cor: heroiFerido ? '#ff6b5e' : '#fff1c2' }, 650);
    for (let i = 0; i < 5; i++) soltar({ tipo: 'faisca', x: mx, y: my - 6, dx: Math.random() * 90 - 45, dy: Math.random() * 70 - 55, cor: heroiFerido ? '#ff4a3a' : '#ffd35a' }, 260);
  }
  p.hp = vida;
  p.visto = performance.now();
}
function notarMorte(chave, mx, my, grande) {              // o monstro morreu: vira fumaça
  const p = passos.get(chave);
  if (!p || p.hp === undefined || performance.now() - p.visto > 500) return;
  for (let i = 0; i < (grande ? 26 : 10); i++)
    soltar({ tipo: 'fumaca', x: mx + Math.random() * 30 - 15, y: my + Math.random() * 24 - 14, dx: Math.random() * 50 - 25, dy: -20 - Math.random() * 40, t: grande ? 12 : 8 }, 550);
  passos.delete(chave);
}

function animado(chave, nome, x, y, mx, my, escala = 3, bote = null) {
  const agora = performance.now();
  const p = memoria(chave, mx, my);
  const dt = Math.min(100, agora - p.visto);
  p.visto = agora;
  const heroiNaTela = nome === 'guerreiro' || nome === 'mago';
  const monstro = !heroiNaTela && monstros.find((m, n) => 'm' + (m.id ?? n) === chave);
  const gelado = !!(monstro && monstro.gelado);
  const chefe = !!(monstro && monstro.chefe);

  // movimento suave: os outros deslizam até a posição que o servidor mandou
  if (chave !== 'eu') {
    const k = 1 - Math.exp(-dt / 70);
    p.vx += (mx - p.vx) * k; p.vy += (my - p.vy) * k;
    x += p.vx - mx; y += p.vy - my;
  } else { p.vx = mx; p.vy = my; }

  const distancia = Math.hypot(mx - p.x, my - p.y);
  if (distancia > 0.3) {
    p.ate = agora + 160;
    p.andado += distancia;
    if (Math.abs(mx - p.x) > 0.3) p.lado = mx < p.x ? -1 : 1;
    p.x = mx; p.y = my;
  }
  const andando = agora < p.ate && !gelado;
  const flutua = FLUTUAM.includes(nome);
  const quadro = andando ? Math.floor(p.andado / (chefe ? 22 : 13)) % 4 : 1;

  // ataque: recua um pouco, avança rápido e volta
  let golpe = null, fase = 0, dir = null;
  if (heroiNaTela) {
    golpe = golpes.find(g => g.fim > agora && g.mago === (nome === 'mago') && Math.hypot(g.x0 - mx, g.y0 - my) < 48);
    if (golpe) {
      fase = Math.min(1, Math.max(0, 1 - (golpe.fim - agora) / DURACAO));
      const d = Math.hypot(golpe.x - mx, golpe.y - my) || 1;
      dir = { x: (golpe.x - mx) / d, y: (golpe.y - my) / d };
      p.lado = golpe.x < mx ? -1 : 1;
    }
  } else {
    if (bote && !p.botando) p.botada = agora;
    p.botando = !!bote;
    if (bote) p.dir = bote;
    if (agora - p.botada < 320 && p.dir) {
      fase = (agora - p.botada) / 320;
      dir = p.dir;
      if (Math.abs(dir.x) > 0.2) p.lado = dir.x < 0 ? -1 : 1;
    }
  }
  let avanco = 0, inclina = 0, sx = 1, sy = 1, sobe = 0;
  if (dir) {
    avanco = fase < 0.25 ? -5 * (fase / 0.25) : fase < 0.55 ? -5 + 19 * ((fase - 0.25) / 0.3) : 14 * (1 - (fase - 0.55) / 0.45);
    if (nome === 'mago') avanco = -Math.sin(fase * Math.PI) * 6;           // o mago dá um passo atrás
    else inclina = (fase < 0.25 ? -0.16 : 0.22 * Math.sin((fase - 0.25) / 0.75 * Math.PI)) * p.lado;
    if (fase > 0.25 && fase < 0.55) { sx = 1.1; sy = 0.92; }
    x += dir.x * avanco; y += dir.y * avanco;
  } else if (andando && !flutua) {
    sobe = quadro % 2 ? (chefe ? 5 : 3) : 0;
    sy = quadro % 2 ? 1.04 : 0.96; sx = 2 - sy;
    inclina = 0.06 * p.lado;
  } else if (!gelado) {                                    // parado: respirando
    const r = Math.sin(agora / (chefe ? 420 : 300) + chave.length * 2 + (monstro ? monstro.x : 0) * 0.05);
    sy = 1 + r * (chefe ? 0.05 : 0.03); sx = 1 - r * 0.015;
  }
  if (flutua && !gelado) { sobe = 6 + Math.sin(agora / 260) * 4; inclina += Math.sin(agora / 420) * 0.08; }

  // chefe preparando um ataque: estica, treme e brilha; ao soltar, pisa forte
  if (chefe) {
    const preparando = !!((monstro.perigos || []).length || monstro.mira);
    if (p.preparo && !preparando) { p.pancada = agora; for (let i = 0; i < 16; i++) soltar({ tipo: 'fumaca', x: mx + Math.cos(i * 0.4) * 34, y: my + 30 + Math.sin(i * 0.4) * 12, dx: Math.cos(i * 0.4) * 90, dy: Math.sin(i * 0.4) * 30, t: 9 }, 420); }
    p.preparo = preparando;
    if (preparando) { sy = 1.12 + Math.sin(agora / 70) * 0.02; sx = 0.93; x += Math.sin(agora / 35) * 2; sobe = 4; }
    const queda = (agora - p.pancada) / 260;
    if (queda >= 0 && queda < 1) { sy = 0.78 + 0.22 * queda; sx = 1.2 - 0.2 * queda; sobe = 0; }
  }
  const ferido = agora - p.dano;
  if (ferido < 220) x += Math.sin(agora / 18) * 3 * (1 - ferido / 220);

  const img = IMAGENS[nome], l = img.width, a = img.height;
  const chao = y + a * escala / 2;
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, .28)';                    // sombra no chão
  ctx.beginPath(); ctx.ellipse(x, chao - 2, l * escala * (flutua ? 0.22 : 0.32) * (1 - sobe / 60), escala * 1.8, 0, 0, 7); ctx.fill();
  if (chefe && p.preparo) {
    ctx.fillStyle = `rgba(255, 40, 20, ${0.22 + 0.12 * Math.sin(agora / 90)})`;
    ctx.beginPath(); ctx.ellipse(x, chao - 4, l * escala * 0.62, escala * 4.5, 0, 0, 7); ctx.fill();
  }
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(x), Math.round(chao - sobe));
  ctx.rotate(inclina);
  ctx.scale(p.lado * escala * sx, escala * sy);

  const pernas = Math.max(3, Math.round(a * 0.18)), meio = Math.floor(l / 2), passo = a > 24 ? 2 : 1;
  const desenharCorpo = fonte => {
    if (andando && !flutua) {                              // uma perna de cada vez sai do chão
      const esq = quadro === 0 ? passo : 0, dirp = quadro === 2 ? passo : 0;
      ctx.drawImage(fonte, 0, 0, l, a - pernas, -l / 2, -a, l, a - pernas);
      ctx.drawImage(fonte, 0, a - pernas, meio, pernas, -l / 2 - (esq ? 0 : quadro === 2 ? 1 : 0), -pernas - esq, meio, pernas);
      ctx.drawImage(fonte, meio, a - pernas, l - meio, pernas, -l / 2 + meio + (dirp ? 1 : 0), -pernas - dirp, l - meio, pernas);
    } else ctx.drawImage(fonte, -l / 2, -a);
  };
  desenharCorpo(img);
  if (ferido < 220) { ctx.globalAlpha = 0.85 * (1 - ferido / 220); desenharCorpo(silhueta(img)); }
  ctx.restore();

  if (andando && !flutua && quadro % 2 && p.quadro !== quadro) soltar({ tipo: 'fumaca', x: mx - p.lado * 8, y: my + a * escala / 2 - 4, dx: -p.lado * 14, dy: -8, t: chefe ? 9 : 5 }, 300);
  p.quadro = quadro;

  if (heroiNaTela && golpe) {
    const ang = Math.atan2(dir.y, dir.x);
    if (!golpe.mago) {                                     // corte largo com rastro
      const corte = Math.min(1, Math.max(0, (fase - 0.2) / 0.5));
      const de = ang - 1.6 * p.lado, ate = de + 3.1 * corte * p.lado, inicio = de + 3.1 * Math.max(0, corte - 0.65) * p.lado;
      ctx.save();
      if (corte > 0) for (const [cor, fora, dentro] of [['rgba(255, 230, 160, .45)', 54, 26], ['rgba(255, 255, 255, .9)', 52, 42]]) {
        ctx.globalAlpha = 1 - Math.max(0, (fase - 0.7) / 0.3);
        ctx.fillStyle = cor;
        ctx.beginPath(); ctx.arc(x, y, fora, inicio, ate, p.lado < 0); ctx.arc(x, y, dentro, ate, inicio, p.lado > 0); ctx.fill();
      }
      ctx.translate(x, y); ctx.rotate(ate); ctx.translate(34, 0); ctx.rotate(Math.PI / 4);
      sprite('arma', 0, 0);
      ctx.restore();
    } else {                                               // energia juntando na ponta do cajado
      const cx = x + p.lado * 22, cy = y - 24, forca = Math.sin(fase * Math.PI);
      const laranja = (chave === 'eu' ? nacao : (outros.find(o => 'j' + o.id === chave) || {}).nacao) === 'brasa';
      ctx.save();
      ctx.fillStyle = laranja ? 'rgba(255, 150, 50, .45)' : 'rgba(111, 220, 255, .45)';
      ctx.beginPath(); ctx.arc(cx, cy, 6 + forca * 11, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 4; i++) { const g = agora / 90 + i * 1.57, r = 20 * (1 - fase) + 4; ctx.fillRect(Math.round(cx + Math.cos(g) * r) - 2, Math.round(cy + Math.sin(g) * r) - 2, 4, 4); }
      ctx.restore();
    }
  } else if (monstro && dir && fase > 0.3 && !monstro.mago && nome !== 'espectro') {   // garras no alvo
    ctx.save();
    ctx.globalAlpha = 1 - (fase - 0.3) / 0.7;
    ctx.lineCap = 'round';
    const cx = x + dir.x * (chefe ? 46 : 28), cy = y + dir.y * (chefe ? 46 : 28), t = chefe ? 20 : 11;
    for (const [cor, larg] of [['#7a1512', 6], ['#ffd9d0', 2]]) {
      ctx.strokeStyle = cor; ctx.lineWidth = larg;
      for (const d of [-7, 0, 7]) { ctx.beginPath(); ctx.moveTo(cx + d - t * 0.6, cy - t); ctx.lineTo(cx + d + t * 0.6 * Math.min(1, fase * 1.6), cy - t + 2 * t * Math.min(1, fase * 1.6)); ctx.stroke(); }
    }
    ctx.restore();
  }
}

function desenharGolpes(camX, camY) {          // projéteis, impactos e partículas
  const agora = performance.now();
  ctx.save();
  for (const g of golpes) {
    if (g.fim < agora) continue;
    const f = 1 - (g.fim - agora) / DURACAO;
    const inimigo = monstros.some(m => Math.hypot(m.x - g.x0, m.y - g.y0) < 20);
    if (g.mago) {                              // bola de energia voando, com rastro
      const laranja = !inimigo && (Math.hypot(heroi.x - g.x0, heroi.y - g.y0) < 48 ? nacao : (outros.find(o => Math.hypot(o.x - g.x0, o.y - g.y0) < 48) || {}).nacao) === 'brasa';
      const [fora, meioCor] = inimigo ? ['#6a3fb0', '#b58cff'] : laranja ? ['#e2571c', '#ffb23a'] : ['#2f7fc0', '#6fe3ff'];
      const voo = Math.min(1, Math.max(0, (f - 0.2) / 0.55));
      const ax = g.x0 - camX, ay = g.y0 - camY - (inimigo ? 0 : 22), bx = g.x - camX, by = g.y - camY;
      if (f > 0.2 && voo < 1) for (let i = 5; i >= 0; i--) {
        const t = Math.max(0, voo - i * 0.07);
        ctx.globalAlpha = 1 - i * 0.16;
        ctx.fillStyle = i ? fora : meioCor;
        ctx.beginPath(); ctx.arc(ax + (bx - ax) * t, ay + (by - ay) * t, 9 - i, 0, 7); ctx.fill();
        if (!i) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ax + (bx - ax) * t, ay + (by - ay) * t, 4, 0, 7); ctx.fill(); }
      }
      if (voo >= 1) estouro(bx, by, (f - 0.75) / 0.25, meioCor);
    } else if (f > 0.4) estouro(g.x - camX, g.y - camY, (f - 0.4) / 0.6, '#ffe9a8');
  }
  particulas = particulas.filter(q => agora - q.inicio < q.vida);
  for (const q of particulas) {
    const f = (agora - q.inicio) / q.vida, seg = (agora - q.inicio) / 1000;
    const x = q.x - camX + (q.dx || 0) * seg, y = q.y - camY + (q.dy || 0) * seg;
    ctx.globalAlpha = 1 - f;
    if (q.tipo === 'numero') {
      ctx.font = 'bold 17px serif'; ctx.textAlign = 'center';
      ctx.lineWidth = 4; ctx.strokeStyle = '#1b1116';
      ctx.strokeText(q.texto, x, y - f * 26); ctx.fillStyle = q.cor; ctx.fillText(q.texto, x, y - f * 26);
      ctx.textAlign = 'start';
    } else if (q.tipo === 'faisca') { ctx.fillStyle = q.cor; ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4); }
    else { const t = Math.round(q.t * (1 - f * 0.5)); ctx.fillStyle = '#9a8d92'; ctx.globalAlpha = 0.6 * (1 - f); ctx.fillRect(Math.round(x - t / 2), Math.round(y - t / 2), t, t); }
  }
  ctx.restore();
}
function estouro(x, y, f, cor) {               // estrela no ponto do impacto
  if (f < 0 || f >= 1) return;
  ctx.globalAlpha = 1 - f;
  ctx.fillStyle = cor;
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, r = 7 + f * 22, t = i % 2 ? 4 : 7;
    ctx.fillRect(Math.round(x + Math.cos(a) * r - t / 2), Math.round(y + Math.sin(a) * r - t / 2), t, t);
  }
  ctx.fillStyle = '#fff';
  ctx.fillRect(x - 5 * (1 - f), y - 5 * (1 - f), 10 * (1 - f), 10 * (1 - f));
  ctx.globalAlpha = 1;
}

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
