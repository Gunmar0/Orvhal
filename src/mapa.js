// formato do mapa, bases e distâncias
const BLOCO = 48, TAMANHO = 100, MEIO = TAMANHO * BLOCO / 2;   // MEIO também é o centro do mapa
const POR_MAPA = 129;   // 32 monstros por quadrante e 1 chefe
const VISAO = 750;      // cada jogador só recebe o que está por perto
const SALA = { ini: 44, fim: 55 };   // parede da sala da masmorra (em quadrados)
const paredeDaSala = (c, l) => c <= SALA.ini || l <= SALA.ini || c >= SALA.fim || l >= SALA.fim ||
  ((c === SALA.ini + 1 || c === SALA.fim - 1) && (l === SALA.ini + 1 || l === SALA.fim - 1));   // braseiros nos cantos
const temArvore = (c, l) => (c * 31 + l * 17) % 29 === 0 && c > 6 && c < TAMANHO - 7 && l > 0 && l < TAMANHO - 1 && !naCripta(c, l);
const PORTAL_MASMORRA = { x: MEIO, y: MEIO };   // portal verde, no centro do campo
const naCripta = (c, l) => c >= 44 && c <= 55 && l >= 44 && l <= 53;   // terreno da cripta: sem pedras nem árvores
const predioDaCripta = (c, l) => c >= 48 && c <= 51 && l >= 46 && l <= 49;  // não dá para atravessar
function temPedra(c, l) {
  if (naCripta(c, l)) return false;
  const borda = c <= 0 || l <= 0 || c >= TAMANHO - 1 || l >= TAMANHO - 1;
  return borda || (c * 7 + l * 13) % 23 === 0 || temArvore(c, l);
}
const bloqueado = (c, l, mapa) => mapa >= 10 ? paredeDaSala(c, l) : (mapa === 0 && predioDaCripta(c, l)) || temPedra(c, l);
const livre = (x, y, mapa = 0) => [[-10, 2], [10, 2], [-10, 16], [10, 16]].every(([dx, dy]) =>
  !bloqueado(Math.floor((x + dx) / BLOCO), Math.floor((y + dy) / BLOCO), mapa));
const limitar = (v, min) => Math.max(min, Math.min(min + MEIO - 1, v));
const BASES = { brasa: { x: 168, y: MEIO }, pacto: { x: TAMANHO * BLOCO - 168, y: MEIO } };
const zonaDaBase = (x, y) => Object.values(BASES).some(b => Math.hypot(x - b.x, y - b.y) < 150);  // monstros não entram
const naBase = (x, y) => Object.values(BASES).some(b => Math.hypot(x - b.x, y - b.y) < 120);
const perTo = (j, dy, raio) => Math.hypot(j.x - BASES[j.nacao].x, j.y - (BASES[j.nacao].y + dy)) < raio;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
module.exports = { PORTAL_MASMORRA, SALA, BLOCO, TAMANHO, MEIO, POR_MAPA, VISAO, temPedra, livre, limitar, BASES, zonaDaBase, naBase, perTo, dist };
