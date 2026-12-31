// criação, movimento e prêmio dos monstros
const { MEIO, POR_MAPA, VISAO, BASES, livre, limitar, zonaDaBase, naBase, naTregua } = require('./mapa');
const { MAPAS, TIPOS, MASMORRAS, xpPara } = require('./regras');
const { jogadores, mundo, enviar, chaveDe, vidaMax } = require('./estado');
const { imortal, invisivel } = require('./poderes');
const { darXP, avancar } = require('./progresso');
const { defesa } = require('./itens');
const { companheiros } = require('./grupo');
const { largar } = require('./raros');
const conquistas = require('./conquistas');
const inventario = require('./inventario');
const ajustes = require('./ajustes');
const historia = require('./historia');
const pontos = require('./pontos');
const { cair } = require('./morte');
const { MATERIAIS } = require('./regras');

const perto = (mapa, x, y, d) => [...jogadores.values()].some(j => j.classe && j.mapa === mapa && Math.hypot(x - j.x, y - j.y) < d);

// Campo: perto das bases os Cinzentos são fracos, para quem está começando; quanto mais longe, mais fortes (até 3,5 vezes a vida
// e 2,25 vezes o dano), e o prêmio chega ao dobro (/premiocampo): perto do que
// as Criptas pagam, para valer a pena seguir para os próximos mapas. O /forcacampo aumenta ou diminui essa força extra
const CAMPO_FORTE = { perto: 800, longe: 1700, vida: 2.5, dano: 1.25, chefe: 0.5, fracos: 32 };
const distanciaDaBase = (x, y) => Math.min(...Object.values(BASES).map(b => Math.hypot(x - b.x, y - b.y)));
function forcaNoCampo(x, y, chefe) {      // quanto multiplicar a vida, o dano e o prêmio (XP e ouro)
  const ajuste = ajustes.valores.forcaCampo / 100, { perto, longe } = CAMPO_FORTE;
  if (chefe) return { vida: 1 + CAMPO_FORTE.chefe * ajuste, dano: 1, premio: 1 + CAMPO_FORTE.chefe * ajuste };
  const base = distanciaDaBase(x, y);
  const parte = Math.max(0, Math.min(1, (base - perto) / (longe - perto))) * ajuste;
  return { vida: 1 + CAMPO_FORTE.vida * parte, dano: 1 + CAMPO_FORTE.dano * parte, premio: 1 + (ajustes.valores.premioCampo / 100 - 1) * parte };
}

function criar(i) {
  const mapa = Math.floor(i / POR_MAPA), k = i % POR_MAPA;
  const chefe = k === POR_MAPA - 1;
  const tipos = MAPAS[mapa].monstros;
  const tipo = chefe ? MAPAS[mapa].chefe : tipos[Math.floor(k / 4) % tipos.length];
  const q = chefe ? Math.floor(Math.random() * 4) : k % 4;
  const qx = q % 2 * MEIO, qy = Math.floor(q / 2) * MEIO;
  const facil = mapa === 0 && k < CAMPO_FORTE.fracos;          // estes sempre nascem perto de uma base, para os iniciantes
  let x, y, vez = 0;
  do {
    vez++;
    x = qx + Math.random() * MEIO;
    y = qy + Math.random() * MEIO;
  } while (!livre(x, y, mapa) || (MASMORRAS.some(d => d.mapa && d.mapa === mapa) && Math.hypot(x - MEIO, y - MEIO) < 300) || perto(mapa, x, y, facil && vez > 100 ? 300 : 600) || (facil && vez < 400 && distanciaDaBase(x, y) > CAMPO_FORTE.perto) || Object.values(BASES).some(b => Math.hypot(x - b.x, y - b.y) < 250));
  const extra = mapa === 0 ? forcaNoCampo(x, y, chefe) : { vida: 1, dano: 1, premio: 1 };
  const vida = Math.round(TIPOS[tipo].vida * extra.vida), dano = Math.round(TIPOS[tipo].dano * MAPAS[mapa].forca * extra.dano);
  return { fator: extra.premio, x, y, q, qx, qy, chefe, tipo, mapa, vida, max: vida, dano, espera: 0, rumo: 0, troca: 0, morto: 0, atacantes: new Set() };
}
// segundos até o chefe voltar: o do Campo demora mais (e deixa uma lápide)
const esperaDoChefe = m => m.mapa === 0 && !m.sala ? ajustes.valores.tempoChefe * 60 : 60;
const monstros = Array.from({ length: POR_MAPA * MAPAS.length }, (_, i) => criar(i));
// refaz os monstros do Campo que não estão lutando (o /forcacampo mudou, ou o ajuste guardado acabou de chegar do banco)
function refazerCampo() {
  for (let i = 0; i < POR_MAPA; i++) if (!monstros[i].morto && !monstros[i].atacantes.size) monstros[i] = criar(i);
}
ajustes.tabela.then(() => { if (ajustes.valores.forcaCampo !== 100 || ajustes.valores.premioCampo !== 200) refazerCampo(); });

