// monstros quando aberto sem servidor
const status = { arma: 0, pocoes: 0, vida: 100, xp: 0, nivel: 1, espera: 0 };
function novoMonstro() {
  let x, y;
  do {
    x = Math.random() * TAMANHO * BLOCO;
    y = Math.random() * TAMANHO * BLOCO;
  } while (!livre(x, y) || Math.hypot(x - heroi.x, y - heroi.y) < 250);
  return { x, y, vida: 40, espera: 0 };
}
const MEIO = TAMANHO * BLOCO / 2;   // cada quadrante tem metade do mapa
const limitar = (v, min) => Math.max(min, Math.min(min + MEIO - 1, v));
function ponto(q) {
  const qx = q % 2 * MEIO, qy = Math.floor(q / 2) * MEIO;
  let x, y;
  do {
    x = qx + Math.random() * MEIO;
    y = qy + Math.random() * MEIO;
  } while (!livre(x, y) || Math.hypot(x - heroi.x, y - heroi.y) < 250);
  return { x, y, qx, qy, rumo: Math.random() * 7, troca: 0 };
}
function novoMonstro(q) {
  return { ...ponto(q), q, vida: 40, max: 40, dano: 7, espera: 0 };
}
let avisoChefe = 0;
function novoChefe() {
  const q = Math.floor(Math.random() * 4);
  avisoChefe = 4;
  return { ...ponto(q), q, chefe: true, vida: 400, max: 400, dano: 18, espera: 0 };
}
// 16 monstros (4 por quadrante) e, na última posição, o chefe
const criar = i => i === 16 ? novoChefe() : novoMonstro(i % 4);
const monstros = Array.from({ length: 17 }, (_, i) => criar(i));

let classe = null;   // o jogo fica parado até escolher
let raio = null;
let ws = null;
let placar = null;
let nacao = null;
