// golpes do Forjador da Corrente: avisos no chão, fogo, poeira, correntes, bigorna, elos vivos e a queda dele
// ---------- imagens: 4 quadros por linha em forjador-efeitos.png ----------
const IMAGEM_GOLPES = new Image();
IMAGEM_GOLPES.src = 'forjador-efeitos.png';
const QUADROS = {                               // [linha na imagem, largura, altura, ponto de apoio x, y]
  martelada: [0, 236, 236, 118, 118], brasas: [236, 129, 184, 64, 175], fornalha: [420, 151, 142, 77, 126], onda: [562, 128, 58, 64, 57],
  ferro: [620, 104, 92, 52, 45], corrente: [712, 160, 81, 80, 55], bigorna: [793, 241, 241, 120, 204], elo: [1034, 56, 50, 27, 44], aviso: [1084, 58, 58, 29, 29]
};
function quadroGolpe(nome, i, x, y, k = 1) {
  if (!IMAGEM_GOLPES.complete || !IMAGEM_GOLPES.naturalWidth) return;
  const [linha, l, a, px, py] = QUADROS[nome];
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(IMAGEM_GOLPES, i * l, linha, l, a, Math.round(x - px * k), Math.round(y - py * k), l * k, a * k);
}
const quadroEm = (t, tempos) => tempos.findIndex(ms => t < ms);        // -1 = acabou
const comAlfa = (alfa, pintar) => { ctx.save(); ctx.globalAlpha *= Math.max(0, Math.min(1, alfa)); pintar(); ctx.restore(); };

