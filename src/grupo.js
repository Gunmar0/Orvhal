// grupos de até 4 jogadores da mesma nação (são desfeitos quando o servidor reinicia)
const { jogadores, chaveDe } = require('./estado');

const MAXIMO = 4;
const grupos = new Map();          // código -> { nacao, chaves }

const online = chave => [...jogadores].find(([, j]) => chaveDe(j) === chave);
const codigoDe = j => [...grupos].find(([, g]) => g.chaves.has(chaveDe(j)))?.[0];

function sair(j) {
  const codigo = codigoDe(j);
  if (!codigo) return;
  grupos.get(codigo).chaves.delete(chaveDe(j));
  if (!grupos.get(codigo).chaves.size) grupos.delete(codigo);
}

const limpar = () => grupos.clear();

function criarGrupo(j) {
  sair(j);
  let codigo;
  do codigo = String(1000 + Math.floor(Math.random() * 9000)); while (grupos.has(codigo));
  grupos.set(codigo, { nacao: j.nacao, chaves: new Set([chaveDe(j)]) });
}

function entrarGrupo(j, codigo) {   // devolve o motivo, se não der
  const g = grupos.get(codigo);
  if (!g) return 'Não achei esse código';
  if (g.nacao !== j.nacao) return 'Esse grupo é da outra nação';
  if (g.chaves.has(chaveDe(j))) return null;
  if (g.chaves.size >= MAXIMO) for (const c of g.chaves) if (!online(c)) { g.chaves.delete(c); break; }
  if (g.chaves.size >= MAXIMO) return 'O grupo já está cheio';
  sair(j);
  g.chaves.add(chaveDe(j));
  return null;
}

// companheiros conectados e jogando (sem contar você), como [conexão, jogador]
function companheiros(j) {
  const codigo = codigoDe(j);
  if (!codigo) return [];
  return [...grupos.get(codigo).chaves].filter(c => c !== chaveDe(j)).map(online).filter(p => p && p[1].classe);
}

function resumo(j) {               // o que a tela do jogador precisa saber
  const codigo = codigoDe(j);
  if (!codigo) return null;
  return { codigo, membros: companheiros(j).filter(([, o]) => !require('./poderes').invisivel(o)).map(([, o]) => ({
    nome: o.nome, classe: o.classe, nivel: o.ficha.nivel, vida: require('./estado').vidaEmPorcento(o), x: Math.round(o.x), y: Math.round(o.y), mapa: o.mapa })) };
}

// todos os outros do grupo que estão conectados
function conectados(j) {
  const codigo = codigoDe(j);
  return codigo ? [...grupos.get(codigo).chaves].filter(c => c !== chaveDe(j)).map(online).filter(Boolean) : [];
}

module.exports = { limpar, online: conectados, sair, criarGrupo, entrarGrupo, companheiros, resumo };
