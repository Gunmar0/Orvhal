// poderes do dono do jogo (/deus, /invisivel e /dano): ficam ligados até ele desligar ou o servidor reiniciar
// Ninguém mais recebe: só os comandos de dono em src/admin.js mexem aqui.
const { chaveDe } = require('./estado');
const ligados = new Map();            // conta -> { deus, invisivel, dano }

const de = j => ligados.size ? ligados.get(String(chaveDe(j))) : undefined;
const imortal = j => !!de(j)?.deus;
const invisivel = j => !!de(j)?.invisivel;
const vezes = j => de(j)?.dano || 1;
// com qualquer poder ligado ele fica de fora das disputas: rivais, guerra e pontos do Forjador
const comPoder = j => !!de(j);

function mudar(j, novo) {
  const p = { deus: false, invisivel: false, dano: 1, ...de(j), ...novo };
  if (p.deus || p.invisivel || p.dano > 1) ligados.set(String(chaveDe(j)), p);
  else ligados.delete(String(chaveDe(j)));
}
const resumo = j => de(j) || null;    // para a tela dele

module.exports = { imortal, invisivel, vezes, comPoder, mudar, resumo };
