const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

// entrega o jogo (index.html) para o navegador
const servidor = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  fs.createReadStream(path.join(__dirname, 'index.html')).pipe(res);
});
const wss = new WebSocketServer({ server: servidor, maxPayload: 512 });
const jogadores = new Map();   // conexão -> jogador
let proximoId = 1;
let itens = [], golpes = [];   // vistos por todos

// ---------- mapa (igual ao do index.html) ----------
const BLOCO = 48, TAMANHO = 30, MEIO = TAMANHO * BLOCO / 2;
function temPedra(c, l) {
  const borda = c <= 0 || l <= 0 || c >= TAMANHO - 1 || l >= TAMANHO - 1;
  return borda || (c * 7 + l * 13) % 23 === 0;
}
const livre = (x, y) => [[-10, 2], [10, 2], [-10, 16], [10, 16]].every(([dx, dy]) =>
  !temPedra(Math.floor((x + dx) / BLOCO), Math.floor((y + dy) / BLOCO)));
const limitar = (v, min) => Math.max(min, Math.min(min + MEIO - 1, v));
const perto = (x, y, d) => [...jogadores.values()].some(j => j.classe && Math.hypot(x - j.x, y - j.y) < d);

// ---------- monstros ----------
function criar(i) {
  const chefe = i === 16;
  const q = chefe ? Math.floor(Math.random() * 4) : i % 4;
  const qx = q % 2 * MEIO, qy = Math.floor(q / 2) * MEIO;
  let x, y;
  do {
    x = qx + Math.random() * MEIO;
    y = qy + Math.random() * MEIO;
  } while (!livre(x, y) || perto(x, y, 250));
  const vida = chefe ? 400 : 40;
  return { x, y, q, qx, qy, chefe, vida, max: vida, dano: chefe ? 18 : 7, espera: 0, rumo: 0, troca: 0, morto: 0, atacantes: new Set() };
}
const monstros = Array.from({ length: 17 }, (_, i) => criar(i));
const enviar = (ws, dados) => { if (ws.readyState === 1) ws.send(JSON.stringify(dados)); };

function premiar(m) {            // todos que bateram no monstro ganham
  for (const ws of m.atacantes) {
    const j = jogadores.get(ws);
    if (!j) continue;
    enviar(ws, { premio: { xp: m.chefe ? 200 : 25, chefe: m.chefe } });
  }
  const soltar = (x, y, tipo) => itens.push({ x, y, tipo, tempo: 60 });
  if (m.chefe) {   // um prêmio de cada tipo para cada participante
    [...m.atacantes].forEach((_, k) => { soltar(m.x - 30, m.y + k * 20, 'arma'); soltar(m.x + 30, m.y + k * 20, 'pocao'); });
  } else {
    const sorte = Math.random();
    if (sorte < 0.12) soltar(m.x, m.y, sorte < 0.1 ? 'pocao' : 'arma');
  }
}

function pegarItens(dt) {
  itens = itens.filter(i => {
    if ((i.tempo -= dt) <= 0) return false;       // some após 1 minuto
    for (const [ws, j] of jogadores) {
      if (!j.classe || Math.hypot(i.x - j.x, i.y - j.y) > 28) continue;
      if (i.tipo === 'pocao' && j.pocoes >= 5) continue;
      if (i.tipo === 'pocao') j.pocoes++;
      enviar(ws, { pegou: i.tipo });
      return false;                               // quem chega primeiro leva
    }
    return true;
  });
}

