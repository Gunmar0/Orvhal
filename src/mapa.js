// formato do mapa, bases e distâncias
const BLOCO = 48, TAMANHO = 100, MEIO = TAMANHO * BLOCO / 2;   // MEIO também é o centro do mapa
const POR_MAPA = 129;   // 32 monstros por quadrante e 1 chefe
const VISAO = 750;      // cada jogador só recebe o que está por perto
const SALA = { ini: 44, fim: 55 };   // parede da sala da masmorra (em quadrados)
const paredeDaSala = (c, l) => c <= SALA.ini || l <= SALA.ini || c >= SALA.fim || l >= SALA.fim ||
  ((c === SALA.ini + 1 || c === SALA.fim - 1) && (l === SALA.ini + 1 || l === SALA.fim - 1));   // braseiros nos cantos
// praça das bases: 7 x 7 quadrados (o centro fica no meio de um quadrado)
const BASES = { brasa: { x: 216, y: MEIO + 24 }, pacto: { x: TAMANHO * BLOCO - 216, y: MEIO + 24 } };
const MEIA_BASE = 3.5 * BLOCO;
const naArea = (x, y, meia) => Object.values(BASES).some(b => Math.abs(x - b.x) <= meia && Math.abs(y - b.y) <= meia);
const naPraca = (c, l) => naArea(c * BLOCO + 24, l * BLOCO + 24, MEIA_BASE + BLOCO / 2);   // sem pedras nem árvores, com 1 de folga
const temArvore = (c, l) => !naPraca(c, l) && !naArena(c, l) && (c * 31 + l * 17) % 29 === 0 && c > 6 && c < TAMANHO - 7 && l > 0 && l < TAMANHO - 1 && !naCripta(c, l);
const PORTAL_MASMORRA = { x: MEIO, y: MEIO };   // portal verde, no centro do campo
const naCripta = (c, l) => c >= 44 && c <= 55 && l >= 44 && l <= 53;   // terreno da cripta: sem pedras nem árvores
const predioDaCripta = (c, l) => c >= 48 && c <= 51 && l >= 46 && l <= 49;  // não dá para atravessar
// Chama de Orvhal: onde acontece a guerra das 21h, na mesma distância das duas bases
const ARENA = { x: MEIO, y: MEIO - 600, raio: 170, semMonstros: 250, fechada: false,
  mundial: false, tregua: 680 };       // tregua: tamanho da zona, muda com /zonachefe. mundial: o chefe semanal está no altar; em volta dele as nações não lutam entre si
const naArena = (c, l) => Math.hypot(c * BLOCO + 24 - ARENA.x, l * BLOCO + 24 - ARENA.y) < 200;   // sem pedras nem árvores
function temPedra(c, l) {
  if (naCripta(c, l) || naArena(c, l)) return false;
  const borda = c <= 0 || l <= 0 || c >= TAMANHO - 1 || l >= TAMANHO - 1;
  return borda || !naPraca(c, l) && (c * 7 + l * 13) % 23 === 0 || temArvore(c, l);
}
const bloqueado = (c, l, mapa) => mapa >= 10 ? paredeDaSala(c, l) : (mapa === 0 && predioDaCripta(c, l)) || temPedra(c, l);
const livre = (x, y, mapa = 0) => [[-10, 2], [10, 2], [-10, 16], [10, 16]].every(([dx, dy]) =>
  !bloqueado(Math.floor((x + dx) / BLOCO), Math.floor((y + dy) / BLOCO), mapa));
const limitar = (v, min) => Math.max(min, Math.min(min + MEIO - 1, v));
const zonaDaBase = (x, y, mapa = 0) => naArea(x, y, MEIA_BASE + 24) ||
  ((ARENA.fechada || ARENA.mundial) && mapa === 0 && Math.hypot(x - ARENA.x, y - ARENA.y) < ARENA.semMonstros);  // monstros não entram
const naBase = (x, y) => naArea(x, y, MEIA_BASE);
const perTo = (j, dy, raio, dx = 0) => Math.hypot(j.x - (BASES[j.nacao].x + dx), j.y - (BASES[j.nacao].y + dy)) < raio;
// lugares dentro da praça, contados a partir do centro (repetidos em public/js/11-portal-loja.js)
const MERCADOR = -90, FERREIRO = 90;                 // os dois ficam 80 abaixo do centro
const PERSONAGEM = { dx: 0, dy: 128 };               // quem conta a história (igual em public/js/38-historia.js)
const dxDoPortal = (mapa, subindo) => !subindo ? -80 : mapa ? 80 : 0;   // azul à direita, amarelo à esquerda
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const naTregua = j => ARENA.mundial && j.mapa === 0 && dist(j, ARENA) < ARENA.tregua;
module.exports = { naTregua, PERSONAGEM, MERCADOR, FERREIRO, dxDoPortal, ARENA, PORTAL_MASMORRA, SALA, BLOCO, TAMANHO, MEIO, POR_MAPA, VISAO, temPedra, livre, limitar, BASES, zonaDaBase, naBase, perTo, dist };
