// combate solo e desenho do mundo
function atualizar(dt) {
  if (!classe) return;
  if (raio && (raio.tempo -= dt) <= 0) raio = null;
  aviso.tempo -= dt;
  avisoChefe -= dt;
  if (online) return;                        // o servidor cuida dos monstros e itens
  pegarItens();
  status.espera -= dt;
  monstros.forEach((m, i) => {
    if (m.morto > 0) {                        // chefe esperando renascer
      if ((m.morto -= dt) <= 0) monstros[i] = novoChefe();
      return;
    }
    m.espera -= dt;
    const dx = heroi.x - m.x, dy = heroi.y - m.y, dist = Math.hypot(dx, dy);
    const noQuadrante = heroi.x >= m.qx && heroi.x < m.qx + MEIO && heroi.y >= m.qy && heroi.y < m.qy + MEIO;
    const bravo = m.vida < m.max && dist < 320;          // foi atacado
    const fora = Math.hypot(m.x - limitar(m.x, m.qx), m.y - limitar(m.y, m.qy));
    if (fora > 150) m.voltando = true;                   // longe demais: desiste
    let vx = 0, vy = 0;
    if (m.voltando) {
      const cx = m.qx + MEIO / 2 - m.x, cy = m.qy + MEIO / 2 - m.y, d2 = Math.hypot(cx, cy) || 1;
      m.x += cx / d2 * 140 * dt;
      m.y += cy / d2 * 140 * dt;
      if (fora === 0) { m.voltando = false; m.vida = m.max; }
      return;                                            // voltando: não luta nem leva dano
    } else if (bravo || (noQuadrante && dist < 220)) {
      if (dist > 30) { vx = dx / dist * 70; vy = dy / dist * 70; }
    } else {
      if (fora > 0) m.voltando = true;
      if ((m.troca -= dt) <= 0) { m.troca = 1 + Math.random() * 2; m.rumo = Math.random() * 7; }
      vx = Math.cos(m.rumo) * 35; vy = Math.sin(m.rumo) * 35;
    }
    let mx = m.x + vx * dt, my = m.y + vy * dt;
    if (!bravo && !(noQuadrante && dist < 220)) { mx = limitar(mx, m.qx); my = limitar(my, m.qy); }
    if (m.chefe || livre(mx, m.y)) m.x = mx;             // o chefe passa por cima das pedras
    if (m.chefe || livre(m.x, my)) m.y = my;
    const mago = classe === 'mago';
    if (dist < (mago ? 160 : 60) && status.espera <= 0) {   // o herói ataca
      status.espera = mago ? 0.9 : 0.6;
      m.vida -= (mago ? 10 : 8) + status.nivel * 2 + status.arma * 2;
      if (mago) raio = { x: m.x, y: m.y, tempo: 0.15 };
    }
    if (m.vida <= 0) {
      if (m.chefe) {                          // chefe: prêmio garantido
        itens.push({ x: m.x - 15, y: m.y, tipo: 'arma' }, { x: m.x + 15, y: m.y, tipo: 'pocao' });
        m.morto = 60;
        status.xp += 200;
        aviso = { texto: 'Chefe derrotado! Ele volta em 1 minuto', tempo: 4 };
      } else {
        const sorte = Math.random();          // 10% poção, 2% arma
        if (sorte < 0.12) itens.push({ x: m.x, y: m.y, tipo: sorte < 0.1 ? 'pocao' : 'arma' });
        monstros[i] = novoMonstro(m.q);
        status.xp += 25;
      }
      if (status.nivel < 50 && status.xp >= 100 * status.nivel + 40 * status.nivel ** 2) {
        status.xp = 0;
        status.nivel++;
        status.vida = 100;
      }
      salvar();
    } else if (dist < 36 && m.espera <= 0) {  // o monstro ataca
      m.espera = 1;
      status.vida -= m.dano;
    }
  });
  if (status.vida <= 0) {                     // morreu: volta ao centro
    status.vida = 100;
    status.xp = 0;
    salvar();
    heroi.x = heroi.y = CENTRO;
  }
}