// ---------- anéis dos avisos, em pixels ----------
const PERIGO = ['#3a1512', '#b1362e', '#ff8a7a', '#ffe08a', '#ff8a7a', '#b1362e', '#3a1512'];
const REUNIR = ['#0f2438', '#24567a', '#6fd3ff', '#e8fbff', '#6fd3ff', '#24567a', '#0f2438'];      // azul = entre no círculo
const aneis = {};
function anel(raio, cores, dentes = 0) {
  const chave = raio + cores[0] + dentes;
  if (aneis[chave]) return aneis[chave];
  const lado = Math.ceil(raio) + 10, c = document.createElement('canvas'), r = raio / 2;       // cada ponto vale 2 na tela
  c.width = c.height = lado;
  const g = c.getContext('2d');
  for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) {
    const dx = x - lado / 2 + 0.5, dy = y - lado / 2 + 0.5, d = Math.hypot(dx, dy);
    if (d < r - 5 || d > r + 5) continue;
    const dente = dentes && Math.cos(Math.atan2(dy, dx) * dentes) > 0.6 ? 4 : 0, faixa = Math.floor(r + dente - d);
    const cor = faixa < 0 ? null : cores[dente ? Math.max(0, faixa - 2) : faixa];
    if (cor) { g.fillStyle = cor; g.fillRect(x, y, 1, 1); }
  }
  return aneis[chave] = c;
}
const inicioDoAviso = new Map();                // quando cada aviso apareceu nesta tela
function parteDoAviso(p, agora) {               // 0 = acabou de aparecer, 1 = o golpe sai agora
  const chave = `${p.golpe}:${p.x}:${p.y}:${p.pe || 0}`;
  let a = inicioDoAviso.get(chave);
  if (!a || agora - a.visto > 500) inicioDoAviso.set(chave, a = { inicio: agora });
  a.visto = agora;
  if (inicioDoAviso.size > 60) for (const [k, v] of inicioDoAviso) if (agora - v.visto > 5000) inicioDoAviso.delete(k);
  return Math.min(1, (agora - a.inicio) / (p.t || 1500));
}
const SIMBOLO = { martelada: 0, brasas: 1, onda: 2, fornalha: 3 };
function desenharAviso(p, x, y, agora) {
  const f = parteDoAviso(p, agora), pisca = 0.75 + 0.25 * Math.sin(agora / 90);
  if (p.golpe === 'correntes') return faixaDaCorrente(p, x, y, f, pisca);
  if (p.golpe === 'elos') return comAlfa(0.35 + 0.5 * f, () => { ctx.fillStyle = '#ffb35a'; ctx.beginPath(); ctx.ellipse(x, y + 8, 26 * f + 6, 12 * f + 3, 0, 0, 7); ctx.fill(); });
  const junta = p.golpe === 'bigorna', cor = junta ? '111, 211, 255' : '255, 110, 95';
  ctx.fillStyle = `rgba(${cor}, .1)`;
  ctx.beginPath(); ctx.arc(x, y, p.raio, 0, 7); ctx.fill();
  ctx.fillStyle = `rgba(${cor}, .16)`;          // o miolo cresce até encostar no anel: é quando o golpe sai
  ctx.beginPath(); ctx.arc(x, y, p.raio * f, 0, 7); ctx.fill();
  const a = anel(p.raio, junta ? REUNIR : PERIGO, p.golpe === 'fornalha' ? 28 : 0);
  ctx.imageSmoothingEnabled = false;
  comAlfa(pisca, () => ctx.drawImage(a, Math.round(x - a.width), Math.round(y - a.height), a.width * 2, a.height * 2));
  const s = SIMBOLO[p.golpe];
  if (s === undefined) return;
  // perto do chefe o símbolo ficaria escondido atrás dele: nas áreas grandes, aparece em volta
  const longe = p.raio < 150 ? [[0, 0]] : p.golpe === 'onda' ? [0, 1, 2, 3, 4, 5].flatMap(i => [0.3, 0.7].map(d => [Math.cos(i * 1.047 + d) * p.raio * d, Math.sin(i * 1.047 + d) * p.raio * d]))
    : [0, 1, 2, 3].map(i => [Math.cos(i * 1.571 + 0.785) * p.raio * 0.72, Math.sin(i * 1.571 + 0.785) * p.raio * 0.72]);
  comAlfa(pisca, () => { for (const [dx, dy] of longe) quadroGolpe('aviso', s, x + dx, y + dy, p.raio < 150 ? 2 : 1); });
}
// chão rachado de ponta a ponta; as correntes em pé são as mesmas, giradas
function trilho(x, y, pe, meia, pintar) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (pe) ctx.rotate(Math.PI / 2);
  for (let k = -meia; k < meia; k += 160) pintar(k + 80);
  ctx.restore();
}
function faixaDaCorrente(p, x, y, f, pisca) {
  trilho(x, y, p.pe, p.meia, k => comAlfa(0.25 + 0.75 * f, () => quadroGolpe('corrente', 0, k, 0)));
  comAlfa(pisca, () => {
    const [l, a] = p.pe ? [p.larg, p.meia] : [p.meia, p.larg];
    ctx.fillStyle = 'rgba(255, 110, 95, .2)'; ctx.fillRect(x - l, y - a, l * 2, a * 2);
    ctx.strokeStyle = '#ff8a7a'; ctx.lineWidth = 2; ctx.strokeRect(Math.round(x - l), Math.round(y - a), l * 2, a * 2);
  });
}

