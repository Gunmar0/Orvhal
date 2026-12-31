// itens no chão, baú do chefe e proteção da armadura
const { mundo, jogadores, enviar, chaveDe } = require('./estado');
const { MAPAS, protecao, limiteArma, BONUS } = require('./regras');

const defesa = (j, dano) => Math.round(dano * (1 - protecao(j.ficha.armadura)) * BONUS.armadura[j.ficha.armadura_rara || 0] * (j.ficha.conj_sofre || 1) * (Date.now() < (j.escudo || 0) ? (j.escudoForte ? 0.35 : 0.5) : 1));  // armadura: 8% por nível; escudo: metade (Baluarte: 65%)

function abrirBau(ws, j, mapa) {
  const f = j.ficha;
  const especial = mundo.bauEspecial?.get(mapa);      // baú das masmorras novas
  const ganho = { arma: f.arma < limiteArma(f.nivel) ? 1 : 0, pocoes: Math.min(2, 5 - f.pocoes), ouro: especial?.ouro || (MAPAS[mapa] ? MAPAS[mapa].bau : 120) };
  if (!ganho.arma) ganho.ouro += 100;
  f.arma += ganho.arma;
  f.pocoes += ganho.pocoes;
  f.ouro += ganho.ouro;
  if (mapa >= 10) f.fragmentos += ganho.fragmentos = especial?.fragmentos || 8;
  j.mudou.add(j.classe);
  enviar(ws, { bau: ganho });
}

// baú da masmorra que ainda não foi aberto: quem sai da sala, troca de classe ou perde a conexão recebe na hora
function guardarBau(ws, j, mapa = j.mapa) {
  if (mapa < 10 || !j.ficha) return;
  for (const i of mundo.itens) if (i.tipo === 'bau' && i.mapa === mapa && i.donos.delete(chaveDe(j))) abrirBau(ws, j, mapa);
}

function pegarItens(dt) {
  mundo.itens = mundo.itens.filter(i => {
    if ((i.tempo -= dt) <= 0) {                   // some após 1 minuto (baú: 2); o da masmorra é entregue a quem está na sala
      if (i.tipo === 'bau') for (const [ws, j] of jogadores) if (j.mapa === i.mapa) guardarBau(ws, j);
      return false;
    }
    for (const [ws, j] of jogadores) {
      if (!j.classe || j.morto || j.mapa !== i.mapa || Math.hypot(i.x - j.x, i.y - j.y) > (i.tipo === 'bau' ? 52 : 28)) continue;
      if (i.tipo === 'bau') {
        if (i.donos.delete(chaveDe(j))) abrirBau(ws, j, i.mapa);
        if (!i.donos.size) return false;
        continue;
      }
      if (i.tipo === 'pocao' && j.ficha.pocoes >= 5) continue;
      if (i.tipo === 'arma' && j.ficha.arma >= limiteArma(j.ficha.nivel)) continue;
      if (i.tipo === 'pocao') j.ficha.pocoes++;
      else j.ficha.arma++;
      j.mudou.add(j.classe);
      enviar(ws, { pegou: i.tipo });
      return false;                               // quem chega primeiro leva
    }
    return true;
  });
}

module.exports = { guardarBau, defesa, pegarItens };
