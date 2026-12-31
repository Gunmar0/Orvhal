// conquistas e títulos: o que cada conta já fez. A lista, as metas e os títulos estão em public/conquistas.js
const { CONQUISTAS, conquistaDe, tituloDe } = require('../public/conquistas');
const { PASSOS } = require('../public/jornada');
const { MAPAS, PECAS, CONJUNTOS } = require('./regras');
const { jogadores, enviar } = require('./estado');

// j.conquistas = { contas: { abates: 12, ... }, feitas: ['abates1', ...], titulo: 'abates1' ou '' }
const novas = () => ({ contas: {}, feitas: [], titulo: '' });
function ler(texto) {                          // o que veio do banco, conferido
  let d;
  try { d = JSON.parse(texto); } catch (e) { return novas(); }
  if (!d || typeof d !== 'object') return novas();
  const contas = {};
  for (const [k, n] of Object.entries(d.contas || {})) if (Number.isFinite(n) && n > 0) contas[k] = n;
  const feitas = Array.isArray(d.feitas) ? d.feitas.filter(k => conquistaDe(k)) : [];
  return { contas, feitas, titulo: feitas.includes(d.titulo) ? d.titulo : '' };
}

// chamado pelo combate, masmorra, guerra... O aviso na tela sai em conferir()
function contar(j, conta, n = 1) {
  if (!j?.conquistas) return;
  j.conquistas.contas[conta] = (j.conquistas.contas[conta] || 0) + n;
  j.conquistasMudou = true;
  for (const avisar of ouvintes) avisar(j, conta, n);
}
const ouvintes = [];                          // as crônicas usam a mesma contagem (src/jornada.js)
const aoContar = f => ouvintes.push(f);

// estas saem do que a conta já tem, então valem também para o que foi feito antes de as conquistas existirem
const DO_PROGRESSO = {
  aprendiz: j => j.jornada?.passo >= PASSOS.length ? 1 : j.conquistas.contas.aprendiz || 0,      // também para quem já jogava antes dos primeiros passos, ou pulou
  nivel: j => Math.max(...Object.values(j.fichas).map(f => f.nivel)),
  capitulos: j => j.historia?.cap || 0,
  chefesDiferentes: j => MAPAS.filter((_, i) => j.conquistas.contas['chefe_' + i] || (j.historia?.cap || 0) > i).length,   // concluir o capítulo pede o chefe do mapa
  lendarios: j => Object.values(j.fichas).reduce((s, f) => s + f.mochila.filter(i => i.grau === 3).length, 0),
  conjunto: j => Math.max(...Object.values(j.fichas).flatMap(f => Object.keys(CONJUNTOS).map(c => PECAS.filter(p => f.mochila.some(i => i.conj === c && i.peca === p)).length)))
};
const quanto = (j, conta) => DO_PROGRESSO[conta] ? DO_PROGRESSO[conta](j) : j.conquistas.contas[conta] || 0;

let espera = 0;
function conferir(dt) {                        // a cada 2 segundos, para quem está em jogo
  if ((espera -= dt) > 0) return;
  espera = 2;
  for (const [ws, j] of jogadores) {
    if (!j.ficha || !j.conquistas) continue;
    const ganhas = CONQUISTAS.filter(c => !j.conquistas.feitas.includes(c.chave) && quanto(j, c.conta) >= c.meta).map(c => c.chave);
    if (!ganhas.length) continue;
    j.conquistas.feitas.push(...ganhas);
    j.conquistasMudou = true;
    enviar(ws, { conquista: ganhas });
  }
}

function escolher(ws, j, chave) {              // '' tira o título
  if (!j.conquistas || (chave && !j.conquistas.feitas.includes(chave))) return;
  if (j.conquistas.titulo !== chave) { j.conquistas.titulo = chave; j.conquistasMudou = true; }
  mostrar(ws, j);
}
// a lista só é enviada quando a janela pede, para não gastar internet a cada monstro
const mostrar = (ws, j) => j.conquistas && enviar(ws, { conquistas: { feitas: j.conquistas.feitas, titulo: j.conquistas.titulo,
  contas: Object.fromEntries([...new Set(CONQUISTAS.map(c => c.conta))].map(k => [k, quanto(j, k)])) } });
const titulo = j => tituloDe(j.conquistas?.titulo);

module.exports = { CONQUISTAS, tituloDe, novas, ler, contar, aoContar, quanto, conferir, escolher, mostrar, titulo };
