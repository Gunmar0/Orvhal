// Telegram, tela, mapa e controles
const tg = window.Telegram && window.Telegram.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
}

const tela = document.getElementById('tela');
const ctx = tela.getContext('2d');
const AFASTAR = 0.75;     // câmera: 1 = perto; menor = mais mapa na tela
function ajustar() {      // em telas grandes a imagem é ampliada, para ninguém enxergar longe demais
  const zoom = Math.max(AFASTAR, innerWidth / 1200, innerHeight / 1200);
  tela.width = Math.round(innerWidth / zoom);
  tela.height = Math.round(innerHeight / zoom);
}
addEventListener('resize', ajustar);
ajustar();

const BLOCO = 48;          // tamanho de cada quadrado do mapa
const TAMANHO = 100;       // o mapa tem 100 x 100 quadrados
const CENTRO = TAMANHO * 48 / 2;
const VELOCIDADE = 160;    // velocidade do guerreiro
const heroi = { x: CENTRO, y: CENTRO };

let masmorra = false;                 // dentro da sala da masmorra
let noCampo = true;                   // no primeiro mapa, onde fica a cripta
const naCripta = (c, l) => c >= 44 && c <= 55 && l >= 44 && l <= 53;
const SALA = { ini: 44, fim: 55 };
// praça das bases (7 x 7), igual à do servidor (src/mapa.js)
const naPraca = (c, l) => !masmorra && Math.abs(l * BLOCO + 24 - CENTRO - 24) <= 192 &&
  [216, TAMANHO * BLOCO - 216].some(x => Math.abs(c * BLOCO + 24 - x) <= 192);
const temArvore = (c, l) => !naPraca(c, l) && !naArena(c, l) && (c * 31 + l * 17) % 29 === 0 && c > 6 && c < TAMANHO - 7 && l > 0 && l < TAMANHO - 1 && !naCripta(c, l);
const CHAMA = { x: CENTRO, y: CENTRO - 600, raio: 170 };   // mesmo lugar do servidor (src/mapa.js)
const naArena = (c, l) => noCampo && !masmorra && Math.hypot(c * BLOCO + 24 - CHAMA.x, l * BLOCO + 24 - CHAMA.y) < 200;
function temPedra(c, l) {
  if (naArena(c, l)) return false;
  if (!masmorra && naCripta(c, l)) return noCampo && c >= 48 && c <= 51 && l >= 46 && l <= 49;   // o prédio bloqueia
  if (masmorra) return c <= SALA.ini || l <= SALA.ini || c >= SALA.fim || l >= SALA.fim ||
    ((c === SALA.ini + 1 || c === SALA.fim - 1) && (l === SALA.ini + 1 || l === SALA.fim - 1));   // braseiros nos cantos
  const borda = c <= 0 || l <= 0 || c >= TAMANHO - 1 || l >= TAMANHO - 1;
  return borda || !naPraca(c, l) && (c * 7 + l * 13) % 23 === 0 || temArvore(c, l);
}

function livre(x, y) {
  return [[-10, 2], [10, 2], [-10, 16], [10, 16]].every(([dx, dy]) =>
    !temPedra(Math.floor((x + dx) / BLOCO), Math.floor((y + dy) / BLOCO)));
}

const teclas = {};
addEventListener('keydown', e => { if (e.target.tagName !== 'INPUT') teclas[e.key.toLowerCase()] = true; });
addEventListener('keyup', e => teclas[e.key.toLowerCase()] = false);

let toque = null;         // o dedo que faz o herói andar; os outros dedos ficam livres para os botões
tela.addEventListener('pointerdown', e => {
  if (toque && !e.isPrimary) return;
  toque = { dedo: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY };
});
tela.addEventListener('pointermove', e => { if (toque && toque.dedo === e.pointerId) { toque.x = e.clientX; toque.y = e.clientY; } });
const soltarDedo = e => { if (toque && toque.dedo === e.pointerId) toque = null; };
addEventListener('pointerup', soltarDedo);
addEventListener('pointercancel', soltarDedo);

// botão de luta: age assim que o dedo encosta, mesmo com outro dedo andando
// (com dois dedos na tela o celular não gera o "click"; ele fica só para o teclado)
function aoTocar(botao, acao) {
  let quando = -Infinity;
  botao.addEventListener('pointerdown', e => { if (e.button) return; quando = performance.now(); acao(); });
  botao.onclick = () => { if (performance.now() - quando > 1000) acao(); };
}

// ataque: só sai com Espaço (PC) ou com o botão (celular). Segurar continua atacando. Ligado em 43-controles.js
const ataque = { apertado: false, pedido: false };      // pedido: um toque rápido espera aqui até ser enviado

function direcao() {
  let x = (teclas.d || teclas.arrowright ? 1 : 0) - (teclas.a || teclas.arrowleft ? 1 : 0);
  let y = (teclas.s || teclas.arrowdown ? 1 : 0) - (teclas.w || teclas.arrowup ? 1 : 0);
  if (toque) {
    const dx = toque.x - toque.x0, dy = toque.y - toque.y0;
    if (Math.hypot(dx, dy) > 10) { x = dx; y = dy; }
  }
  const n = Math.hypot(x, y) || 1;
  return { x: x / n, y: y / n };
}

function caixa(cor, x, y, l, a) { ctx.fillStyle = cor; ctx.fillRect(x, y, l, a); }
