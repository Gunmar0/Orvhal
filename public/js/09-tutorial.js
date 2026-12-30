// tutorial
// ---------- tutorial ----------
const PASSOS = [
  ['Andar e lutar', 'Arraste o dedo para andar (no PC, use as setas). O ataque é automático quando um inimigo está ao alcance.'],
  ['Sua base', 'O piso calçado protege você dos ataques. O Mercador vende poções e o Ferreiro cuida de armas e armaduras. Portal azul avança, amarelo volta, cinza está fechado.'],
  ['História', 'Em cada mapa há alguém esperando por você na base, com um ! dourado sobre a cabeça. Chegue perto e toque em Falar: cada conversa revela um pedaço do que aconteceu com o sol, e dá um bom prêmio. No Menu, a História lembra o que fazer.'],
  ['Missões e portal', 'Veja as missões no Menu. Para abrir o portal das Criptas: nível 3, 10 Cinzentos e o chefe, no mesmo dia. O Ermo Gelado pede nível 8, 8 Esqueletos e 8 Espectros; a Cidadela, nível 15, 8 Lobos e 6 Golems. As próximas regiões seguem a mesma regra: veja as Missões.'],
  ['Guerra e grupo', 'Até o nível 10, um escudo protege você dos rivais. Depois disso, e sempre perto da Chama, eles atacam fora das bases. Use as habilidades e a Poção na barra de baixo e o Chat para chamar aliados.']
];
let passo = 0;
function mostrarPasso(n) {
  passo = n;
  el('tutorial').hidden = false;
  texto('tutorialTitulo', PASSOS[n][0]);
  texto('tutorialTexto', PASSOS[n][1]);
  texto('tutorialProximo', n === PASSOS.length - 1 ? 'Jogar' : 'Próximo');
}
function fecharTutorial() {
  el('tutorial').hidden = true;
  try { localStorage.setItem('orvhal-tutorial', '1'); } catch (e) {}
}
el('tutorialProximo').onclick = () => passo === PASSOS.length - 1 ? fecharTutorial() : mostrarPasso(passo + 1);
el('tutorialPular').onclick = fecharTutorial;
el('abrirAjuda').onclick = () => mostrarPasso(0);
menu.querySelectorAll('button[data-classe]').forEach(b => b.addEventListener('click', () => {
  let visto = false;
  try { visto = !!localStorage.getItem('orvhal-tutorial'); } catch (e) {}
  if (!visto) mostrarPasso(0);
}));