function atualizarMonstro(m, i, dt) {
  if (m.morto > 0) {
    if ((m.morto -= dt) <= 0) monstros[i] = criar(i);
    return;
  }
  m.espera -= dt;
  const fora = Math.hypot(m.x - limitar(m.x, m.qx), m.y - limitar(m.y, m.qy));
  if (fora > 150) m.voltando = true;
  if (m.voltando) {
    const cx = m.qx + MEIO / 2 - m.x, cy = m.qy + MEIO / 2 - m.y, d = Math.hypot(cx, cy) || 1;
    m.x += cx / d * 140 * dt;
    m.y += cy / d * 140 * dt;
    if (fora === 0) { m.voltando = false; m.vida = m.max; m.atacantes.clear(); }
    return;
  }
  // escolhe o jogador mais próximo que pode ser perseguido
  let alvo = null, ws = null, dist = Infinity;
  for (const [c, j] of jogadores) {
    if (!j.classe) continue;
    const d = Math.hypot(j.x - m.x, j.y - m.y);
    const dentro = j.x >= m.qx && j.x < m.qx + MEIO && j.y >= m.qy && j.y < m.qy + MEIO;
    if (d < dist && ((dentro && d < 220) || (m.vida < m.max && d < 320))) { alvo = j; ws = c; dist = d; }
  }
  let vx = 0, vy = 0;
  if (alvo) {
    if (dist > 30) { vx = (alvo.x - m.x) / dist * 70; vy = (alvo.y - m.y) / dist * 70; }
  } else {
    if (fora > 0) m.voltando = true;
    if ((m.troca -= dt) <= 0) { m.troca = 1 + Math.random() * 2; m.rumo = Math.random() * 7; }
    vx = Math.cos(m.rumo) * 35;
    vy = Math.sin(m.rumo) * 35;
  }
  let mx = m.x + vx * dt, my = m.y + vy * dt;
  if (!alvo) { mx = limitar(mx, m.qx); my = limitar(my, m.qy); }
  if (m.chefe || livre(mx, m.y)) m.x = mx;
  if (m.chefe || livre(m.x, my)) m.y = my;
  if (alvo && dist < 36 && m.espera <= 0) {
    m.espera = 1;
    enviar(ws, { dano: m.dano });
  }
}

function atacar(ws, j, dt) {
  j.espera -= dt;
  if (!j.classe || j.espera > 0) return;
  const mago = j.classe === 'mago';
  const m = monstros.find(m => !m.morto && !m.voltando && Math.hypot(j.x - m.x, j.y - m.y) < (mago ? 160 : 45));
  if (!m) return;
  j.espera = mago ? 0.9 : 0.6;
  m.vida -= (mago ? 10 : 8) + j.nivel * 2 + j.arma * 2;
  m.atacantes.add(ws);
  golpes.push({ x0: j.x, y0: j.y, x: m.x, y: m.y, mago });
  if (m.vida <= 0) {
    premiar(m);
    const i = monstros.indexOf(m);
    if (m.chefe) m.morto = 60;
    else monstros[i] = criar(i);
  }
}

// ---------- conexões ----------
const numero = (v, max) => Math.max(0, Math.min(max, Number(v) || 0));
wss.on('connection', ws => {
  const id = proximoId++;
  ws.on('error', () => {});
  ws.on('message', dados => {
    try {
      const m = JSON.parse(dados);
      if (!Number.isFinite(m.x) || !Number.isFinite(m.y)) return;
      const j = jogadores.get(ws) || { id, espera: 0 };
      Object.assign(j, {
        x: m.x, y: m.y,
        classe: ['mago', 'guerreiro'].includes(m.classe) ? m.classe : null,
        nome: String(m.nome).slice(0, 16),
        nivel: numero(m.nivel, 100), arma: numero(m.arma, 100), pocoes: numero(m.pocoes, 5)
      });
      jogadores.set(ws, j);
    } catch (e) {}
  });
  ws.on('close', () => jogadores.delete(ws));
});

let antes = Date.now();
setInterval(() => {
  const agora = Date.now(), dt = Math.min((agora - antes) / 1000, 0.1);
  antes = agora;
  for (const [ws, j] of jogadores) atacar(ws, j, dt);
  monstros.forEach((m, i) => atualizarMonstro(m, i, dt));
  pegarItens(dt);
  const lista = monstros.map(({ x, y, q, chefe, vida, max, morto }) => ({ x, y, q, chefe, vida: Math.max(0, vida), max, morto }));
  const todos = [...jogadores.values()].filter(j => j.classe);
  for (const c of wss.clients) {
    const eu = jogadores.get(c);
    enviar(c, { monstros: lista, jogadores: todos.filter(j => j !== eu), itens, golpes });
  }
  golpes = [];
}, 66);

const porta = process.env.PORT || 3000;
servidor.listen(porta, () => console.log('Jogo rodando em http://localhost:' + porta));
