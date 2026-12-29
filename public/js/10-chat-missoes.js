// chat e missões
// ---------- online ----------
let outros = [];
function mostrarFala() {}          // o chat fica em 18-moderacao.js, que substitui esta função

// ---------- missões ----------
const painel = document.getElementById('missoes');
document.getElementById('abrirMissoes').onclick = () => painel.hidden = !painel.hidden;
function mostrarMissoes(p) {
  const linha = (texto, feito, meta, xp) => `${feito >= meta ? '✅' : '⬜'} ${texto}: ${feito}/${meta} (+${xp} XP)`;
  const novo = ['Missões de hoje', ...Object.entries(DADOS.MISSOES).map(([k, m]) => linha(m.texto, p[k] || 0, m.meta, m.xp))].join('\n');
  if (painel.textContent !== novo) painel.textContent = novo;
}
