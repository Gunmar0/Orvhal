// chat e missões
// ---------- online ----------
let outros = [];
// ---------- chat ----------
const escrever = document.getElementById('escrever');
const campo = document.getElementById('texto');
document.getElementById('abrirChat').onclick = () => {
  escrever.hidden = !escrever.hidden;
  if (!escrever.hidden) campo.focus();
};
escrever.onsubmit = e => {
  e.preventDefault();
  const texto = campo.value.trim();
  if (texto && ws && ws.readyState === 1) ws.send(JSON.stringify({ chat: texto }));
  campo.value = '';
  campo.blur();
  escrever.hidden = true;
};
function mostrarFala({ nome, nacao: lado, texto }) {
  const linha = document.createElement('div');
  const autor = document.createElement('b');
  autor.style.color = BASES[lado].cor;
  autor.textContent = nome + ': ';
  linha.append(autor, texto);      // texto puro: ninguém consegue injetar código
  const lista = document.getElementById('mensagens');
  lista.append(linha);
  if (lista.children.length > 4) lista.firstChild.remove();
  setTimeout(() => linha.remove(), 15000);
}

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
    linha('Derrote Espectros (Criptas)', p.espectros, 8, 150)].join('\n');
  if (painel.textContent !== novo) painel.textContent = novo;
}
