const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');
const { Pool } = require('pg');

// as senhas vêm do Render (Environment), nunca do código
const TOKEN = process.env.BOT_TOKEN;
const banco = process.env.DATABASE_URL ? new Pool({ connectionString: process.env.DATABASE_URL }) : null;
if (banco) banco.on('error', e => console.error('Banco:', e.message));

// ---------- bot do Telegram: comando /start ----------
const SITE = process.env.RENDER_EXTERNAL_URL;      // o Render preenche sozinho
const SEGREDO = TOKEN ? crypto.createHash('sha256').update('webhook' + TOKEN).digest('hex') : '';
const API = process.env.TELEGRAM_API || 'https://api.telegram.org';
async function bot(metodo, dados) {
  try {
    const r = await fetch(`${API}/bot${TOKEN}/${metodo}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados) });
    const resposta = await r.json();
    if (!resposta.ok) console.error('Bot:', metodo, resposta.description);
  } catch (e) {
    console.error('Bot:', metodo, 'sem resposta');   // sem detalhes, para não expor o token
  }
}
function receberDoBot(req, res) {
  if (req.headers['x-telegram-bot-api-secret-token'] !== SEGREDO) { res.writeHead(403); return res.end(); }
  let corpo = '';
  req.on('data', parte => { corpo += parte; if (corpo.length > 100000) req.destroy(); });
  req.on('end', () => {
    res.writeHead(200);
    res.end();
    try {
      const msg = JSON.parse(corpo).message;
      if (!msg || msg.chat.type !== 'private' || !/^\/(start|jogar)/.test(msg.text || '')) return;
      bot('sendMessage', {
        chat_id: msg.chat.id,
        text: `O sol de Orvhal está morrendo, ${msg.from.first_name}.\n\n` +
          'Escolha uma nação, derrote os Cinzentos, cumpra as missões e abra o portal das Criptas.',
        reply_markup: { inline_keyboard: [[{ text: '⚔️ Jogar', web_app: { url: SITE } }]] }
      });
    } catch (e) {
      console.error('Bot: mensagem inválida');
    }
  });
}
if (TOKEN && SITE) bot('setWebhook', { url: SITE + '/telegram', secret_token: SEGREDO, allowed_updates: ['message'] });

// entrega o jogo (index.html) para o navegador
const servidor = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/telegram' && TOKEN) return receberDoBot(req, res);
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  fs.createReadStream(path.join(__dirname, 'index.html')).pipe(res);
});
const wss = new WebSocketServer({ server: servidor, maxPayload: 4096 });
const jogadores = new Map();   // conexão -> jogador
let proximoId = 1;
let itens = [], golpes = [], efeitos = [];   // vistos por todos

// ---------- mapa (igual ao do index.html) ----------
const BLOCO = 48, TAMANHO = 100, MEIO = TAMANHO * BLOCO / 2;   // MEIO também é o centro do mapa
const POR_MAPA = 129;   // 32 monstros por quadrante e 1 chefe
const VISAO = 750;      // cada jogador só recebe o que está por perto
function temPedra(c, l) {
  const borda = c <= 0 || l <= 0 || c >= TAMANHO - 1 || l >= TAMANHO - 1;
  return borda || (c * 7 + l * 13) % 23 === 0;
}
const livre = (x, y) => [[-10, 2], [10, 2], [-10, 16], [10, 16]].every(([dx, dy]) =>
  !temPedra(Math.floor((x + dx) / BLOCO), Math.floor((y + dy) / BLOCO)));
const limitar = (v, min) => Math.max(min, Math.min(min + MEIO - 1, v));
const perto = (mapa, x, y, d) => [...jogadores.values()].some(j => j.classe && j.mapa === mapa && Math.hypot(x - j.x, y - j.y) < d);

// ---------- nações e bases seguras ----------
const BASES = { brasa: { x: 168, y: MEIO }, pacto: { x: TAMANHO * BLOCO - 168, y: MEIO } };
const zonaDaBase = (x, y) => Object.values(BASES).some(b => Math.hypot(x - b.x, y - b.y) < 150);  // monstros não entram
const naBase = (x, y) => Object.values(BASES).some(b => Math.hypot(x - b.x, y - b.y) < 120);

// ---------- monstros ----------
// mapa 0: campo | mapa 1: Criptas de Vhar. Cada um tem 16 monstros e 1 chefe
const NIVEL_CRIPTAS = 3;
const TIPOS = {
  cinzento:  { vida: 40,  dano: 7,  vel: 70, xp: 25,  ouro: 5,   missao: 'cinzentos' },
  chefe:     { vida: 400, dano: 18, vel: 70, xp: 200, ouro: 100, missao: 'chefe' },
  esqueleto: { vida: 80,  dano: 12, vel: 60, xp: 45,  ouro: 10,  missao: 'esqueletos' },
  espectro:  { vida: 60,  dano: 10, vel: 95, xp: 45,  ouro: 12,  missao: 'espectros' },
  rei:       { vida: 900, dano: 28, vel: 70, xp: 400, ouro: 250, missao: 'chefe' }
};
function criar(i) {
  const mapa = Math.floor(i / POR_MAPA), k = i % POR_MAPA;
  const chefe = k === POR_MAPA - 1;
  const tipo = mapa === 0 ? (chefe ? 'chefe' : 'cinzento') : (chefe ? 'rei' : Math.floor(k / 4) % 2 ? 'espectro' : 'esqueleto');
  const q = chefe ? Math.floor(Math.random() * 4) : k % 4;
  const qx = q % 2 * MEIO, qy = Math.floor(q / 2) * MEIO;
  let x, y;
  do {
    x = qx + Math.random() * MEIO;
    y = qy + Math.random() * MEIO;
  } while (!livre(x, y) || perto(mapa, x, y, 600) || Object.values(BASES).some(b => Math.hypot(x - b.x, y - b.y) < 250));
  const { vida, dano } = TIPOS[tipo];
  return { x, y, q, qx, qy, chefe, tipo, mapa, vida, max: vida, dano, espera: 0, rumo: 0, troca: 0, morto: 0, atacantes: new Set() };
}
const monstros = Array.from({ length: POR_MAPA * 2 }, (_, i) => criar(i));
const enviar = (ws, dados) => { if (ws.readyState === 1) ws.send(JSON.stringify(dados)); };

// ---------- loja e portal ----------
const PRECOS = {               // preço do próximo nível de cada item
  pocao: f => f.pocoes < 5 ? 25 : null,
  arma: f => f.arma < 10 ? 80 * (f.arma + 1) : null,
  armadura: f => f.armadura < 5 ? 100 * (f.armadura + 1) : null
};
const NOMES = { pocao: 'pocoes', arma: 'arma', armadura: 'armadura' };
const defesa = (j, dano) => Math.round(dano * (1 - 0.08 * j.ficha.armadura) * (Date.now() < (j.escudo || 0) ? 0.5 : 1));  // armadura: 8% por nível; escudo: metade
const perTo = (j, dy, raio) => Math.hypot(j.x - BASES[j.nacao].x, j.y - (BASES[j.nacao].y + dy)) < raio;

function liberarPortal(ws, j) {  // vale para sempre depois de conquistado
  if (j.portal || j.missoes.cinzentos < MISSOES.cinzentos.meta || j.missoes.chefe < 1) return;
  j.portal = true;
  j.portalMudou = true;
  enviar(ws, { portalAberto: true });
}

// ---------- missões diárias ----------
const MISSOES = {
  cinzentos: { meta: 10, xp: 100 },
  chefe: { meta: 1, xp: 150 },
  rival: { meta: 1, xp: 100 },
  esqueletos: { meta: 8, xp: 150 },
  espectros: { meta: 8, xp: 150 }
};
const hoje = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
const missoesNovas = () => ({ dia: hoje(), cinzentos: 0, chefe: 0, rival: 0, esqueletos: 0, espectros: 0 });

function darXP(j, xp) {
  const f = j.ficha;
  f.xp += xp;
  if (f.xp >= f.nivel * 100) { f.xp = 0; f.nivel++; j.vida = 100; }
  j.mudou.add(j.classe);
}

function avancar(ws, j, nome) {
  if (j.missoes.dia !== hoje()) j.missoes = missoesNovas();
  const { meta, xp } = MISSOES[nome];
  if (j.missoes[nome] >= meta) return;
  j.missoes[nome]++;
  j.missoesMudou = true;
  if (j.missoes[nome] === meta) {
    darXP(j, xp);
    enviar(ws, { missaoFeita: xp });
  }
  liberarPortal(ws, j);
}

const chaveDe = j => j.telegramId || 'v' + j.id;

function abrirBau(ws, j, mapa) {
  const f = j.ficha;
  const ganho = { arma: f.arma < 10 ? 1 : 0, pocoes: Math.min(2, 5 - f.pocoes), ouro: mapa ? 120 : 60 };
  if (!ganho.arma) ganho.ouro += 100;
  f.arma += ganho.arma;
  f.pocoes += ganho.pocoes;
  f.ouro += ganho.ouro;
  j.mudou.add(j.classe);
  enviar(ws, { bau: ganho });
}

function premiar(m) {            // todos que bateram no monstro ganham
  for (const ws of m.atacantes) {
    const j = jogadores.get(ws);
    if (!j) continue;
    const f = j.ficha;
    if (!f) continue;
    darXP(j, TIPOS[m.tipo].xp);
    f.ouro += TIPOS[m.tipo].ouro;
    enviar(ws, { caiuOuro: { x: m.x, y: m.y, valor: TIPOS[m.tipo].ouro } });
    avancar(ws, j, TIPOS[m.tipo].missao);
    if (m.chefe) enviar(ws, { chefeCaiu: true });
  }
  const soltar = (x, y, tipo) => itens.push({ x, y, tipo, mapa: m.mapa, tempo: 60 });
  if (m.chefe) {   // um baú que cada participante abre uma vez
    const donos = new Set([...m.atacantes].map(ws => jogadores.get(ws)).filter(j => j && j.ficha).map(chaveDe));
    itens.push({ x: m.x, y: m.y, tipo: 'bau', mapa: m.mapa, tempo: 120, donos });
  } else {
    const sorte = Math.random();
    if (sorte < 0.12) soltar(m.x, m.y, sorte < 0.1 ? 'pocao' : 'arma');
  }
}

function pegarItens(dt) {
  itens = itens.filter(i => {
    if ((i.tempo -= dt) <= 0) return false;       // some após 1 minuto
    for (const [ws, j] of jogadores) {
      if (!j.classe || j.mapa !== i.mapa || Math.hypot(i.x - j.x, i.y - j.y) > (i.tipo === 'bau' ? 52 : 28)) continue;
      if (i.tipo === 'bau') {
        if (i.donos.delete(chaveDe(j))) abrirBau(ws, j, i.mapa);
        if (!i.donos.size) return false;
        continue;
      }
      if (i.tipo === 'pocao' && j.ficha.pocoes >= 5) continue;
      if (i.tipo === 'pocao') j.ficha.pocoes++;
      else j.ficha.arma++;
      j.mudou.add(j.classe);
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
    if (!j.classe || j.mapa !== m.mapa || naBase(j.x, j.y)) continue;   // a base protege
    const d = Math.hypot(j.x - m.x, j.y - m.y);
    const dentro = j.x >= m.qx && j.x < m.qx + MEIO && j.y >= m.qy && j.y < m.qy + MEIO;
    if (d < dist && ((dentro && d < 220) || (m.vida < m.max && d < 320))) { alvo = j; ws = c; dist = d; }
  }
  let vx = 0, vy = 0;
  if (alvo) {
    const vel = TIPOS[m.tipo].vel;
    if (dist > 30) { vx = (alvo.x - m.x) / dist * vel; vy = (alvo.y - m.y) / dist * vel; }
  } else {
    if (fora > 0) m.voltando = true;
    if ((m.troca -= dt) <= 0) { m.troca = 1 + Math.random() * 2; m.rumo = Math.random() * 7; }
    vx = Math.cos(m.rumo) * 35;
    vy = Math.sin(m.rumo) * 35;
  }
  let mx = m.x + vx * dt, my = m.y + vy * dt;
  if (!alvo) { mx = limitar(mx, m.qx); my = limitar(my, m.qy); }
  if (!zonaDaBase(mx, m.y) && (m.chefe || livre(mx, m.y))) m.x = mx; else m.troca = 0;
  if (!zonaDaBase(m.x, my) && (m.chefe || livre(m.x, my))) m.y = my; else m.troca = 0;
  if (alvo && dist < 36 && m.espera <= 0) {
    m.espera = 1;
    m.bx = (alvo.x - m.x) / (dist || 1);    // direção do bote, para a animação
    m.by = (alvo.y - m.y) / (dist || 1);
    const j = jogadores.get(ws);
    j.vida -= defesa(j, m.dano);
    if (j.vida <= 0) {          // morreu: perde o XP do nível e volta ao centro
      j.vida = 100;
      j.ficha.xp = 0;
      Object.assign(j, BASES[j.nacao]);
      j.ignorar = Date.now() + 500;
      j.mudou.add(j.classe);
      enviar(ws, { morreu: true });
    }
  }
}

// ---------- guerra entre nações ----------
const placar = { brasa: 0, pacto: 0 };          // zera quando o servidor reinicia
const abates = new Map();                       // evita ganhar XP do mesmo rival em sequência

const poder = j => (j.classe === 'mago' ? 10 : 8) + j.ficha.nivel * 2 + j.ficha.arma * 2;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const rivaisDe = j => [...jogadores].filter(([, o]) => o.classe && o.mapa === j.mapa && o.nacao !== j.nacao && !naBase(o.x, o.y));

function ferirRival(j, ws, o, dano) {   // entre jogadores o dano é metade
  o.vida -= defesa(o, dano / 2);
  if (o.vida > 0) return;
  placar[j.nacao]++;
  const chave = j.telegramId + '>' + o.telegramId;
  if (o.telegramId && Date.now() - (abates.get(chave) || 0) > 60000) {
    abates.set(chave, Date.now());
    darXP(j, 50);
    for (const [c, p] of jogadores) if (p === j) avancar(c, j, 'rival');
  }
  o.vida = 100;                    // na guerra, quem cai não perde XP
  Object.assign(o, BASES[o.nacao]);
  o.ignorar = Date.now() + 500;
  for (const [c, p] of jogadores) if (p === j) enviar(c, { abateu: o.nome });
  enviar(ws, { morreu: true, por: j.nome });
}

function ferirMonstro(ws, m, dano) {
  m.vida -= dano;
  m.atacantes.add(ws);
  if (m.vida > 0) return;
  premiar(m);
  const i = monstros.indexOf(m);
  if (m.chefe) m.morto = 60;
  else monstros[i] = criar(i);
}

function duelar(j) {             // devolve true se havia um rival ao alcance
  const mago = j.classe === 'mago';
  const rival = rivaisDe(j).find(([, o]) => dist(j, o) < (mago ? 160 : 72));
  if (!rival) return false;
  const [ws, o] = rival;
  j.espera = mago ? 0.9 : 0.6;
  golpes.push({ x0: j.x, y0: j.y, x: o.x, y: o.y, mago, mapa: j.mapa });
  ferirRival(j, ws, o, poder(j));
  return true;
}

function atacar(ws, j, dt) {
  j.espera -= dt;
  if (!j.classe || j.espera > 0 || naBase(j.x, j.y)) return;
  if (duelar(j)) return;          // rivais têm prioridade sobre monstros
  const mago = j.classe === 'mago';
  const m = monstros.find(m => m.mapa === j.mapa && !m.morto && !m.voltando && dist(j, m) < (mago ? 160 : 60));
  if (!m) return;
  j.espera = mago ? 0.9 : 0.6;
  golpes.push({ x0: j.x, y0: j.y, x: m.x, y: m.y, mago, mapa: j.mapa });
  ferirMonstro(ws, m, poder(j));
}

// ---------- habilidades ----------
const HABILIDADES = {          // recarga em segundos
  guerreiro: [{ nivel: 2, recarga: 6 }, { nivel: 5, recarga: 15 }],   // Giro, Escudo
  mago:      [{ nivel: 2, recarga: 6 }, { nivel: 5, recarga: 15 }]    // Bola de fogo, Cura
};

function explodir(ws, j, centro, raio, dano) {   // fere tudo dentro do raio
  for (const m of monstros.filter(m => m.mapa === j.mapa && !m.morto && !m.voltando && dist(centro, m) < raio)) ferirMonstro(ws, m, dano);
  for (const [c, o] of rivaisDe(j).filter(([, o]) => dist(centro, o) < raio)) ferirRival(j, c, o, dano);
}

function usarHabilidade(ws, j, n) {
  const h = j.classe && HABILIDADES[j.classe][n];
  if (!h || j.ficha.nivel < h.nivel) return;
  const chave = j.classe + n;
  if (Date.now() < (j.recargas[chave] || 0)) return;
  const efeito = { x: j.x, y: j.y, mapa: j.mapa };

  if (j.classe === 'guerreiro' && n === 0) {          // Giro: dano em volta
    if (naBase(j.x, j.y)) return enviar(ws, { protegido: true });
    efeito.tipo = 'giro';
    explodir(ws, j, j, 100, Math.round(poder(j) * 1.8));
  } else if (j.classe === 'guerreiro') {              // Escudo: metade do dano por 5 s
    j.escudo = Date.now() + 5000;
    efeito.tipo = 'escudo';
  } else if (n === 0) {                               // Bola de fogo no inimigo mais próximo
    if (naBase(j.x, j.y)) return enviar(ws, { protegido: true });
    const alvos = [...monstros.filter(m => m.mapa === j.mapa && !m.morto && !m.voltando), ...rivaisDe(j).map(([, o]) => o)];
    const alvo = alvos.filter(a => dist(j, a) < 220).sort((a, b) => dist(j, a) - dist(j, b))[0];
    if (!alvo) return enviar(ws, { semAlvo: true });
    Object.assign(efeito, { tipo: 'fogo', x0: j.x, y0: j.y, x: alvo.x, y: alvo.y });
    explodir(ws, j, { x: alvo.x, y: alvo.y }, 90, Math.round(poder(j) * 2));
  } else {                                            // Cura
    if (j.vida >= 100) return;
    j.vida = Math.min(100, j.vida + 45);
    efeito.tipo = 'cura';
  }
  j.recargas[chave] = Date.now() + h.recarga * 1000;
  efeitos.push(efeito);
  enviar(ws, { usou: { n, classe: j.classe, recarga: h.recarga } });
}

// ---------- quem é o jogador ----------
function validar(initData) {     // confere a assinatura enviada pelo Telegram
  if (!TOKEN || !initData) return null;
  const dados = new URLSearchParams(initData);
  const hash = dados.get('hash');
  dados.delete('hash');
  const texto = [...dados].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const chave = crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest();
  if (crypto.createHmac('sha256', chave).update(texto).digest('hex') !== hash) return null;
  if (Date.now() / 1000 - Number(dados.get('auth_date')) > 86400) return null;
  try { return JSON.parse(dados.get('user')); } catch (e) { return null; }
}

// ---------- banco de dados ----------
const pronto = banco ? banco.query(`CREATE TABLE IF NOT EXISTS fichas (
  telegram_id BIGINT, classe TEXT, nivel INT, xp INT, arma INT, pocoes INT,
  PRIMARY KEY (telegram_id, classe))`)
  .then(() => banco.query('ALTER TABLE fichas ADD COLUMN IF NOT EXISTS ouro INT NOT NULL DEFAULT 0'))
  .then(() => banco.query('ALTER TABLE fichas ADD COLUMN IF NOT EXISTS armadura INT NOT NULL DEFAULT 0')) : Promise.resolve();
const prontoNacao = banco ? pronto.then(() => banco.query('CREATE TABLE IF NOT EXISTS nacoes (telegram_id BIGINT PRIMARY KEY, nacao TEXT)')) : Promise.resolve();
prontoNacao.catch(e => console.error('Tabela de nações:', e.message));
async function carregarNacao(telegramId) {
  if (!banco || !telegramId) return null;
  await prontoNacao;
  const r = await banco.query('SELECT nacao FROM nacoes WHERE telegram_id = $1', [telegramId]);
  return r.rows[0] ? r.rows[0].nacao : null;
}
pronto.catch(e => console.error('Não consegui abrir o banco:', e.message));
const nova = () => ({ nivel: 1, xp: 0, arma: 0, pocoes: 0, ouro: 0, armadura: 0 });

async function carregar(telegramId) {
  const fichas = { guerreiro: nova(), mago: nova() };
  if (!banco || !telegramId) return fichas;
  await pronto;
  const r = await banco.query('SELECT classe, nivel, xp, arma, pocoes, ouro, armadura FROM fichas WHERE telegram_id = $1', [telegramId]);
  for (const { classe, ...f } of r.rows) fichas[classe] = f;
  return fichas;
}

const tabelaMissoes = banco ? pronto.then(() => banco.query('CREATE TABLE IF NOT EXISTS missoes (telegram_id BIGINT PRIMARY KEY, progresso TEXT)')) : Promise.resolve();
tabelaMissoes.catch(e => console.error('Tabela de missões:', e.message));
async function carregarMissoes(telegramId) {
  if (!banco || !telegramId) return missoesNovas();
  await tabelaMissoes;
  const r = await banco.query('SELECT progresso FROM missoes WHERE telegram_id = $1', [telegramId]);
  const m = r.rows[0] && JSON.parse(r.rows[0].progresso);
  return m && m.dia === hoje() ? { ...missoesNovas(), ...m } : missoesNovas();
}

const tabelaPortais = banco ? pronto.then(() => banco.query('CREATE TABLE IF NOT EXISTS portais (telegram_id BIGINT PRIMARY KEY)')) : Promise.resolve();
tabelaPortais.catch(e => console.error('Tabela de portais:', e.message));
async function carregarPortal(telegramId) {
  if (!banco || !telegramId) return false;
  await tabelaPortais;
  const r = await banco.query('SELECT 1 FROM portais WHERE telegram_id = $1', [telegramId]);
  return r.rows.length > 0;
}

async function salvar(j) {
  if (!banco || !j.telegramId) return;
  if (j.portalMudou) {
    j.portalMudou = false;
    try {
      await banco.query('INSERT INTO portais VALUES ($1) ON CONFLICT (telegram_id) DO NOTHING', [j.telegramId]);
    } catch (e) {
      j.portalMudou = true;
      console.error('Erro ao salvar portal:', e.message);
    }
  }
  if (j.missoesMudou) {
    j.missoesMudou = false;
    try {
      await banco.query('INSERT INTO missoes VALUES ($1, $2) ON CONFLICT (telegram_id) DO UPDATE SET progresso = $2',
        [j.telegramId, JSON.stringify(j.missoes)]);
    } catch (e) {
      j.missoesMudou = true;
      console.error('Erro ao salvar missões:', e.message);
    }
  }
  for (const classe of [...j.mudou]) {
    j.mudou.delete(classe);
    const f = j.fichas[classe];
    try {
      await banco.query(`INSERT INTO fichas (telegram_id, classe, nivel, xp, arma, pocoes, ouro, armadura)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT (telegram_id, classe) DO UPDATE SET nivel = $3, xp = $4, arma = $5, pocoes = $6, ouro = $7, armadura = $8`,
        [j.telegramId, classe, f.nivel, f.xp, f.arma, f.pocoes, f.ouro, f.armadura]);
    } catch (e) {
      j.mudou.add(classe);        // tenta de novo depois
      console.error('Erro ao salvar:', e.message);
    }
  }
}
setInterval(() => jogadores.forEach(salvar), 10000);
process.on('SIGTERM', async () => {             // salva antes de o Render reiniciar
  await Promise.all([...jogadores.values()].map(salvar));
  process.exit(0);
});

// ---------- conexões ----------
wss.on('connection', ws => {
  const id = proximoId++;
  let entrando = false;
  ws.on('error', () => {});
  ws.on('message', async dados => {
    try {
      const m = JSON.parse(dados);
      let j = jogadores.get(ws);
      if (!j) {                                   // primeira mensagem: identificação
        if (typeof m.auth !== 'string' || entrando) return;
        entrando = true;
        const user = validar(m.auth);
        const telegramId = user ? user.id : null;
        for (const [outra, o] of jogadores) {     // mesma conta em outro aparelho
          if (!telegramId || o.telegramId !== telegramId) continue;
          jogadores.delete(outra);
          await salvar(o);
          outra.close(4000);
        }
        const fichas = await carregar(telegramId);
        const nacao = await carregarNacao(telegramId);
        const missoes = await carregarMissoes(telegramId);
        const portal = await carregarPortal(telegramId);
        if (ws.readyState !== 1) return;
        jogadores.set(ws, { id, telegramId, nacao, fichas, missoes, portal, mapa: 0, recargas: {}, mudou: new Set(), x: MEIO, y: MEIO, vida: 100,
          espera: 0, ignorar: 0, classe: null, ficha: null,
          nome: String((user && user.first_name) || 'Viajante').slice(0, 16) });
        enviar(ws, { entrou: { nacao } });
        liberarPortal(ws, jogadores.get(ws));
        if (!telegramId || !banco) enviar(ws, { convidado: true });
        return;
      }
      if (m.nacao) {                              // a escolha é feita uma única vez
        if (j.nacao || !Object.hasOwn(BASES, m.nacao)) return;
        if (banco && j.telegramId) {
          await banco.query('INSERT INTO nacoes VALUES ($1, $2) ON CONFLICT (telegram_id) DO NOTHING', [j.telegramId, m.nacao]);
          j.nacao = await carregarNacao(j.telegramId);
        } else j.nacao = m.nacao;
        enviar(ws, { entrou: { nacao: j.nacao } });
        return;
      }
      if (m.chat !== undefined) {
        const texto = String(m.chat).trim().slice(0, 80);
        // só quem entrou pelo Telegram fala, no máximo 1 mensagem a cada 2 segundos
        if (!j.telegramId) return enviar(ws, { semChat: true });
        if (!texto || !j.nacao || Date.now() - (j.falou || 0) < 2000) return;
        j.falou = Date.now();
        for (const c of jogadores.keys()) enviar(c, { fala: { nome: j.nome, nacao: j.nacao, texto } });
        return;
      }
      if (m.habilidade !== undefined) return usarHabilidade(ws, j, Number(m.habilidade));
      if (m.comprar !== undefined) {             // só perto do mercador
        const item = String(m.comprar);
        if (!j.ficha || !Object.hasOwn(PRECOS, item) || !perTo(j, 80, 90)) return;
        const preco = PRECOS[item](j.ficha);
        if (preco === null || j.ficha.ouro < preco) return;
        j.ficha.ouro -= preco;
        j.ficha[NOMES[item]]++;
        j.mudou.add(j.classe);
        return;
      }
      if (m.viajar !== undefined) {              // só atravessando o portal
        const destino = m.viajar === 1 ? 1 : 0;
        if (!j.classe || destino === j.mapa || !perTo(j, -80, 70)) return;
        if (destino === 1 && (j.ficha.nivel < NIVEL_CRIPTAS || !j.portal)) return;
        j.mapa = destino;
        Object.assign(j, BASES[j.nacao]);
        j.ignorar = Date.now() + 500;
        j.ultimo = Date.now();
        return;
      }
      if (m.pocao) {
        if (j.ficha && j.ficha.pocoes > 0 && j.vida < 100) {
          j.ficha.pocoes--;
          j.vida = Math.min(100, j.vida + 40);
          j.mudou.add(j.classe);
        }
        return;
      }
      if (!Number.isFinite(m.x) || !Number.isFinite(m.y)) return;
      const classe = j.nacao && ['mago', 'guerreiro'].includes(m.classe) ? m.classe : null;
      if (classe !== j.classe) { j.classe = classe; j.ficha = classe && j.fichas[classe]; j.vida = 100; j.mapa = 0; if (classe) Object.assign(j, BASES[j.nacao]); j.ignorar = Date.now() + 500; j.ultimo = Date.now(); }
      const agora = Date.now();
      if (classe && agora > j.ignorar) {
        // ninguém anda mais rápido que o herói (160 por segundo, com folga para atrasos)
        const limite = 240 * Math.min((agora - (j.ultimo || agora)) / 1000, 1) + 40;
        if (Math.hypot(m.x - j.x, m.y - j.y) <= limite && livre(m.x, m.y)) { j.x = m.x; j.y = m.y; }
        else enviar(ws, { corrigir: { x: j.x, y: j.y } });
        j.ultimo = agora;
      }
    } catch (e) {
      console.error('Erro na conexão:', e.message);
      ws.close();
    }
  });
  ws.on('close', () => {
    const j = jogadores.get(ws);
    jogadores.delete(ws);
    if (j) salvar(j);
  });
});

let antes = Date.now();
setInterval(() => {
  const agora = Date.now(), dt = Math.min((agora - antes) / 1000, 0.1);
  antes = agora;
  for (const [ws, j] of jogadores) atacar(ws, j, dt);
  monstros.forEach((m, i) => atualizarMonstro(m, i, dt));
  pegarItens(dt);
  const chefes = [0, 1].map(mapa => monstros[mapa * POR_MAPA + POR_MAPA - 1]);
  const lista = monstros.map(({ x, y, chefe, tipo, mapa, vida, max, morto, espera, bx, by }, id) => ({ id, x, y, chefe, tipo, mapa,
    vida: Math.max(0, vida), max, morto, bote: espera > 0.75 ? { x: bx, y: by } : null }));
  const todos = [...jogadores.values()].filter(j => j.classe);
  for (const c of wss.clients) {
    const eu = jogadores.get(c);
    if (!eu) continue;
    const ve = (a, b) => Math.abs(a.x - b.x) < VISAO && Math.abs(a.y - b.y) < VISAO;
    const chefe = chefes[eu.mapa];
    const outros = todos.filter(j => j !== eu && j.mapa === eu.mapa && ve(eu, j)).map(({ id, x, y, classe, nome, nacao, vida }) => ({ id, x, y, classe, nome, nacao, vida }));
    const ficha = eu.ficha && { ...eu.ficha, vida: eu.vida, classe: eu.classe };
    enviar(c, { portal: eu.portal, mapa: eu.mapa, monstros: lista.filter(m => m.mapa === eu.mapa && !m.morto && ve(eu, m)),
      chefao: { q: chefe.q, x: chefe.x, y: chefe.y, morto: chefe.morto > 0 }, jogadores: outros, placar, eu: ficha,
      itens: itens.filter(i => i.mapa === eu.mapa && ve(eu, i) && (i.tipo !== 'bau' || i.donos.has(chaveDe(eu))))
        .map(({ x, y, tipo }) => ({ x, y, tipo })),
      golpes: golpes.filter(g => g.mapa === eu.mapa && ve(eu, g)),
      efeitos: efeitos.filter(g => g.mapa === eu.mapa && ve(eu, g)),
      missoes: eu.missoes.dia === hoje() ? eu.missoes : missoesNovas() });
  }
  golpes = [];
  efeitos = [];
}, 66);

const porta = process.env.PORT || 3000;
servidor.listen(porta, () => console.log('Jogo rodando em http://localhost:' + porta));
