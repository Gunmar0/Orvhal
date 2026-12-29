// experiência, missões e portal
const { MISSOES, hoje, missoesNovas } = require('./regras');
const { enviar } = require('./estado');

function liberarErmo(ws, j) {
  if (j.ermo || !(j.missoes.esqueletos >= MISSOES.esqueletos.meta) || !(j.missoes.espectros >= MISSOES.espectros.meta)) return;
  j.ermo = true;
  j.ermoMudou = true;
  enviar(ws, { ermoAberto: true });
}

function liberarPortal(ws, j) {  // vale para sempre depois de conquistado
  liberarErmo(ws, j);
  if (j.portal || j.missoes.cinzentos < MISSOES.cinzentos.meta || j.missoes.chefe < 1) return;
  j.portal = true;
  j.portalMudou = true;
  enviar(ws, { portalAberto: true });
}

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

module.exports = { liberarPortal, darXP, avancar };
