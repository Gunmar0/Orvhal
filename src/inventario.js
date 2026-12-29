// inventário: quatro espaços equipados e a mochila. Os números estão em public/mapas.js
// cada item: { id, peca, grau (1 raro, 2 épico, 3 lendário), eq (equipado) }
const { PECAS, BONUS, MOCHILA, TAXA_DESMONTE, FRAGMENTOS_DESMONTE, FORJA, nomeItem, vidaMaxima } = require('./regras');

const equipado = (f, peca) => f.mochila.find(i => i.peca === peca && i.eq);
const guardados = f => f.mochila.filter(i => !i.eq).length;
const proximoId = f => f.mochila.reduce((maior, i) => Math.max(maior, i.id), 0) + 1;

// f.arma_rara, f.elmo_rara... dizem a raridade do que está equipado (usado no combate)
function sincronizar(f) {
  for (const peca of PECAS) f[peca + '_rara'] = equipado(f, peca)?.grau || 0;
  f.versao = (f.versao || 0) + 1;                // avisa que a tela precisa ser atualizada
}
// lê o que veio do banco; quem já tinha arma ou armadura rara ganha o item equipado
function preparar(f, texto) {
  let lista = null;
  if (texto) try { lista = JSON.parse(texto); } catch (e) { console.error('Mochila com defeito'); }
  if (!Array.isArray(lista)) lista = PECAS.filter(p => f[p + '_rara'] > 0).map((peca, n) => ({ id: n + 1, peca, grau: f[peca + '_rara'], eq: true }));
  f.mochila = lista.filter(i => PECAS.includes(i.peca) && i.grau >= 1 && i.grau <= 3);
  sincronizar(f);
  return f;
}
// guarda um item novo; se o espaço está vazio, já equipa. Devolve false com a mochila cheia
function adicionar(f, peca, grau) {
  const eq = !equipado(f, peca);
  if (!eq && guardados(f) >= MOCHILA) return false;
  f.mochila.push({ id: proximoId(f), peca, grau, eq });
  sincronizar(f);
  return true;
}
function equipar(f, id) {
  const item = f.mochila.find(i => i.id === id);
  if (!item || item.eq) return false;
  const antes = equipado(f, item.peca);
  if (antes) antes.eq = false;
  item.eq = true;
  sincronizar(f);
  return true;
}
function desequipar(f, peca) {
  const item = equipado(f, peca);
  if (!item || guardados(f) >= MOCHILA) return false;
  item.eq = false;
  sincronizar(f);
  return true;
}
function desmontar(f, id) {      // só o que está na mochila, pagando a taxa
  const item = f.mochila.find(i => i.id === id);
  if (!item || item.eq || f.ouro < TAXA_DESMONTE[item.grau]) return null;
  f.ouro -= TAXA_DESMONTE[item.grau];
  f.fragmentos += FRAGMENTOS_DESMONTE[item.grau];
  f.mochila.splice(f.mochila.indexOf(item), 1);
  sincronizar(f);
  return item;
}
function forjar(f, peca) {       // melhora o que está equipado, ou cria um raro
  if (!PECAS.includes(peca)) return 0;
  const item = equipado(f, peca), grau = item?.grau || 0, custo = FORJA[grau];
  if (!custo || f.ouro < custo.ouro || f.fragmentos < custo.fragmentos) return 0;
  f.ouro -= custo.ouro;
  f.fragmentos -= custo.fragmentos;
  if (item) item.grau++; else f.mochila.push({ id: proximoId(f), peca, grau: 1, eq: true });
  sincronizar(f);
  return grau + 1;
}
const vidaDaFicha = f => Math.round(vidaMaxima(f.nivel) * BONUS.elmo[f.elmo_rara || 0]);

module.exports = { equipado, guardados, sincronizar, preparar, adicionar, equipar, desequipar, desmontar, forjar, vidaDaFicha, nomeItem };
