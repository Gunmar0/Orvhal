// ataques, duelos entre nações e habilidades
const { ARENA, BASES, naBase, dist, naTregua } = require('./mapa');
const { HABILIDADES, EVOLUCOES, BONUS } = require('./regras');
const { jogadores, mundo, enviar, vidaMax } = require('./estado');
const poderes = require('./poderes');
const { darXP, avancar } = require('./progresso');
const { monstros, criar, premiar, esperaDoChefe } = require('./monstros');
const { defesa } = require('./itens');
const { companheiros } = require('./grupo');
const guerra = require('./guerra');
const mundial = require('./mundial');
const { cair } = require('./morte');
const ajustes = require('./ajustes');
const conquistas = require('./conquistas');
const jornada = require('./jornada');

// iniciantes: até este nível (/protecao) ninguém ataca nem é atacado por rivais, menos perto da Chama ou carregando-a
const naAreaDaChama = j => j.mapa === 0 && dist(j, ARENA) < ARENA.semMonstros;
const protegido = j => !!j.ficha && j.ficha.nivel <= ajustes.valores.protecao && !naAreaDaChama(j) && !guerra.carrega(j);

const abates = new Map();                       // evita ganhar XP do mesmo rival em sequência

const poder = j => ((j.classe === 'mago' ? 10 : 8) + j.ficha.nivel * 2 + j.ficha.arma * 2) * BONUS.arma[j.ficha.arma_rara || 0] * BONUS.amuleto[j.ficha.amuleto_rara || 0] * (j.ficha.conj_dano || 1);
const forca = j => Math.round(poder(j) * (Date.now() < (j.furia || 0) ? (j.furiaForte ? 1.9 : 1.6) : 1) * poderes.vezes(j));   // Fúria: +60% (evoluída: +90%)
const rivaisDe = j => protegido(j) || poderes.comPoder(j) ? [] : [...jogadores].filter(([, o]) => o.classe && !o.morto && o.mapa === j.mapa && o.nacao !== j.nacao && !naBase(o.x, o.y) && !naTregua(o) && !naTregua(j) && !protegido(o) && !poderes.comPoder(o));

function ferirRival(j, ws, o, dano) {   // entre jogadores o dano é metade
  o.vida -= defesa(o, dano / 2);
  o.ferido = Date.now();
  if (o.vida > 0) return;
  const chave = j.telegramId + '>' + o.telegramId;
  if (o.telegramId && Date.now() - (abates.get(chave) || 0) > 60000) {
    abates.set(chave, Date.now());
    darXP(j, 50);
    guerra.abate(j);
    conquistas.contar(j, 'rivais');
    for (const [c, p] of jogadores) if (p === j) avancar(c, j, 'rival');
  }
  o.caiu = true;                   // perde a Chama, se estiver com ela
  for (const [c, p] of jogadores) if (p === j) enviar(c, { abateu: o.nome });
  cair(ws, o, { x: BASES[o.nacao].x, y: BASES[o.nacao].y }, { por: j.nome });      // entre jogadores não se perde XP
}

function ferirMonstro(ws, m, dano) {
  if (m.mundial) { const j = jogadores.get(ws); return mundial.ferir(ws, j, dano / poder(j), m); }
  m.vida -= dano;
  m.atacantes.add(ws);
  if (m.vida > 0) return;
  premiar(m);
  const i = monstros.indexOf(m);
  if (m.sala) m.morto = Infinity;          // a masmorra remove depois
  else if (m.chefe) m.morto = esperaDoChefe(m);
  else monstros[i] = criar(i);
}

function duelar(j) {             // devolve true se havia um rival ao alcance
  const mago = j.classe === 'mago';
  const rival = rivaisDe(j).filter(([, o]) => dist(j, o) < (mago ? 160 : 72)).sort(([, a], [, b]) => dist(j, a) - dist(j, b))[0];
  if (!rival) return false;
  const [ws, o] = rival;
  j.espera = mago ? 0.9 : 0.6;
  mundo.golpes.push({ x0: j.x, y0: j.y, x: o.x, y: o.y, mago, mapa: j.mapa });
  ferirRival(j, ws, o, forca(j));
  return true;
}

// o ataque só sai com Espaço ou com o botão. A tela avisa enquanto ele está apertado (server.js);
// o pedido vale por um instante, para um toque rápido não se perder entre um golpe e outro
const PEDIDO_VALE = 450;
const pedirAtaque = j => { j.querAtacar = Date.now() + PEDIDO_VALE; };
function atacar(ws, j, dt) {
  j.espera -= dt;
  if (!j.classe || j.morto || j.espera > 0 || !(Date.now() < j.querAtacar)) return;
  if (naBase(j.x, j.y)) { j.querAtacar = 0; return enviar(ws, { protegido: true }); }
  if (duelar(j)) return;          // rivais têm prioridade sobre monstros
  const mago = j.classe === 'mago';
  const m = monstros.filter(m => m.mapa === j.mapa && !m.morto && !m.voltando && dist(j, m) < (mago ? 160 : 60)).sort((a, b) => dist(j, a) - dist(j, b))[0];   // o mais perto
  if (!m) return;
  j.espera = mago ? 0.9 : 0.6;
  mundo.golpes.push({ x0: j.x, y0: j.y, x: m.x, y: m.y, mago, mapa: j.mapa });
  ferirMonstro(ws, m, forca(j));
}

// ---------- habilidades ----------

