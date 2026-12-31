// masmorra: cada grupo luta numa sala só sua, em 5 fases
const { MEIO, SALA, PORTAL_MASMORRA } = require('./mapa');
const { cair } = require('./morte');
const { jogadores, mundo, enviar, chaveDe, vidaMax } = require('./estado');
const { monstros } = require('./monstros');
const { companheiros } = require('./grupo');
const { TIPOS, MASMORRAS, PECAS, CONJUNTOS, nomeItem, hoje, missoesNovas } = require('./regras');
const inventario = require('./inventario');
const ajustes = require('./ajustes');
const { guardarBau } = require('./itens');
const conquistas = require('./conquistas');

const MINIMO = 2;                     // a luta só começa com pelo menos 2 jogadores
const VIDAS = 3;                     // quedas que o grupo aguenta
mundo.bauEspecial = new Map();       // número da sala -> prêmio do baú
const fasesDe = d => {               // masmorras novas: dois tipos de monstro e um chefe
  const { a, b, chefe } = d;
  return a ? [[a, a, a, a, a], [a, a, a, b, b], [b, b, b, b, b], [b, b, b, a, a], [a, a, b, b, chefe]] : FASES;
};
const FASES = [                      // Orvhal: 5 inimigos em cada fase; na última, o chefe
  ['cinzento', 'cinzento', 'cinzento', 'cinzento', 'cinzento'],
  ['cinzento', 'cinzento', 'cinzento', 'esqueleto', 'esqueleto'],
  ['esqueleto', 'esqueleto', 'esqueleto', 'esqueleto', 'esqueleto'],
  ['espectro', 'espectro', 'espectro', 'esqueleto', 'esqueleto'],
  ['espectro', 'espectro', 'esqueleto', 'esqueleto', 'rei']
];
const SAIDA = { x: PORTAL_MASMORRA.x, y: PORTAL_MASMORRA.y + 40 };
const salas = new Map();             // número do mapa -> sala
let proximaSala = 10;
// a força dos monstros acompanha a força de quem está na sala (em golpes para derrubar)
const GOLPES = { cinzento: 6, esqueleto: 8, espectro: 6, rei: 60 };
const TEMPO_FASE = 45, TEMPO_CHEFE = 90;          // depois disso os monstros enfurecem (segundos)
const DANO = { cinzento: 12, esqueleto: 16, espectro: 14, rei: 30 };
const poder = j => (j.classe === 'mago' ? 10 : 8) + j.ficha.nivel * 2 + j.ficha.arma * 2;
const SAIDA_DA_SALA = { x: MEIO, y: (SALA.ini + 2) * 48 };   // portal que abre depois do chefe
const ENTRADA = { x: MEIO, y: (SALA.fim - 1) * 48 };

function mandar(j, mapa, lugar) {
  j.mapa = mapa;
  Object.assign(j, lugar);
  j.ignorar = Date.now() + 700;
  j.ultimo = Date.now();
}

function entrar(ws, j) {             // devolve o motivo, se não der
  if (!j.classe || j.morto || j.mapa >= 10) return null;
  const d = MASMORRAS.find(d => d.mapa === j.mapa);
  if (!d || Math.hypot(j.x - PORTAL_MASMORRA.x, j.y - PORTAL_MASMORRA.y) > 90)
    return 'Vá até um portal verde, no centro do mapa';
  if (j.ficha.nivel < d.nivel) return `${d.nome} exige nível ${d.nivel}`;
  // se um companheiro já está numa sala, você entra na mesma
  const amigo = companheiros(j).map(([, o]) => salas.get(o.mapa)).find(s => s && !s.vencida && s.d === d);
  let sala = amigo;
  if (sala && sala.dentro.size >= 4) return 'A sala está cheia';
  if (!sala) {
    sala = { d, mapa: proximaSala++, fase: 0, vidas: VIDAS, espera: 3, dentro: new Set(), vencida: false };
    salas.set(sala.mapa, sala);
    for (const [c] of companheiros(j)) enviar(c, { recado: `${j.nome} abriu: ${d.nome}! Vá ao portal verde no centro do mapa` });
  }
  sala.dentro.add(ws);
  mandar(j, sala.mapa, ENTRADA);
  j.vida = vidaMax(j);
  return null;
}

function sair(ws, j) {
  const sala = salas.get(j.mapa);
  if (!sala) return;
  guardarBau(ws, j);
  sala.dentro.delete(ws);
  mandar(j, sala.d.mapa, SAIDA);
  j.morto = null;
  j.vida = vidaMax(j);
}

mundo.caiuNaMasmorra = (ws, j) => {  // chamada quando alguém é derrotado lá dentro
  const sala = salas.get(j.mapa);
  if (sala && sala.vidas > 0) {
    sala.vidas--;
    cair(ws, j, { x: ENTRADA.x, y: ENTRADA.y }, { texto: `Restam ${sala.vidas} vidas ao grupo.`, botao: 'Voltar à entrada' });
  } else cair(ws, j, { sair: true }, { texto: 'Acabaram as vidas do grupo.', botao: 'Sair da masmorra' });
};

