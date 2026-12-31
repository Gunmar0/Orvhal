// quem cai fica no chão, fora do jogo, até escolher na tela de morte
const { enviar } = require('./estado');

// volta = para onde vai ao tocar em "Voltar" (a base, ou a entrada da sala na masmorra)
function cair(ws, j, volta, info = {}) {
  j.morto = volta;
  j.vida = 0;
  j.ferido = 0;                    // caiu: já pode trocar de classe
  j.espera = 1;
  enviar(ws, { morreu: info });
}

// levanta quem está caído: no lugar escolhido na hora da queda
function levantar(j) {
  const volta = j.morto;
  j.morto = null;
  j.ignorar = Date.now() + 700;
  j.ultimo = Date.now();
  return volta;
}

module.exports = { cair, levantar };
