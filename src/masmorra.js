// masmorra: cada grupo luta numa sala só sua, em 5 fases
const { MEIO, SALA, PORTAL_MASMORRA } = require('./mapa');
const { jogadores, mundo, enviar, chaveDe } = require('./estado');
const { monstros } = require('./monstros');
const { companheiros } = require('./grupo');
const { TIPOS, hoje, missoesNovas } = require('./regras');

const NIVEL = 3, VIDAS = 5;          // nível para entrar e quedas que o grupo aguenta
const FASES = [                      // 5 inimigos em cada fase; na última, o chefe
  ['cinzento', 'cinzento', 'cinzento', 'cinzento', 'cinzento'],
  ['cinzento', 'cinzento', 'cinzento', 'esqueleto', 'esqueleto'],
  ['esqueleto', 'esqueleto', 'esqueleto', 'esqueleto', 'esqueleto'],
  ['espectro', 'espectro', 'espectro', 'esqueleto', 'esqueleto'],
  ['espectro', 'espectro', 'esqueleto', 'esqueleto', 'rei']
];
const SAIDA = { x: PORTAL_MASMORRA.x, y: PORTAL_MASMORRA.y + 40 };
const salas = new Map();             // número do mapa -> sala
let proximaSala = 10;
const ENTRADA = { x: MEIO, y: (SALA.fim - 1) * 48 };

function mandar(j, mapa, lugar) {
  j.mapa = mapa;
  Object.assign(j, lugar);
  j.ignorar = Date.now() + 700;
  j.ultimo = Date.now();
}

function entrar(ws, j) {             // devolve o motivo, se não der
  if (!j.classe || j.mapa >= 10) return null;
  if (j.ficha.nivel < NIVEL) return `A masmorra exige nível ${NIVEL}`;
  if (j.mapa !== 0 || Math.hypot(j.x - PORTAL_MASMORRA.x, j.y - PORTAL_MASMORRA.y) > 90)
    return 'Vá até o portal verde no centro do campo';
  // se um companheiro já está numa sala, você entra na mesma
  const amigo = companheiros(j).map(([, o]) => salas.get(o.mapa)).find(s => s && !s.vencida);
  let sala = amigo;
  if (sala && sala.dentro.size >= 4) return 'A sala está cheia';
  if (!sala) {
    sala = { mapa: proximaSala++, fase: 0, vidas: VIDAS, espera: 3, dentro: new Set(), vencida: false };
    salas.set(sala.mapa, sala);
    for (const [c] of companheiros(j)) enviar(c, { recado: `${j.nome} abriu a masmorra! Vá ao portal verde no centro do campo` });
  }
  sala.dentro.add(ws);
  mandar(j, sala.mapa, ENTRADA);
  j.vida = 100;
  return null;
}

function sair(ws, j) {
  const sala = salas.get(j.mapa);
  if (!sala) return;
  sala.dentro.delete(ws);
  mandar(j, 0, SAIDA);
  j.vida = 100;
}

mundo.caiuNaMasmorra = (ws, j) => {  // chamada quando alguém é derrotado lá dentro
  const sala = salas.get(j.mapa);
  j.vida = 100;
  if (sala && sala.vidas > 0) {
    sala.vidas--;
    mandar(j, j.mapa, ENTRADA);
    enviar(ws, { morreu: true, recado: `Você caiu! Restam ${sala.vidas} vidas ao grupo` });
  } else {
    sair(ws, j);
    enviar(ws, { recado: 'Acabaram as vidas. O grupo foi expulso da masmorra' });
  }
};

function criarFase(sala) {
  const n = sala.dentro.size;
  FASES[sala.fase - 1].forEach((tipo, i) => {
    const chefe = tipo === 'rei';
    const vida = chefe ? 500 + 250 * n : Math.round(TIPOS[tipo].vida * (0.75 + 0.25 * n));
    monstros.push({ x: MEIO - 192 + i * 96, y: (SALA.ini + 4) * 48, chefe, tipo, mapa: sala.mapa, sala: true,
      vida, max: vida, dano: chefe ? 20 : TIPOS[tipo].dano, espera: 1, morto: 0, atacantes: new Set() });
  });
}

function premiarVitoria(sala) {      // baú: uma vez por dia para cada conta
  const donos = new Set();
  for (const ws of sala.dentro) {
    const j = jogadores.get(ws);
    if (j.missoes.dia !== hoje()) j.missoes = missoesNovas();
    if (j.missoes.masmorra) { enviar(ws, { recado: 'Masmorra vencida! O baú de hoje você já ganhou' }); continue; }
    j.missoes.masmorra = 1;
    j.missoesMudou = true;
    donos.add(chaveDe(j));
    enviar(ws, { recado: 'Masmorra vencida! Pegue o baú no centro' });
  }
  if (donos.size) mundo.itens.push({ x: MEIO, y: MEIO, tipo: 'bau', mapa: sala.mapa, tempo: 120, donos });
}

function removerMonstros(filtro) {
  for (let i = monstros.length - 1; i >= 0; i--) if (filtro(monstros[i])) monstros.splice(i, 1);
}

function atualizarSalas(dt) {
  for (const sala of salas.values()) {
    for (const ws of sala.dentro) {                 // tira quem saiu do jogo ou trocou de classe
      const j = jogadores.get(ws);
      if (!j || !j.classe || j.mapa !== sala.mapa) sala.dentro.delete(ws);
    }
    if (!sala.dentro.size) {                        // sala vazia é apagada
      removerMonstros(m => m.mapa === sala.mapa);
      mundo.itens = mundo.itens.filter(i => i.mapa !== sala.mapa);
      salas.delete(sala.mapa);
      continue;
    }
    if (sala.vencida || monstros.some(m => m.mapa === sala.mapa && !m.morto)) continue;
    if (sala.espera === null) sala.espera = 3;      // pausa de 3 segundos entre as fases
    if ((sala.espera -= dt) > 0) continue;
    removerMonstros(m => m.mapa === sala.mapa);
    sala.espera = null;
    if (sala.fase === FASES.length) { sala.vencida = true; premiarVitoria(sala); continue; }
    sala.fase++;
    criarFase(sala);
  }
}

function resumo(j) {
  const sala = salas.get(j.mapa);
  if (!sala) return null;
  return { fase: Math.max(1, sala.fase), total: FASES.length, vidas: sala.vidas, vencida: sala.vencida,
    inimigos: monstros.filter(m => m.mapa === sala.mapa && !m.morto).length };
}

module.exports = { entrar, sair, atualizarSalas, resumo };
