// inventário: quatro espaços equipados e a mochila. Os números estão em public/mapas.js
// cada item: { id, peca, grau (1 raro, 2 épico, 3 lendário), eq (equipado), conj (conjunto, se tiver) }
const { PECAS, BONUS, MOCHILA, TAXA_DESMONTE, FRAGMENTOS_DESMONTE, FORJA, nomeItem, vidaMaxima, CONJUNTOS, FAIXAS, MATERIAIS, faixaDe, totalDaFaixa } = require('./regras');

const equipado = (f, peca) => f.mochila.find(i => i.peca === peca && i.eq);
const guardados = f => f.mochila.filter(i => !i.eq).length;
const proximoId = f => f.mochila.reduce((maior, i) => Math.max(maior, i.id), 0) + 1;

// f.arma_rara, f.elmo_rara... dizem a raridade do que está equipado (usado no combate)
function sincronizar(f) {
  for (const peca of PECAS) f[peca + '_rara'] = equipado(f, peca)?.grau || 0;
  // bônus de conjunto: com 2 peças iguais equipadas e, somando, com as 4
  const soma = { dano: 1, sofre: 1, vida: 1 };
  for (const [chave, c] of Object.entries(CONJUNTOS)) {
    const n = f.mochila.filter(x => x.eq && x.conj === chave).length;
    for (const bonus of [n >= 2 && c.dois, n >= 4 && c.quatro])
      for (const [k, v] of Object.entries(bonus || {})) soma[k] *= v;
  }
  Object.assign(f, { conj_dano: soma.dano, conj_sofre: soma.sofre, conj_vida: soma.vida });
  f.versao = (f.versao || 0) + 1;                // avisa que a tela precisa ser atualizada
}
// lê o que veio do banco; quem já tinha arma ou armadura rara ganha o item equipado
function preparar(f, texto) {
  let lista = null;
  if (texto) try { lista = JSON.parse(texto); } catch (e) { console.error('Mochila com defeito'); }
  if (!Array.isArray(lista)) lista = PECAS.filter(p => f[p + '_rara'] > 0).map((peca, n) => ({ id: n + 1, peca, grau: f[peca + '_rara'], eq: true }));
  f.mochila = lista.filter(i => PECAS.includes(i.peca) && i.grau >= 1 && i.grau <= 3 && (!i.conj || CONJUNTOS[i.conj]));
  f.materiais = f.materiais || {};
  sincronizar(f);
  return f;
}
// materiais dos monstros: ficam em pilhas e não ocupam lugar na mochila
function ganharMaterial(f, tipo, n = 1) {
  f.materiais[tipo] = (f.materiais[tipo] || 0) + n;
  f.versao++;
}
function vender(f, tipo) {       // vende a pilha inteira e devolve { nome, n, ouro }
  if (!Object.hasOwn(MATERIAIS, tipo) || !f.materiais[tipo]) return null;
  const n = f.materiais[tipo], ouro = n * FAIXAS[faixaDe(tipo)].preco;
  delete f.materiais[tipo];
  f.ouro += ouro;
  f.versao++;
  return { nome: MATERIAIS[tipo], n, ouro };
}
function gastarMateriais(f, faixa, n) {       // tira primeiro das pilhas maiores
  for (const [t, q] of Object.entries(f.materiais).filter(([t]) => faixaDe(t) === faixa).sort((a, b) => b[1] - a[1])) {
    const usa = Math.min(q, n);
    if (usa === q) delete f.materiais[t]; else f.materiais[t] -= usa;
    if (!(n -= usa)) return;
  }
}
// guarda um item novo; se o espaço está vazio, já equipa. Devolve false com a mochila cheia
// peça de conjunto é rara demais para se perder: entra mesmo com a mochila cheia
function adicionar(f, peca, grau, conj) {
  const eq = !equipado(f, peca);
  if (!eq && !conj && guardados(f) >= MOCHILA) return false;
  f.mochila.push({ id: proximoId(f), peca, grau, eq, ...(conj && { conj }) });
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
  if (!custo || f.ouro < custo.ouro || f.fragmentos < custo.fragmentos || totalDaFaixa(f.materiais, custo.faixa) < custo.materiais) return 0;
  gastarMateriais(f, custo.faixa, custo.materiais);
  f.ouro -= custo.ouro;
  f.fragmentos -= custo.fragmentos;
  if (item) item.grau++; else f.mochila.push({ id: proximoId(f), peca, grau: 1, eq: true });
  sincronizar(f);
  return grau + 1;
}
const vidaDaFicha = f => Math.round(vidaMaxima(f.nivel) * BONUS.elmo[f.elmo_rara || 0] * (f.conj_vida || 1));

module.exports = { equipado, guardados, sincronizar, preparar, adicionar, equipar, desequipar, desmontar, forjar, vidaDaFicha, nomeItem, ganharMaterial, vender };
