// tela inicial, retratos das classes e brasões das nações
ARTE.retrato_guerreiro = [
  '........rrrr........',
  '.......rrrrrr.......',
  '......krrrrrrk......',
  '....kkkkkkkkkkkk....',
  '...kcccccccccccck...',
  '..kcccccccccccccck..',
  '..kccggggggggggcck..',
  '..kcckkkkkkkkkkcck..',
  '..kcckkookkookkcck..',
  '..kcccccccccccccck..',
  '..kgcccgkcckgcccgk..',
  '...kgccgkcckgccgk...',
  '..kkkgggkkkkgggkkk..',
  '.krrkyyyyyyyyyykrrk.',
  'krrkcccyyccyyccckrrk',
  'krrkccccyyyycccckrrk',
  'krkggccccccccccggkrk',
  'kk.kyyyyyyyyyyyyk.kk',
  '...kggggggggggggk...',
  '...kkkkkkkkkkkkkk...'
];
ARTE.retrato_mago = [
  '.........kk.........',
  '........kuuk........',
  '.......kuuuuk.......',
  '......kuuuuuuk......',
  '.....kuuuyyuuuk.....',
  '....kuuuuuuuuuuk....',
  '...kuuuuuuuuuuuuk...',
  'kkkkyyyyyyyyyyyykkkk',
  'kuuuuuuuuuuuuuuuuuuk',
  '.kkkkkkkkkkkkkkkkkk.',
  '...kssssssssssssk...',
  '...kskkzsssszkksk...',
  '...kssssssssssssk...',
  '...kwwwwkkkkwwwwk...',
  '..kuwwwwwwwwwwwwuk..',
  '.kuuwwwwwwwwwwwwuuk.',
  'kuuuuwwwwwwwwwwuuuuk',
  'kuuyuuwwwwwwwwuuyuuk',
  'kuuyuuuwwwwwwuuuyuuk',
  'kkkkkkkkkkkkkkkkkkkk'
];
ARTE.escudo_brasa = [
  'kkkkkkkkkkkkkkkk',
  'kyyyyyyyyyyyyyyk',
  'kyrrrrrrrrrrrryk',
  'kyrrrrroorrrrryk',
  'kyrrrroooorrrryk',
  'kyrrrooyyoorrryk',
  'kyrrooyyyyoorryk',
  'kyrrooywwyoorryk',
  'kyrrooyyyyoorryk',
  '.kyrroooooorryk.',
  '.kyrrrrrrrrrryk.',
  '..kyrrrrrrrryk..',
  '...kyrrrrrryk...',
  '....kyrrrryk....',
  '.....kyyyyk.....',
  '......kkkk......'
];
ARTE.escudo_pacto = [
  'kkkkkkkkkkkkkkkk',
  'kcccccccccccccck',
  'kcvvvvvvvvvvvvck',
  'kcvvvvwwwwvvvvck',
  'kcvvvwwwwwwvvvck',
  'kcvvwwvvvvwwvvck',
  'kcvvwwvvvvwwvvck',
  'kcvvwwvvvvwwvvck',
  'kcvvvwwwwwwvvvck',
  '.kcvvvwwwwvvvck.',
  '.kcvvvvvvvvvvck.',
  '..kcvzvvvvzvck..',
  '...kcvvvvvvck...',
  '....kcvvvvck....',
  '.....kcccck.....',
  '......kkkk......'
];

document.querySelectorAll('canvas[data-arte]').forEach(c => {   // pinta cada desenho no seu cartão
  const linhas = ARTE[c.dataset.arte];
  c.width = linhas[0].length;
  c.height = linhas.length;
  const g = c.getContext('2d');
  linhas.forEach((linha, y) => [...linha].forEach((letra, x) => {
    if (CORES[letra]) { g.fillStyle = CORES[letra]; g.fillRect(x, y, 1, 1); }
  }));
});

const botaoJogar = document.getElementById('jogar');
function liberarJogo() {
  botaoJogar.disabled = false;
  botaoJogar.textContent = '⚔️ Jogar';
}
botaoJogar.onclick = () => menu.classList.remove('na-capa');
if (!online) liberarJogo();
else ws.addEventListener('message', function esperar(e) {   // libera quando o servidor responder
  if (!JSON.parse(e.data).entrou) return;
  ws.removeEventListener('message', esperar);
  liberarJogo();
});

// cena: o sol morrendo atrás das ruínas, com cinzas caindo
const cena = document.getElementById('cena').getContext('2d');
function pintar(cor, x, y, l, a) { cena.fillStyle = cor; cena.fillRect(Math.round(x), Math.round(y), l, a); }
function desenharCena(agora) {
  if (!menu.classList.contains('na-capa')) return;            // para quando o jogo começa
  const t = agora / 1000;
  ['#140d12', '#22101a', '#351421', '#4d1a22', '#6b2320', '#8a3320'].forEach((cor, i) => pintar(cor, 0, i * 12, 160, 12));
  for (const [raio, cor] of [[26, '#a3342a'], [22, '#e0602a'], [15, '#ff9a3a']]) {
    const r = raio + (raio === 26 ? Math.round(Math.sin(t * 2)) : 0);
    for (let y = -r; y <= r; y++) {
      const meia = Math.floor(Math.sqrt(r * r - y * y));
      pintar(cor, 80 - meia, 52 + y, meia * 2, 1);
    }
  }
  for (let x = 0; x < 160; x++) {                              // montanhas
    const alto = 62 + Math.abs(((x + 20) % 50) - 25) * 0.7;
    pintar('#1b0f16', x, alto, 1, 90 - Math.floor(alto));
  }
  for (const [x, a] of [[14, 40], [30, 28], [122, 34], [140, 46]]) {   // torres em ruínas
    pintar('#0b0609', x, 80 - a, 10, a);
    pintar('#0b0609', x - 1, 76 - a, 3, 5);
    pintar('#0b0609', x + 8, 77 - a, 3, 4);
    pintar('#ff9a3a', x + 4, 86 - a, 2, 3);
  }
  pintar('#0b0609', 0, 80, 160, 10);
  for (let i = 0; i < 40; i++) {                               // cinzas
    const y = (i * 23 + t * (6 + i % 5)) % 90;
    const x = (i * 41 + Math.sin(t + i) * 6 + 160) % 160;
    pintar(i % 7 ? '#8b8f99' : '#ff7a2f', x, y, 1, 1);
  }
  requestAnimationFrame(desenharCena);
}
requestAnimationFrame(desenharCena);