function explodir(ws, j, centro, raio, dano) {   // fere tudo dentro do raio
  for (const m of monstros.filter(m => m.mapa === j.mapa && !m.morto && !m.voltando && dist(centro, m) < raio)) ferirMonstro(ws, m, dano);
  for (const [c, o] of rivaisDe(j).filter(([, o]) => dist(centro, o) < raio)) ferirRival(j, c, o, dano);
}

function maisProximo(j, alcance) {
  const alvos = [...monstros.filter(m => m.mapa === j.mapa && !m.morto && !m.voltando), ...rivaisDe(j).map(([, o]) => o)];
  return alvos.filter(a => dist(j, a) < alcance).sort((a, b) => dist(j, a) - dist(j, b))[0];
}

function usarHabilidade(ws, j, n) {
  const h = j.classe && !j.morto && HABILIDADES[j.classe][n];
  if (!h || j.ficha.nivel < h.nivel) return;
  const chave = j.classe + n;
  if (Date.now() < (j.recargas[chave] || 0)) return;
  const evo = j.ficha.nivel >= EVOLUCOES[j.classe][n].nivel;        // habilidade evoluída
  const efeito = { x: j.x, y: j.y, mapa: j.mapa, evo };

  if (n === 2) {                                      // Tremor e Gelo: ferem e paralisam em volta
    if (naBase(j.x, j.y)) return enviar(ws, { protegido: true });
    const gelo = j.classe === 'mago', raio = gelo ? (evo ? 190 : 140) : (evo ? 160 : 110);
    efeito.tipo = gelo ? 'gelo' : 'tremor';
    for (const m of monstros) if (m.mapa === j.mapa && !m.morto && !m.voltando && !m.mundial && dist(j, m) < raio)
      m.gelado = ((gelo ? 3 : 2) + (evo ? 1 : 0)) * (m.chefe ? 0.5 : 1);   // chefes resistem: metade do tempo
    explodir(ws, j, j, raio, Math.round(forca(j) * (evo ? (gelo ? 1.5 : 1.6) : 1)));
  } else if (j.classe === 'guerreiro' && n === 3) {   // Fúria: mais dano por 8 s
    j.furia = Date.now() + (evo ? 10000 : 8000);
    j.furiaForte = evo;
    if (evo) j.vida = Math.min(vidaMax(j), j.vida + Math.round(vidaMax(j) * 0.3));
    efeito.tipo = 'furia';
  } else if (n === 3) {                               // Meteoro no inimigo mais próximo
    if (naBase(j.x, j.y)) return enviar(ws, { protegido: true });
    const alvo = maisProximo(j, evo ? 280 : 240);
    if (!alvo) return enviar(ws, { semAlvo: true });
    Object.assign(efeito, { tipo: 'meteoro', x: alvo.x, y: alvo.y });
    explodir(ws, j, { x: alvo.x, y: alvo.y }, evo ? 180 : 130, forca(j) * (evo ? 6 : 4));
  } else if (j.classe === 'guerreiro' && n === 0) {          // Giro: dano em volta
    if (naBase(j.x, j.y)) return enviar(ws, { protegido: true });
    efeito.tipo = 'giro';
    explodir(ws, j, j, evo ? 140 : 100, Math.round(forca(j) * (evo ? 2.6 : 1.8)));
  } else if (j.classe === 'guerreiro') {              // Escudo: metade do dano por 5 s
    const protegidos = [j, ...(evo ? companheiros(j).map(([, o]) => o).filter(o => o.mapa === j.mapa && dist(j, o) < 160) : [])];
    for (const o of protegidos) {
      o.escudo = Date.now() + (evo ? 7000 : 5000);
      o.escudoForte = evo;
      if (o !== j) mundo.efeitos.push({ x: o.x, y: o.y, mapa: o.mapa, tipo: 'escudo', evo });
    }
    efeito.tipo = 'escudo';
  } else if (n === 0) {                               // Bola de fogo no inimigo mais próximo
    if (naBase(j.x, j.y)) return enviar(ws, { protegido: true });
    const alvo = maisProximo(j, 220);
    if (!alvo) return enviar(ws, { semAlvo: true });
    Object.assign(efeito, { tipo: 'fogo', x0: j.x, y0: j.y, x: alvo.x, y: alvo.y });
    explodir(ws, j, { x: alvo.x, y: alvo.y }, evo ? 140 : 90, Math.round(forca(j) * (evo ? 2.8 : 2)));
  } else {                                            // Cura
    // cura você e os companheiros de grupo feridos que estão perto
    const feridos = [j, ...companheiros(j).map(([, o]) => o).filter(o => !o.morto && o.mapa === j.mapa && dist(j, o) < (evo ? 220 : 160))].filter(o => o.vida < vidaMax(o));
    if (!feridos.length) return;
    for (const o of feridos) {
      o.vida = Math.min(vidaMax(o), o.vida + Math.round(vidaMax(o) * (evo ? 0.7 : 0.45)));
      if (o !== j) mundo.efeitos.push({ x: o.x, y: o.y, mapa: o.mapa, tipo: 'cura', evo });
    }
    efeito.tipo = 'cura';
  }
  j.recargas[chave] = Date.now() + h.recarga * 1000;
  mundo.efeitos.push(efeito);
  jornada.fez(j, 'habilidade');
  enviar(ws, { usou: { n, classe: j.classe, recarga: h.recarga } });
}

module.exports = { atacar, pedirAtaque, usarHabilidade, protegido };
