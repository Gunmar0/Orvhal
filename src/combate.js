// ataques, duelos entre nações e habilidades
const { BASES, naBase, dist } = require('./mapa');
const { HABILIDADES } = require('./regras');
const { jogadores, mundo, enviar, vidaMax } = require('./estado');
const { darXP, avancar } = require('./progresso');
const { monstros, criar, premiar } = require('./monstros');
const { defesa } = require('./itens');
const { companheiros } = require('./grupo');
const guerra = require('./guerra');
const { BONUS_ARMA } = require('./raros');

const abates = new Map();                       // evita ganhar XP do mesmo rival em sequência

const poder = j => ((j.classe === 'mago' ? 10 : 8) + j.ficha.nivel * 2 + j.ficha.arma * 2) * BONUS_ARMA[j.ficha.arma_rara || 0];
const forca = j => Math.round(poder(j) * (Date.now() < (j.furia || 0) ? 1.6 : 1));   // Fúria: +60%
const rivaisDe = j => [...jogadores].filter(([, o]) => o.classe && o.mapa === j.mapa && o.nacao !== j.nacao && !naBase(o.x, o.y));

function ferirRival(j, ws, o, dano) {   // entre jogadores o dano é metade
  o.vida -= defesa(o, dano / 2);
  if (o.vida > 0) return;
  const chave = j.telegramId + '>' + o.telegramId;
  if (o.telegramId && Date.now() - (abates.get(chave) || 0) > 60000) {
    abates.set(chave, Date.now());
    darXP(j, 50);
    guerra.abate(j);
    for (const [c, p] of jogadores) if (p === j) avancar(c, j, 'rival');
  }
  o.caiu = true;                   // perde a Chama, se estiver com ela
  o.vida = vidaMax(o);             // na guerra, quem cai não perde XP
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
  if (m.sala) m.morto = Infinity;          // a masmorra remove depois
  else if (m.chefe) m.morto = 60;
  else monstros[i] = criar(i);
}

function duelar(j) {             // devolve true se havia um rival ao alcance
  const mago = j.classe === 'mago';
  const rival = rivaisDe(j).find(([, o]) => dist(j, o) < (mago ? 160 : 72));
  if (!rival) return false;
  const [ws, o] = rival;
  j.espera = mago ? 0.9 : 0.6;
  mundo.golpes.push({ x0: j.x, y0: j.y, x: o.x, y: o.y, mago, mapa: j.mapa });
  ferirRival(j, ws, o, forca(j));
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
  const h = j.classe && HABILIDADES[j.classe][n];
  if (!h || j.ficha.nivel < h.nivel) return;
  const chave = j.classe + n;
  if (Date.now() < (j.recargas[chave] || 0)) return;
  const efeito = { x: j.x, y: j.y, mapa: j.mapa };

  if (n === 2) {                                      // Tremor e Gelo: ferem e paralisam em volta
    if (naBase(j.x, j.y)) return enviar(ws, { protegido: true });
    const gelo = j.classe === 'mago', raio = gelo ? 140 : 110;
    efeito.tipo = gelo ? 'gelo' : 'tremor';
    for (const m of monstros) if (m.mapa === j.mapa && !m.morto && !m.voltando && dist(j, m) < raio)
      m.gelado = (gelo ? 3 : 2) * (m.chefe ? 0.5 : 1);   // chefes resistem: metade do tempo
    explodir(ws, j, j, raio, forca(j));
  } else if (j.classe === 'guerreiro' && n === 3) {   // Fúria: mais dano por 8 s
    j.furia = Date.now() + 8000;
    efeito.tipo = 'furia';
  } else if (n === 3) {                               // Meteoro no inimigo mais próximo
    if (naBase(j.x, j.y)) return enviar(ws, { protegido: true });
    const alvo = maisProximo(j, 240);
    if (!alvo) return enviar(ws, { semAlvo: true });
    Object.assign(efeito, { tipo: 'meteoro', x: alvo.x, y: alvo.y });
    explodir(ws, j, { x: alvo.x, y: alvo.y }, 130, forca(j) * 4);
  } else if (j.classe === 'guerreiro' && n === 0) {          // Giro: dano em volta
    if (naBase(j.x, j.y)) return enviar(ws, { protegido: true });
    efeito.tipo = 'giro';
    explodir(ws, j, j, 100, Math.round(forca(j) * 1.8));
  } else if (j.classe === 'guerreiro') {              // Escudo: metade do dano por 5 s
    j.escudo = Date.now() + 5000;
    efeito.tipo = 'escudo';
  } else if (n === 0) {                               // Bola de fogo no inimigo mais próximo
    if (naBase(j.x, j.y)) return enviar(ws, { protegido: true });
    const alvo = maisProximo(j, 220);
    if (!alvo) return enviar(ws, { semAlvo: true });
    Object.assign(efeito, { tipo: 'fogo', x0: j.x, y0: j.y, x: alvo.x, y: alvo.y });
    explodir(ws, j, { x: alvo.x, y: alvo.y }, 90, Math.round(forca(j) * 2));
  } else {                                            // Cura
    // cura você e os companheiros de grupo feridos que estão perto
    const feridos = [j, ...companheiros(j).map(([, o]) => o).filter(o => o.mapa === j.mapa && dist(j, o) < 160)].filter(o => o.vida < vidaMax(o));
    if (!feridos.length) return;
    for (const o of feridos) {
      o.vida = Math.min(vidaMax(o), o.vida + Math.round(vidaMax(o) * 0.45));
      if (o !== j) mundo.efeitos.push({ x: o.x, y: o.y, mapa: o.mapa, tipo: 'cura' });
    }
    efeito.tipo = 'cura';
  }
  j.recargas[chave] = Date.now() + h.recarga * 1000;
  mundo.efeitos.push(efeito);
  enviar(ws, { usou: { n, classe: j.classe, recarga: h.recarga } });
}

module.exports = { atacar, usarHabilidade };
