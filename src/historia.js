// história: um capítulo por mapa. Os textos, as metas e os prêmios estão em public/historia.js
const { HISTORIA, objetivoDaHistoria } = require('../public/historia');
const { PERSONAGEM, naBase, perTo } = require('./mapa');
const { MAPAS } = require('./regras');
const { enviar } = require('./estado');
const { darXP } = require('./progresso');
const banco = require('./banco');

const mudou = j => { j.historiaMudou = true; };

// chamado quando um monstro cai, para quem bateu e para os companheiros de grupo por perto
function abate(ws, j, m) {
  const h = j.historia, c = h && HISTORIA[h.cap];
  if (!c || m.sala || m.mapa !== h.cap) return;          // masmorra não conta
  if (h.etapa === 1 && c.caca.tipos.includes(m.tipo)) {
    h.feito++;
    if (h.feito >= c.caca.meta) { h.etapa = 2; enviar(ws, { historiaAviso: 'chefe' }); }
    mudou(j);
  } else if (h.etapa === 2 && m.chefe) {
    h.etapa = 3;
    mudou(j);
    enviar(ws, { historiaAviso: 'volte' });
  }
}

// o jogador terminou de ler a conversa. "cap" e "etapa" dizem o que ele leu, para um toque repetido não contar duas vezes
function conversar(ws, j, lido) {
  const h = j.historia, c = h && HISTORIA[h.cap];
  if (!c || !j.ficha || !j.nacao || j.mapa !== h.cap || lido.cap !== h.cap || lido.etapa !== h.etapa) return;
  if (!naBase(j.x, j.y) || !perTo(j, PERSONAGEM.dy, 80, PERSONAGEM.dx)) return;
  if (h.etapa === 0) {
    Object.assign(h, { etapa: 1, feito: 0 });
    mudou(j);
    enviar(ws, { historiaAviso: 'nova' });
  } else if (h.etapa === 3) {
    Object.assign(h, { cap: h.cap + 1, etapa: 0, feito: 0 });
    mudou(j);
    j.ficha.ouro += c.premio.ouro;
    j.ficha.fragmentos += c.premio.fragmentos;
    darXP(j, c.premio.xp);
    j.mudou.add(j.classe);
    enviar(ws, { historiaPremio: c.premio, historiaFim: h.cap >= HISTORIA.length });
    banco.salvar(j);                                     // guarda na hora: prêmio e capítulo juntos
  }
}

const resumo = h => { const c = HISTORIA[h.cap]; return `${c ? `capítulo ${h.cap + 1} de ${HISTORIA.length} (${c.titulo})` : 'todos os capítulos concluídos'}\nAgora: ${objetivoDaHistoria(h, MAPAS)}`; };

module.exports = { abate, conversar, resumo, TOTAL: HISTORIA.length };
