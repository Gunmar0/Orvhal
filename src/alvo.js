// alvo de cada jogador: o que ele escolheu (Tab, toque ou botão) e o que está atacando agora
// Guarda o próprio monstro ou jogador, e não o número dele: quando um monstro renasce, outro usa o mesmo número.
const { jogadores } = require('./estado');
const { monstros } = require('./monstros');
const { dist } = require('./mapa');
const poderes = require('./poderes');
const ajustes = require('./ajustes');

const LONGE = 650;                 // mais longe que isso, o alvo escolhido é esquecido
const LEMBRA = 2500;               // ms em que o último atacado continua marcado
const conexaoDe = o => { for (const [ws, p] of jogadores) if (p === o) return ws; };

// 'm12' = monstro 12, 'j5' = jogador 5 (os mesmos nomes que a tela usa). null = não vale mais
function chave(j, o) {
  if (!o || o.morto || o.mapa !== j.mapa || dist(j, o) > LONGE) return null;
  const i = monstros.indexOf(o);
  if (i >= 0) return 'm' + i;
  return o.classe && o.nacao !== j.nacao && !poderes.invisivel(o) && conexaoDe(o) ? 'j' + o.id : null;
}

function escolher(j, pedido) {     // null desmarca
  const [, tipo, n] = /^([mj])(\d{1,9})$/.exec(String(pedido)) || [];
  const o = tipo === 'm' ? monstros[n] : tipo === 'j' ? [...jogadores.values()].find(p => p.id === Number(n)) : null;
  j.alvo = j.classe && !j.morto && chave(j, o) ? o : null;
}

// listas em ordem de prioridade, só com quem está ao alcance
function preferir(j, listas) {
  if (j.alvo && listas.some(l => l.includes(j.alvo))) return j.alvo;
  const lista = listas.find(l => l.length);
  if (!lista) return null;
  if (j.atacando && Date.now() < j.atacandoAte && lista.includes(j.atacando)) return j.atacando;     // não fica trocando entre dois iguais
  return lista.reduce((a, b) => dist(j, b) < dist(j, a) ? b : a);
}
const atacou = (j, o) => { j.atacando = o; j.atacandoAte = Date.now() + LEMBRA; };

function resumo(j) {               // para a tela
  if (j.morto || !j.classe) j.alvo = j.atacando = null;
  const escolhido = j.alvo ? chave(j, j.alvo) : null;
  if (!escolhido) j.alvo = null;
  const atacando = j.atacando && Date.now() < j.atacandoAte ? chave(j, j.atacando) : null;
  if (!atacando) j.atacando = null;
  return { escolhido, atacando, alcance: ajustes.valores.alcanceEspada };
}

module.exports = { escolher, preferir, atacou, resumo };