// Chefes: 1/4 mais altos que o herói (60 pontos). O tamanho é só visual; alcance e dano estão no servidor.
const ALTURA_CHEFE = 75;                       // para os animados, mude também TAMANHO_DESENHO em 36-monstros.js
const ALTO_BARRA = { cinzento: 46, esqueleto: 46, espectro: 48 };   // altura da barra de vida dos comuns animados
const CHEFES_ANIMADOS = ['chefe', 'rei'];      // lista própria: a tela já desenha antes de o 36-monstros.js carregar
function desenharChefes(camX, camY) {
  for (const [n, m] of monstros.entries()) {
    if (!m.chefe || m.morto > 0) continue;
    const x = Math.round(m.x - camX), y = Math.round(m.y - camY), tipo = m.tipo || 'chefe';
    const alto = IMAGENS[tipo].height, pe = y - 4 + alto * 2;          // os pés ficam onde sempre ficaram
    if (CHEFES_ANIMADOS.includes(tipo)) animado('m' + (m.id ?? n), tipo, x, y - 4, m.x, m.y, 4, m.bote);
    else animado('m' + (m.id ?? n), tipo, x, pe - ALTURA_CHEFE / 2, m.x, m.y, ALTURA_CHEFE / alto, m.bote);
    caixa('#0b0609', x - 31, pe - ALTURA_CHEFE - 13, 62, 7);
    caixa('#c0392b', x - 30, pe - ALTURA_CHEFE - 12, 60 * m.vida / m.max, 5);
  }
}

function desenharMonstros() {
  const camX = heroi.x - tela.width / 2, camY = heroi.y - tela.height / 2;
  for (const b of Object.values(BASES)) if (online) desenharBase(b, camX, camY);
  for (const i of itens) {
    const x = Math.round(i.x - camX), y = Math.round(i.y - camY);
    sprite(i.tipo, x, y);
  }
  for (const [n, m] of monstros.entries()) {
    if (m.morto > 0) continue;
    const x = Math.round(m.x - camX), y = Math.round(m.y - camY);
    if (m.chefe) continue;                     // já desenhado em desenharChefes
    animado('m' + (m.id ?? n), m.tipo || 'cinzento', x, y, m.x, m.y, 3, m.bote);
    caixa('#c0392b', x - 14, y - (ALTO_BARRA[m.tipo || 'cinzento'] || 20), 28 * m.vida / m.max, 4);
  }
  for (const j of outros) {
    const x = Math.round(j.x - camX), y = Math.round(j.y - camY);
    animado('j' + j.id, j.classe === 'mago' ? 'mago' : 'guerreiro', x, y - 4, j.x, j.y);
    ctx.fillStyle = BASES[j.nacao] ? BASES[j.nacao].cor : '#fff';
    ctx.font = '13px serif';
    ctx.fillText(j.nome, x - ctx.measureText(j.nome).width / 2, y - 46);
    if (j.protegido && typeof desenharProtecao === 'function') desenharProtecao(x - ctx.measureText(j.nome).width / 2 - 17, y - 57);
    caixa('#000', x - 18, y - 64, 36, 4);
    caixa('#c0392b', x - 18, y - 64, 36 * j.vida / 100, 4);
  }
  for (const g of golpes) {
    if (g.fim < performance.now() || g.mago) continue;   // o mago usa a bola de fogo (35-herois.js)
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(g.x - camX, g.y - camY, 20, -1, 1);     // corte de espada
    ctx.stroke();
  }
  if (typeof desenharDisparos === 'function') desenharDisparos(camX, camY);
  desenharEfeitos(camX, camY);
  desenharMoedas(camX, camY);
  if (raio) {
    ctx.strokeStyle = '#6fd3ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(tela.width / 2, tela.height / 2);
    ctx.lineTo(raio.x - camX, raio.y - camY);
    ctx.stroke();
  }
  atualizarHUD();
}
