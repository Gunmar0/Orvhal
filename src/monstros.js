// criação, movimento e prêmio dos monstros
const { MEIO, POR_MAPA, VISAO, BASES, livre, limitar, zonaDaBase, naBase } = require('./mapa');
const { TIPOS } = require('./regras');
const { jogadores, mundo, enviar, chaveDe } = require('./estado');
const { darXP, avancar } = require('./progresso');
const { defesa } = require('./itens');
const { companheiros } = require('./grupo');

const RAIO_EXPLOSAO = 75;
const perto = (mapa, x, y, d) => [...jogadores.values()].some(j => j.classe && j.mapa === mapa && Math.hypot(x - j.x, y - j.y) < d);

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
  } while (!livre(x, y, mapa) || perto(mapa, x, y, 600) || Object.values(BASES).some(b => Math.hypot(x - b.x, y - b.y) < 250));
  const { vida, dano } = TIPOS[tipo];
  return { x, y, q, qx, qy, chefe, tipo, mapa, vida, max: vida, dano, espera: 0, rumo: 0, troca: 0, morto: 0, atacantes: new Set() };
}
const monstros = Array.from({ length: POR_MAPA * 2 }, (_, i) => criar(i));

function premiar(m) {            // todos que bateram no monstro ganham
  const ganhos = new Map();      // conexão -> parte do prêmio
  for (const ws of m.atacantes) if (jogadores.get(ws)?.ficha) ganhos.set(ws, 1);
  // companheiros de grupo que estão por perto ganham metade, mesmo sem bater
  for (const ws of [...ganhos.keys()])
    for (const [c, o] of companheiros(jogadores.get(ws)))
      if (!ganhos.has(c) && o.mapa === m.mapa && Math.abs(o.x - m.x) < VISAO && Math.abs(o.y - m.y) < VISAO) ganhos.set(c, 0.5);
  for (const [ws, parte] of ganhos) {
    const j = jogadores.get(ws), premio = TIPOS[m.tipo];
    const ouro = Math.ceil(premio.ouro * parte);
    darXP(j, Math.ceil(premio.xp * parte));
    j.ficha.ouro += ouro;
    enviar(ws, { caiuOuro: { x: m.x, y: m.y, valor: ouro } });
    avancar(ws, j, premio.missao);
    if (m.chefe) enviar(ws, { chefeCaiu: true });
  }
  if (m.sala) return;            // na masmorra o prêmio é o baú do final
  const soltar = (x, y, tipo) => mundo.itens.push({ x, y, tipo, mapa: m.mapa, tempo: 60 });
  if (m.chefe) {   // um baú que cada participante abre uma vez
    const donos = new Set([...ganhos.keys()].map(ws => chaveDe(jogadores.get(ws))));
    mundo.itens.push({ x: m.x, y: m.y, tipo: 'bau', mapa: m.mapa, tempo: 120, donos });
  } else {
    const sorte = Math.random();
    if (sorte < 0.12) soltar(m.x, m.y, sorte < 0.1 ? 'pocao' : 'arma');
  }
}

function atualizarMonstro(m, i, dt) {
  if (m.morto > 0) {
    if ((m.morto -= dt) <= 0) monstros[i] = criar(i);
    return;
  }
  m.espera -= dt;
  if (m.gelado > 0) { m.gelado -= dt; return; }     // paralisado: não anda nem ataca
  if (m.sala) return atualizarNaSala(m, dt);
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
  if (!zonaDaBase(mx, m.y) && (m.chefe || livre(mx, m.y, m.mapa))) m.x = mx; else m.troca = 0;
  if (!zonaDaBase(m.x, my) && (m.chefe || livre(m.x, my, m.mapa))) m.y = my; else m.troca = 0;
  if (alvo && dist < 36) morder(m, alvo, ws, dist);
}

// na masmorra: perseguem o mais próximo, são mais rápidos, espectros atiram e o chefe explode o chão
function atualizarNaSala(m, dt) {
  const dentro = [...jogadores].filter(([, j]) => j.classe && j.mapa === m.mapa);
  if (!dentro.length) return;
  const [ws, alvo] = dentro.sort(([, a], [, b]) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0];
  const dist = Math.hypot(alvo.x - m.x, alvo.y - m.y);
  if (m.chefe) explosaoDoChefe(m, dentro, dt);
  const atira = m.tipo === 'espectro', alcance = atira ? 170 : 36;
  if (dist > (atira ? 140 : 30)) {
    const furia = m.chefe && m.vida < m.max * 0.4 ? 1.3 : 1;      // chefe ferido fica furioso
    // se a fase demora demais, todos enfurecem e ficam mais rápidos que os jogadores
    const passo = (m.enfurecido ? 185 : TIPOS[m.tipo].vel * 1.6 * furia) * dt;
    m.x += (alvo.x - m.x) / dist * passo;
    m.y += (alvo.y - m.y) / dist * passo;
  }
  if (dist < alcance && m.espera <= 0) {
    if (atira) mundo.golpes.push({ x0: m.x, y0: m.y, x: alvo.x, y: alvo.y, mago: true, mapa: m.mapa });
    morder(m, alvo, ws, dist);
  }
}

function explosaoDoChefe(m, dentro, dt) {   // marca o chão e, depois de 1,2 s, explode
  if (m.perigo) {
    if ((m.perigo.tempo -= dt) > 0) return;
    for (const [ws, j] of dentro)
      if (Math.hypot(j.x - m.perigo.x, j.y - m.perigo.y) < RAIO_EXPLOSAO) ferir(ws, j, 45);
    mundo.efeitos.push({ x: m.perigo.x, y: m.perigo.y, mapa: m.mapa, tipo: 'meteoro' });
    m.perigo = null;
    m.proxima = m.vida < m.max * 0.4 ? 2 : 3.5;
  } else if ((m.proxima = (m.proxima ?? 3) - dt) <= 0) {
    const [, j] = dentro[Math.floor(Math.random() * dentro.length)];
    m.perigo = { x: j.x, y: j.y, tempo: 1.2 };
  }
}

function morder(m, alvo, ws, dist) {
  if (m.espera > 0) return;
  m.espera = 1;
  m.bx = (alvo.x - m.x) / (dist || 1);    // direção do bote, para a animação
  m.by = (alvo.y - m.y) / (dist || 1);
  ferir(ws, jogadores.get(ws), m.dano);
}

function ferir(ws, j, dano) {
  j.vida -= defesa(j, dano);
  if (j.vida > 0) return;
  if (j.mapa >= 10) return mundo.caiuNaMasmorra(ws, j);
  j.vida = 100;                 // morreu: perde o XP do nível e volta à base
  j.ficha.xp = 0;
  Object.assign(j, BASES[j.nacao]);
  j.ignorar = Date.now() + 500;
  j.mudou.add(j.classe);
  enviar(ws, { morreu: true });
}

module.exports = { monstros, criar, premiar, atualizarMonstro };