// ---------- golpes acontecendo ----------
let golpesDoForjador = [];
const DURA = { martelada: 1700, brasas: 1000, fornalha: 1300, empurrao: 900, ferro: 1500, correntes: 1300, bigorna: 1700, elo: 1300, queda: 4600 };
const receberSemGolpes = receber;
receber = m => {
  if (m.efeitos) {
    const meus = m.efeitos.filter(e => DURA[e.tipo]);
    if (meus.length) {
      golpesDoForjador.push(...meus.map(e => ({ ...e, inicio: performance.now() })));
      m = { ...m, efeitos: m.efeitos.filter(e => !DURA[e.tipo] || e.tipo === 'empurrao') };      // o clarão da onda continua em 40-mundial.js
    }
  }
  receberSemGolpes(m);
};
const arvoresSemGolpes = desenharArvores;
desenharArvores = (camX, camY) => {             // no chão, por baixo de todos
  arvoresSemGolpes(camX, camY);
  const agora = performance.now();
  if (mapa || masmorra) golpesDoForjador = [];
  golpesDoForjador = golpesDoForjador.filter(e => agora - e.inicio < DURA[e.tipo]);
  for (const m of monstros) if (m.tipo === 'forjador') for (const p of m.perigos || []) desenharAviso(p, p.x - camX, p.y - camY, agora);
  for (const e of golpesDoForjador) {
    const t = agora - e.inicio, x = e.x - camX, y = e.y - camY, some = (DURA[e.tipo] - t) / 500;
    if (e.tipo === 'martelada') comAlfa(some, () => quadroGolpe('martelada', quadroEm(t, [70, 450, 1000, 9999]), x, y, 2));
    else if (e.tipo === 'correntes') comAlfa(some, () => trilho(x, y, e.pe, e.meia, k => {
      const i = quadroEm(t, [130, 800, 9999]) + 1;
      if (!e.pe) return quadroGolpe('corrente', i, k, 0);
      quadroGolpe('corrente', 0, k, 0);         // em pé, a corrente fica bem em cima da rachadura
      if (i === 2 && IMAGEM_GOLPES.naturalWidth) ctx.drawImage(IMAGEM_GOLPES, 320, QUADROS.corrente[0], 160, 24, k - 80, -12, 160, 24);
    }));
    else if (e.tipo === 'ferro' && t > 640) comAlfa(some, () => quadroGolpe('ferro', 3, x, y - 14));
    else if (e.tipo === 'fornalha') { ctx.fillStyle = `rgba(255, 122, 47, ${0.3 * Math.max(0, 1 - t / 900)})`; ctx.beginPath(); ctx.arc(x, y, e.raio, 0, 7); ctx.fill(); }
  }
};
// sai do servidor já na ordem: quem está mais embaixo cobre quem está atrás
function golpesNaFila(camX, camY) {
  const agora = performance.now(), lista = [];
  const por = (y, pintar) => lista.push({ y, pintar });
  const jato = (nome, x, y, t, tempos) => { const i = t < 0 ? -1 : quadroEm(t, tempos); if (i >= 0) por(y, () => quadroGolpe(nome, i, x - camX, y - camY)); };
  for (const e of golpesDoForjador) {
    const t = agora - e.inicio;
    if (e.tipo === 'brasas') {
      jato('brasas', e.x, e.y + 8, t, [90, 200, 520, 800]);
      for (let i = 0; i < 3; i++) jato('brasas', e.x + Math.cos(i * 2.09 + 0.5) * 78, e.y + 8 + Math.sin(i * 2.09 + 0.5) * 70, t - 80 - i * 50, [90, 260, 420, 700]);
    } else if (e.tipo === 'fornalha') {
      for (let i = 0; i < 11; i++) {
        const r = e.raio * (i < 4 ? 0.36 : 0.78), a = i < 4 ? i * 1.571 + 0.4 : i * 0.898;
        jato('fornalha', e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, t - (i * 7 % 11) * 28, [110, 300, 620, 900]);
      }
    } else if (e.tipo === 'empurrao') {         // a poeira corre do altar até a borda
      const f = t / DURA.empurrao, r = 60 + (e.raio - 60) * f, n = Math.max(6, Math.round(r * 6.28 / 118));
      for (let i = 0; i < n; i++) {
        const x = e.x + Math.cos(i / n * 6.283) * r, y = e.y + Math.sin(i / n * 6.283) * r;
        if (Math.abs(x - heroi.x) < tela.width / 2 + 70 && Math.abs(y - heroi.y) < tela.height / 2 + 70) por(y, () => quadroGolpe('onda', Math.min(3, Math.floor(f * 4.4)), x - camX, y - camY));
      }
    } else if (e.tipo === 'ferro') {
      if (t < 280) {
        const f = t / 280, x0 = e.x0, y0 = e.y0 - 95, x = x0 + (e.x - x0) * f, y = y0 + (e.y - y0) * f;
        por(Math.max(e.y, e.y0) + 1, () => {
          ctx.save(); ctx.translate(x - camX, y - camY); ctx.rotate(Math.atan2(e.y - y0, e.x - x0)); quadroGolpe('ferro', 0, 0, 0); ctx.restore();
        });
      } else if (t < 640) por(e.y + 1, () => quadroGolpe('ferro', t < 400 ? 1 : 2, e.x - camX, e.y - camY - (t < 400 ? 14 : 0)));
    } else if (e.tipo === 'bigorna') por(e.y, () => comAlfa((DURA.bigorna - t) / 400, () => quadroGolpe('bigorna', quadroEm(t, [200, 900, 9999]) + 1, e.x - camX, e.y - camY)));
    else if (e.tipo === 'elo') por(e.y, () => comAlfa((DURA.elo - t) / 500, () => quadroGolpe('elo', 3, e.x - camX, e.y - camY + 20)));
    else if (e.tipo === 'queda') por(e.y, () => {
      const f = FOLHA_MONSTRO.forjador, i = quadroEm(t, [500, 1100, 1900, 9999]);
      if (!f.imagem.naturalWidth) return;
      comAlfa((DURA.queda - t) / 800, () => ctx.drawImage(quadroDaFolha('forjador', 4, 4 + i), Math.round(e.x - camX) - f.peX, Math.round(e.y - camY) + 30 - f.peY));
    });
  }
  for (const m of monstros) if (m.tipo === 'forjador') for (const p of m.perigos || []) if (p.golpe === 'bigorna') {
    const resta = (1 - parteDoAviso(p, agora)) * p.t;       // a bigorna aparece no alto e chega ao chão na hora do golpe
    if (resta < 500) por(p.y, () => quadroGolpe('bigorna', 0, p.x - camX, p.y - camY + 63 - resta * 0.95));
  }
  return lista;
}

