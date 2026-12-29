// chat e missões
// ---------- online ----------
let outros = [];
function mostrarFala() {}          // o chat fica em 18-moderacao.js, que substitui esta função

// ---------- missões ----------
const painel = document.getElementById('missoes');
document.getElementById('abrirMissoes').onclick = () => painel.hidden = !painel.hidden;
function mostrarMissoes(p) {
  const linha = (texto, feito, meta, xp) => `${feito >= meta ? '✅' : '⬜'} ${texto}: ${feito}/${meta} (+${xp} XP)`;
  const novo = ['Missões de hoje',
    linha('Derrote Cinzentos', p.cinzentos, 10, 100),
    linha('Ajude a vencer um chefe', p.chefe, 1, 150),
    linha('Derrube um rival', p.rival, 1, 100),
    linha('Derrote Esqueletos (Criptas)', p.esqueletos, 8, 150),
    linha('Derrote Espectros (Criptas)', p.espectros, 8, 150),
    linha('Derrote Lobos (Ermo)', p.lobos, 8, 250),
    linha('Derrote Golems (Ermo)', p.golems, 6, 250),
    linha('Derrote Cavaleiros (Cidadela)', p.cavaleiros, 8, 600),
    linha('Derrote Sombras (Cidadela)', p.sombras, 8, 600)].join('\n');
  if (painel.textContent !== novo) painel.textContent = novo;
}
