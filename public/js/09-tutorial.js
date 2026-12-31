// tutorial
// ---------- tutorial ----------
const PASSOS = [
  ['Boas-vindas a Orvhal', 'Andar: no celular, toque na tela e arraste. No PC, use as setas ou WASD. Siga a seta dourada: ela mostra cada um dos seus primeiros passos, e todos dão prêmio.'],
  ['Andar e lutar', 'No celular, toque na tela e arraste: o joystick aparece no seu dedo. Para atacar, segure o botão da espada (ou do cajado). No PC, ande com as setas ou WASD, ataque com Espaço, use as habilidades com 1 a 4 e a poção com 5. Para escolher quem atacar, toque no inimigo ou no botão Alvo (no PC, clique nele ou aperte Tab): ele fica com a marca dourada. Perto da base os Cinzentos são fracos; longe dela, são mais fortes e dão mais XP.'],
  ['Sua base', 'O piso calçado protege você dos ataques. O Mercador vende poções e o Ferreiro cuida de armas e armaduras. Portal azul avança, amarelo volta, cinza está fechado.'],
  ['História', 'Em cada mapa há alguém esperando por você na base, com um ! dourado sobre a cabeça. Chegue perto e toque em Falar: cada conversa revela um pedaço do que aconteceu com o sol, e dá um bom prêmio. No Menu, a História lembra o que fazer.'],
  ['Missões e portal', 'Veja as missões no Menu. Para abrir o portal das Criptas: nível 3, 10 Cinzentos e o chefe, no mesmo dia. O Ermo Gelado pede nível 8, 8 Esqueletos e 8 Espectros; a Cidadela, nível 15, 8 Lobos e 6 Golems. As próximas regiões seguem a mesma regra: veja as Missões.'],
  ['Crônicas e amigos', 'Toda semana há uma crônica nova em Menu, Crônicas: uma história em 3 partes, que abrem na segunda, na quarta e na sexta. Em Menu, Convidar, você chama um amigo, e os dois ganham quando ele chegar ao nível 5.'],
  ['Guerra e grupo', 'Até o nível 10, um escudo protege você dos rivais. Depois disso, e sempre perto da Chama, eles atacam fora das bases. Use as habilidades e a Poção na barra de baixo e o Chat para chamar aliados.']
];
let passo = 0, soUmPasso = false;           // na primeira vez, só as boas-vindas; o resto fica em Menu, Ajuda
function mostrarPasso(n) {
  passo = n;
  el('tutorial').hidden = false;
  texto('tutorialTitulo', PASSOS[n][0]);
  texto('tutorialTexto', PASSOS[n][1]);
  texto('tutorialProximo', soUmPasso || n === PASSOS.length - 1 ? 'Jogar' : 'Próximo');
  el('tutorialPular').hidden = soUmPasso;
}
function fecharTutorial() {
  el('tutorial').hidden = true;
  try { localStorage.setItem('orvhal-tutorial', '1'); } catch (e) {}
}
el('tutorialProximo').onclick = () => soUmPasso || passo === PASSOS.length - 1 ? fecharTutorial() : mostrarPasso(passo + 1);
el('tutorialPular').onclick = fecharTutorial;
el('abrirAjuda').onclick = () => { soUmPasso = false; mostrarPasso(1); };
menu.querySelectorAll('button[data-classe]').forEach(b => b.addEventListener('click', () => {
  let visto = false;
  try { visto = !!localStorage.getItem('orvhal-tutorial'); } catch (e) {}
  if (!visto) { soUmPasso = true; mostrarPasso(0); }
}));