// ---------- elos vivos ----------
IMAGENS.elo = telaPequena(18, 17, () => {});
ALTO_BARRA.elo = 34;
const memoriaElos = new Map();
const animadoSemElos = animado;
animado = (chave, nome, x, y, mx, my, escala, bote) => {
  if (nome !== 'elo') return animadoSemElos(chave, nome, x, y, mx, my, escala, bote);
  const agora = performance.now();
  let p = memoriaElos.get(chave);
  if (!p || agora - p.visto > 1000) memoriaElos.set(chave, p = { x: mx, y: my, ate: 0, lado: 1 });
  p.visto = agora;
  if (Math.hypot(mx - p.x, my - p.y) > 0.3) { p.ate = agora + 150; if (Math.abs(mx - p.x) > 0.3) p.lado = mx < p.x ? -1 : 1; p.x = mx; p.y = my; }
  if (bote && Math.abs(bote.x) > 0.1) p.lado = bote.x < 0 ? -1 : 1;
  const anda = agora < p.ate, passo = Math.floor(agora / 130) % 2;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y) + 20);
  ctx.fillStyle = 'rgba(0, 0, 0, .28)';
  ctx.beginPath(); ctx.ellipse(0, 0, 16, 5, 0, 0, 7); ctx.fill();
  ctx.scale(p.lado, 1);
  quadroGolpe('elo', bote ? 2 : anda ? passo : 0, 0, anda && passo ? -2 : 0);
  ctx.restore();
};

// ---------- textos por cima de todos ----------
const monstrosSemTextos = desenharMonstros;
desenharMonstros = () => {
  monstrosSemTextos();
  const ele = monstros.find(m => m.tipo === 'forjador');
  if (!ele || !lutaAqui()) return;
  const camX = heroi.x - tela.width / 2, camY = heroi.y - tela.height / 2;
  const letreiro = (texto, x, y, cor) => {
    ctx.font = 'bold 13px serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = '#0b0609';
    ctx.strokeText(texto, x, y); ctx.fillStyle = cor; ctx.fillText(texto, x, y);
  };
  ctx.save();
  if (mundial.elos) letreiro(`Protegido por ${mundial.elos} ${mundial.elos === 1 ? 'elo vivo' : 'elos vivos'}`, Math.round(ele.x - camX), Math.round(ele.y - camY) + 30 - ALTO_CHEFE.forjador - 34, '#ffd35a');
  for (const p of ele.perigos || []) if (p.golpe === 'bigorna') letreiro('Juntem-se aqui!', p.x - camX, p.y - camY - p.raio - 12, '#8fe3ff');
  ctx.restore();
};
