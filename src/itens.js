// itens no chão, baú do chefe e proteção da armadura
const { mundo, jogadores, enviar, chaveDe } = require('./estado');

const defesa = (j, dano) => Math.round(dano * (1 - 0.08 * j.ficha.armadura) * require('./raros').PROTECAO[j.ficha.armadura_rara || 0] * (Date.now() < (j.escudo || 0) ? 0.5 : 1));  // armadura: 8% por nível; escudo: metade

function abrirBau(ws, j, mapa) {
  const f = j.ficha;
  const ganho = { arma: f.arma < 10 ? 1 : 0, pocoes: Math.min(2, 5 - f.pocoes), ouro: [60, 120, 250, 400][mapa] || 120 };
  if (!ganho.arma) ganho.ouro += 100;
  f.arma += ganho.arma;
  f.pocoes += ganho.pocoes;
  f.ouro += ganho.ouro;
  if (mapa >= 10) f.fragmentos += ganho.fragmentos = 8;
  j.mudou.add(j.classe);
  enviar(ws, { bau: ganho });
}

function pegarItens(dt) {
  mundo.itens = mundo.itens.filter(i => {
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

module.exports = { defesa, pegarItens };
