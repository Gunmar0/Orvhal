// formato do mapa, bases e distâncias
const BLOCO = 48, TAMANHO = 100, MEIO = TAMANHO * BLOCO / 2;   // MEIO também é o centro do mapa
const POR_MAPA = 129;   // 32 monstros por quadrante e 1 chefe
const VISAO = 750;      // cada jogador só recebe o que está por perto
function temPedra(c, l) {
  const borda = c <= 0 || l <= 0 || c >= TAMANHO - 1 || l >= TAMANHO - 1;
  return borda || (c * 7 + l * 13) % 23 === 0;
}
const livre = (x, y) => [[-10, 2], [10, 2], [-10, 16], [10, 16]].every(([dx, dy]) =>
  !temPedra(Math.floor((x + dx) / BLOCO), Math.floor((y + dy) / BLOCO)));
const limitar = (v, min) => Math.max(min, Math.min(min + MEIO - 1, v));
const BASES = { brasa: { x: 168, y: MEIO }, pacto: { x: TAMANHO * BLOCO - 168, y: MEIO } };
const zonaDaBase = (x, y) => Object.values(BASES).some(b => Math.hypot(x - b.x, y - b.y) < 150);  // monstros não entram
const naBase = (x, y) => Object.values(BASES).some(b => Math.hypot(x - b.x, y - b.y) < 120);
const perTo = (j, dy, raio) => Math.hypot(j.x - BASES[j.nacao].x, j.y - (BASES[j.nacao].y + dy)) < raio;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
module.exports = { BLOCO, TAMANHO, MEIO, POR_MAPA, VISAO, temPedra, livre, limitar, BASES, zonaDaBase, naBase, perTo, dist };
