// Cidadela do Sol Morto (quarta região): monstros, ruínas e brasas no ar
for (const [nome, metade] of Object.entries({
  cavaleiro: ['......kk', '.....krr', '....kkkr', '...kqqqq', '...kqkkk', '...kqkok', '.kkkqqqq', 'kqqqkkkk', 'kqnqkqqy', 'kqqqkqyy', 'kkkqkqqy', '...kkyyy', '...kqqkk', '...kqqk.', '...kkkk.'],
  sombra: ['.......k', '.....kkd', '....kddd', '...kdddd', '..kddood', '..kddoyd', '..kddddd', 'k..kddkk', 'dk.kdddd', '.dkkdvvd', '..kddvvv', '...kddvv', '..kdkddd', '.kd..kdk', '.k....k.'],
  solmorto: ['y.......y', '.y...y..y', '.yy..yy.y', '..yy.yyyy', '...kkkkkk', '..kooooyy', '..koooooo', '..kokkooo', '..kokwkoo', '..kooooko', '.kkkoooko', 'kddkkkkkk', 'kdrdkyyoo', 'kdrdkyooy', 'kddkdkyyy', 'kkk.kddkk', '....kkkk.']
})) IMAGENS[nome] = desenharLinhas(espelhado(metade));

IMAGENS.ruina = telaPequena(16, 16, r => {     // coluna quebrada
  r('#1d0f0e', 1, 13, 15, 2);
  r.bloco(5, 4, 6, 9, 'p'); r('n', 5, 4, 2, 9); r('q', 9, 4, 2, 9); r.bloco(4, 12, 8, 2, 'n');
  r('k', 5, 3, 2, 1); r('k', 8, 2, 3, 2); r('p', 8, 3, 2, 1); r.bloco(12, 11, 2, 2, 'q'); r('o', 2, 12, 2, 1);
});
IMAGENS.brasas = telaPequena(10, 7, r => { r('#1d0f0e', 1, 4, 8, 2); r('r', 2, 4, 3, 1); r('o', 6, 3, 2, 2); r('y', 3, 3, 1, 1); });

const moedasSemBrasas = desenharMoedas;
desenharMoedas = (camX, camY) => {
  moedasSemBrasas(camX, camY);
  if (masmorra || (DADOS.MAPAS[mapa] || {}).chave !== 'cidadela') return;                       // brasas subindo, presas ao mundo
  const t = performance.now() / 1000, l = tela.width + 40, a = tela.height + 40;
  for (let i = 0; i < 45; i++) {
    const x = (((i * 137 + Math.sin(t + i) * 16 - camX) % l) + l) % l - 20;
    const y = (((i * 89 - t * (18 + i % 5 * 7) - camY) % a) + a) % a - 20;
    caixa(i % 3 ? 'rgba(255, 138, 47, .75)' : 'rgba(255, 211, 90, .75)', Math.round(x), Math.round(y), i % 4 ? 2 : 3, i % 4 ? 2 : 3);
  }
};