function premiar(m) {            // todos que bateram no monstro ganham
  const ganhos = new Map();      // conexão -> parte do prêmio
  for (const ws of m.atacantes) if (jogadores.get(ws)?.ficha) ganhos.set(ws, 1);
  // companheiros de grupo que estão por perto ganham metade, mesmo sem bater
  for (const ws of [...ganhos.keys()])
    for (const [c, o] of companheiros(jogadores.get(ws)))
      if (!ganhos.has(c) && o.mapa === m.mapa && Math.abs(o.x - m.x) < VISAO && Math.abs(o.y - m.y) < VISAO) ganhos.set(c, 0.5);
  for (const [ws, parte] of ganhos) {
    const j = jogadores.get(ws), premio = TIPOS[m.tipo];
    const fator = parte * (m.fator || 1) * pontos.bonusDe(j), ouro = Math.ceil(premio.ouro * fator);   // chefes de masmorra pagam menos
    darXP(j, Math.ceil(premio.xp * fator));
    j.ficha.ouro += ouro;
    enviar(ws, { caiuOuro: { x: m.x, y: m.y, valor: ouro } });
    avancar(ws, j, premio.missao);
    if (!m.chefe) conquistas.contar(j, 'abates');
    else if (!m.sala) { conquistas.contar(j, 'chefes'); conquistas.contar(j, 'chefe_' + m.mapa); }
    largar(ws, j, m, parte);
    if (MATERIAIS[m.tipo] && Math.random() * 100 < ajustes.valores.chanceMaterial * parte) {
      inventario.ganharMaterial(j.ficha, m.tipo);
      j.mudou.add(j.classe);
      conquistas.contar(j, 'materiais');
      enviar(ws, { material: m.tipo });
    }
    if (m.chefe) enviar(ws, { chefeCaiu: esperaDoChefe(m) });
    historia.abate(ws, j, m);        // depois do aviso do chefe, para a fala dele ficar na tela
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
    m.perigos = m.mira = null;                 // desistiu da luta: cancela os ataques
    const cx = m.qx + MEIO / 2 - m.x, cy = m.qy + MEIO / 2 - m.y, d = Math.hypot(cx, cy) || 1;
    m.x += cx / d * 140 * dt;
    m.y += cy / d * 140 * dt;
    if (fora === 0) { m.voltando = false; m.vida = m.max; m.atacantes.clear(); }
    return;
  }
  if (m.chefe) {                                 // chefes do campo e das Criptas
    const perto = [...jogadores].filter(([, j]) => j.classe && !j.morto && !invisivel(j) && j.mapa === m.mapa && !naBase(j.x, j.y) &&
      Math.hypot(j.x - m.x, j.y - m.y) < (m.vida < m.max ? 320 : 240));
    habilidadesDoChefe(m, perto, dt);
    if (m.conjurando > 0) return;                // parado enquanto prepara o pisão
  }
  // escolhe o jogador mais próximo que pode ser perseguido
  let alvo = null, ws = null, dist = Infinity;
  for (const [c, j] of jogadores) {
    if (!j.classe || j.morto || invisivel(j) || j.mapa !== m.mapa || naBase(j.x, j.y)) continue;   // a base protege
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
  if (!zonaDaBase(mx, m.y, m.mapa) && (m.chefe || livre(mx, m.y, m.mapa))) m.x = mx; else m.troca = 0;
  if (!zonaDaBase(m.x, my, m.mapa) && (m.chefe || livre(m.x, my, m.mapa))) m.y = my; else m.troca = 0;
  if (alvo && dist < 36) morder(m, alvo, ws, dist);
}

// na masmorra: perseguem o mais próximo, são mais rápidos, espectros atiram e o chefe explode o chão
function atualizarNaSala(m, dt) {
  const dentro = [...jogadores].filter(([, j]) => j.classe && !j.morto && !invisivel(j) && j.mapa === m.mapa);
  if (!dentro.length) return;
  const [ws, alvo] = dentro.sort(([, a], [, b]) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0];
  const dist = Math.hypot(alvo.x - m.x, alvo.y - m.y);
  if (m.chefe) habilidadesDoChefe(m, dentro, dt);
  if (m.conjurando > 0) return;
  const atira = m.tipo === 'espectro' || m.tipo === 'arauto', alcance = atira ? 170 : 36;
  if (dist > (atira ? 140 : 30)) {
    const furia = m.chefe && m.vida < m.max * 0.4 ? 1.3 : 1;      // chefe ferido fica furioso
    // se a fase demora demais, todos enfurecem e ficam mais rápidos que os jogadores
    const passo = (m.enfurecido ? 185 : Math.min(145, TIPOS[m.tipo].vel * 1.6) * furia) * dt;
    m.x += (alvo.x - m.x) / dist * passo;
    m.y += (alvo.y - m.y) / dist * passo;
  }
  if (dist < alcance && m.espera <= 0) {
    if (atira) mundo.golpes.push({ x0: m.x, y0: m.y, x: alvo.x, y: alvo.y, mago: true, mapa: m.mapa });
    morder(m, alvo, ws, dist);
  }
}

// ---------- habilidades dos chefes: uma em área e uma em um único alvo ----------
// raio: tamanho do círculo | aviso: segundos para escapar | espera: intervalo entre usos
const CHEFES = {
  campo:    { area: { tipo: 'pisao', raio: 130, aviso: 1.3, dano: 35, espera: 7 },        // Pisão em volta dele
              alvo: { tipo: 'fogo', aviso: 1.1, dano: 25, espera: 5 } },                  // Bola de fogo
  criptas:  { area: { tipo: 'ossos', raio: 75, aviso: 1.3, dano: 35, espera: 7, varios: 3 },  // Chuva de ossos
              alvo: { tipo: 'lanca', aviso: 1, dano: 35, espera: 5 } },                   // Lança sombria
  gelo:     { area: { tipo: 'nevasca', raio: 85, aviso: 1.3, dano: 45, espera: 7, varios: 4 },  // Nevasca
              alvo: { tipo: 'estaca', aviso: 1, dano: 40, espera: 5 } },                  // Estaca de gelo
  cidadela: { area: { tipo: 'solar', raio: 90, aviso: 1.3, dano: 55, espera: 6, varios: 4 },   // Chamas do sol morto
              alvo: { tipo: 'raio', aviso: 1, dano: 45, espera: 4 } },                    // Raio
  pantano:  { area: { tipo: 'veneno', raio: 90, aviso: 1.3, dano: 55, espera: 6, varios: 4 },  // Poças de veneno
              alvo: { tipo: 'cuspe', aviso: 1, dano: 48, espera: 4 } },                   // Cuspe
  deserto:  { area: { tipo: 'cacos', raio: 95, aviso: 1.2, dano: 58, espera: 6, varios: 4 },   // Chuva de vidro
              alvo: { tipo: 'espelho', aviso: 0.9, dano: 50, espera: 4 } },               // Reflexo do sol
  floresta: { area: { tipo: 'raizes', raio: 90, aviso: 1.2, dano: 58, espera: 6, varios: 4 },   // Raízes que brotam
              alvo: { tipo: 'espinho', aviso: 0.9, dano: 52, espera: 4 } },               // Espinho
  minas:    { area: { tipo: 'desabamento', raio: 100, aviso: 1.3, dano: 62, espera: 6, varios: 4 },  // Desabamento
              alvo: { tipo: 'rocha', aviso: 1, dano: 54, espera: 4 } },                   // Pedrada
  ilhas:    { area: { tipo: 'trovoada', raio: 95, aviso: 1.2, dano: 64, espera: 5, varios: 4 },     // Raios do céu
              alvo: { tipo: 'vendaval', aviso: 0.9, dano: 56, espera: 4 } },              // Vendaval
  coracao:  { area: { tipo: 'supernova', raio: 115, aviso: 1.4, dano: 70, espera: 5, varios: 4 },   // Supernova
              alvo: { tipo: 'eclipse', aviso: 1, dano: 60, espera: 3.5 } },               // Lança do eclipse
  masmorra: { area: { tipo: 'meteoro', raio: 75, aviso: 1.2, dano: 45, espera: 4 },       // Explosão no chão
              alvo: { tipo: 'lanca', aviso: 1.2, dano: 30, espera: 5 } }
};
const ALCANCE_ALVO = 330;      // quem se afastar mais que isso escapa do ataque de alvo único
const sortear = lista => lista[Math.floor(Math.random() * lista.length)];

const vidaMaxDaSala = m => {      // na masmorra o dano acompanha a vida de quem está lá
  const dentro = [...jogadores.values()].filter(j => j.classe && j.mapa === m.mapa);
  return dentro.length ? dentro.reduce((s, j) => s + vidaMax(j), 0) / dentro.length / 100 : 1;
};
function habilidadesDoChefe(m, perto, dt) {
  const poderes = m.poderes || CHEFES[m.sala ? 'masmorra' : MAPAS[m.mapa].chave] || CHEFES.cidadela;
  // o chefe semanal tira uma parte da vida de cada um; os outros têm a força do mapa
  const base = m.mundial ? 0 : m.sala ? vidaMaxDaSala(m) : MAPAS[m.mapa].forca, forca = j => m.mundial ? vidaMax(j) / 100 : base;
  const pressa = m.vida < m.max * 0.4 ? 0.65 : 1;          // ferido, usa mais vezes
  m.conjurando = Math.max(0, (m.conjurando || 0) - dt);

  if (m.perigos) {                                        // área marcada: explode quando o aviso acaba
    if ((m.avisoArea -= dt) <= 0) {
      const { raio, tipo } = poderes.area;
      if (!poderes.area.resolver) for (const [ws, j] of perto)
        if (m.perigos.some(p => Math.hypot(j.x - p.x, j.y - p.y) < raio)) poderes.area.acertar ? poderes.area.acertar(ws, j) : ferir(ws, j, poderes.area.dano * forca(j));
      if (poderes.area.resolver) poderes.area.resolver(m, perto, (ws, j, porcento) => ferir(ws, j, porcento * forca(j)));
      else for (const p of m.perigos) mundo.efeitos.push({ x: p.x, y: p.y, raio, mapa: m.mapa, tipo });
      m.perigos = null;
    }
  } else if (perto.length && (m.proximaArea = (m.proximaArea ?? 4) - dt) <= 0) {
    const { raio, aviso, espera, varios, tipo, emVolta } = poderes.area;
    if (poderes.area.marcar) { m.perigos = poderes.area.marcar(m, perto); m.conjurando = aviso; }      // golpes próprios do Forjador (src/mundial.js)
    else if (tipo === 'pisao' || emVolta) { const c = poderes.area.centro || m; m.perigos = [{ x: c.x, y: c.y, raio, ...poderes.area.marca }]; m.conjurando = aviso; }
    else m.perigos = [...perto].sort(() => Math.random() - 0.5).slice(0, varios || 1).map(([, j]) => ({ x: j.x, y: j.y, raio, ...poderes.area.marca }));
    m.avisoArea = aviso;
    m.proximaArea = espera * pressa;
  }

  if (m.mira) {                                           // um jogador marcado
    const j = jogadores.get(m.mira.ws);
    if (!j || j.morto || j.mapa !== m.mapa || !j.classe || invisivel(j)) m.mira = null;
    else {
      m.mira.x = j.x; m.mira.y = j.y;
      if ((m.mira.tempo -= dt) <= 0) {
        const { tipo } = poderes.alvo, dano = poderes.alvo.dano * forca(j);
        if (Math.hypot(j.x - m.x, j.y - m.y) < ALCANCE_ALVO && (m.sala || !naBase(j.x, j.y))) {
          mundo.efeitos.push({ x0: m.x, y0: m.y, x: j.x, y: j.y, mapa: m.mapa, tipo });
          ferir(m.mira.ws, j, dano);
        }
        m.mira = null;
      }
    }
  } else if (perto.length && (m.proximaMira = (m.proximaMira ?? 2) - dt) <= 0) {
    const [ws, j] = sortear(perto);
    m.mira = { ws, x: j.x, y: j.y, tempo: poderes.alvo.aviso };
    m.proximaMira = poderes.alvo.espera * pressa;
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
  if (j.morto || imortal(j)) return;           // já está no chão, ou é o dono com /deus
  j.vida -= defesa(j, dano);
  j.ferido = Date.now();
  if (j.vida > 0) return;
  if (j.mapa >= 10) return mundo.caiuNaMasmorra(ws, j);
  j.caiu = true;                 // morreu: perde 10% do nível em XP, sem contar o aumento do /ritmo (menos contra o chefe semanal)
  const perdeu = naTregua(j) ? 0 : Math.min(j.ficha.xp, Math.round(xpPara(j.ficha.nivel) * 0.1));
  j.ficha.xp -= perdeu;
  j.mudou.add(j.classe);
  cair(ws, j, { x: BASES[j.nacao].x, y: BASES[j.nacao].y }, { xp: perdeu });
}

// para o servidor não trabalhar à toa: só se mexe quem está perto de alguém (ou já em combate)
function precisaAtualizar(m, porMapa) {
  if (m.mundial) return false;                         // quem cuida dele é o src/mundial.js
  if (m.morto > 0 || m.sala) return true;              // contagem para renascer e masmorra
  const gente = porMapa.get(m.mapa);
  if (m.voltando || m.atacantes.size || m.vida < m.max) return true;
  return !!gente && (m.chefe || gente.some(j => Math.abs(j.x - m.x) < 1000 && Math.abs(j.y - m.y) < 1000));
}

module.exports = { refazerCampo, forcaNoCampo, morder, habilidadesDoChefe, esperaDoChefe, monstros, criar, premiar, atualizarMonstro, precisaAtualizar };