function criarFase(sala) {
  const n = sala.dentro.size;
  const forca = Math.max(2, n);        // sozinho, os monstros são tão resistentes quanto contra uma dupla
  const media = [...sala.dentro].reduce((s, ws) => s + poder(jogadores.get(ws)), 0) / n;
  const vidaDoGrupo = [...sala.dentro].reduce((s, ws) => s + vidaMax(jogadores.get(ws)), 0) / n / 100;
  const d = sala.d;
  fasesDe(d)[sala.fase - 1].forEach((tipo, i) => {
    const chefe = tipo === (d.chefe || 'rei');
    const golpes = d.a ? (chefe ? 75 : tipo === d.a ? 8 : 7) : GOLPES[tipo];
    const dano = d.a ? d.dano[chefe ? 2 : tipo === d.a ? 0 : 1] : DANO[tipo];
    // em grupo eles ficam mais resistentes, mas menos do que o grupo fica forte
    const vida = Math.round(media * golpes * (chefe ? 0.4 + 0.6 * forca : 0.5 + 0.5 * forca));
    monstros.push({ x: MEIO - 192 + i * 96, y: (SALA.ini + 3) * 48, chefe, tipo, mapa: sala.mapa, sala: true,
      vida, max: vida, dano: Math.round(dano * vidaDoGrupo), fator: d.a && chefe ? 0.2 : 1, espera: 1.5, morto: 0, atacantes: new Set() });
  });
}

function premiarVitoria(sala) {      // baú: uma vez por dia para cada conta
  const donos = new Set();
  for (const ws of sala.dentro) {
    const j = jogadores.get(ws);
    conquistas.contar(j, 'masmorras');
    if (j.missoes.dia !== hoje()) j.missoes = missoesNovas();
    const marca = sala.d.a ? 'masmorra_' + sala.d.chave : 'masmorra';
    if (j.missoes[marca]) { enviar(ws, { recado: 'Masmorra vencida! O baú de hoje você já ganhou' }); sortearPeca(ws, j, sala.d); continue; }
    j.missoes[marca] = 1;
    j.missoesMudou = true;
    donos.add(chaveDe(j));
    enviar(ws, { recado: 'Vitória! Pegue o baú e saia pelo portal' });
    sortearPeca(ws, j, sala.d);        // depois do recado, para o aviso da peça ficar na tela
  }
  if (sala.d.bau) mundo.bauEspecial.set(sala.mapa, sala.d.bau);
  if (donos.size) mundo.itens.push({ x: MEIO, y: MEIO, tipo: 'bau', mapa: sala.mapa, tempo: 120, donos });
}

// peça de conjunto: sorteada a cada vitória, com chance baixa; pode repetir
function sortearPeca(ws, j, d) {
  if (!d.conjunto || Math.random() * 100 >= ajustes.valores.chanceConjunto) return;
  const peca = PECAS[Math.floor(Math.random() * PECAS.length)], grau = CONJUNTOS[d.conjunto].grau;
  inventario.adicionar(j.ficha, peca, grau, d.conjunto);
  j.mudou.add(j.classe);
  const nome = nomeItem(j.classe, peca, grau, d.conjunto);
  enviar(ws, { pecaRara: nome });
}

function removerMonstros(filtro) {
  for (let i = monstros.length - 1; i >= 0; i--) if (filtro(monstros[i])) monstros.splice(i, 1);
}

function atualizarSalas(dt) {
  for (const sala of salas.values()) {
    for (const ws of sala.dentro) {                 // tira quem saiu do jogo ou trocou de classe
      const j = jogadores.get(ws);
      if (!j || !j.classe || j.mapa !== sala.mapa) { if (j) guardarBau(ws, j, sala.mapa); sala.dentro.delete(ws); }
    }
    if (!sala.dentro.size) {                        // sala vazia é apagada
      removerMonstros(m => m.mapa === sala.mapa);
      mundo.itens = mundo.itens.filter(i => i.mapa !== sala.mapa);
      mundo.bauEspecial.delete(sala.mapa);
      salas.delete(sala.mapa);
      continue;
    }
    if (sala.vencida && (sala.abre -= dt) <= 0)     // quem encosta no portal de saída volta ao campo
      for (const ws of sala.dentro) {
        const j = jogadores.get(ws);
        if (Math.hypot(j.x - SAIDA_DA_SALA.x, j.y - SAIDA_DA_SALA.y) < 36) sair(ws, j);
      }
    if (!sala.vencida && sala.relogio > 0 && (sala.relogio -= dt) <= 0) {
      for (const m of monstros) if (m.mapa === sala.mapa && !m.morto) { m.enfurecido = true; m.dano = Math.round(m.dano * 1.5); }
      for (const ws of sala.dentro) enviar(ws, { recado: 'Os monstros enfureceram!' });
    }
    if (sala.vencida || monstros.some(m => m.mapa === sala.mapa && !m.morto)) continue;
    if (!sala.fase && sala.dentro.size < MINIMO) continue;      // esperando companhia
    if (sala.espera === null) sala.espera = 3;      // pausa de 3 segundos entre as fases
    if ((sala.espera -= dt) > 0) continue;
    removerMonstros(m => m.mapa === sala.mapa);
    sala.espera = null;
    if (sala.fase === fasesDe(sala.d).length) { sala.vencida = true; sala.abre = 2; premiarVitoria(sala); continue; }
    sala.fase++;
    sala.relogio = sala.fase === fasesDe(sala.d).length ? TEMPO_CHEFE : TEMPO_FASE;
    criarFase(sala);
  }
}

function resumo(j) {
  const sala = salas.get(j.mapa);
  if (!sala) return null;
  return { saida: sala.vencida ? SAIDA_DA_SALA : null, nome: sala.d.nome, fase: Math.max(1, sala.fase), total: fasesDe(sala.d).length, vidas: sala.vidas, esperando: !sala.fase && sala.dentro.size < MINIMO, vencida: sala.vencida, relogio: Math.max(0, Math.ceil(sala.relogio || 0)),
    inimigos: monstros.filter(m => m.mapa === sala.mapa && !m.morto).length };
}

module.exports = { entrar, sair, atualizarSalas, resumo };
