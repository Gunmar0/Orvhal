// controles: joystick flutuante e botão de ataque no celular; Espaço e teclas 1 a 5 no PC
const joystick = el('joystick'), pino = joystick.firstElementChild, botaoAtacar = el('botaoAtacar');
const RAIO_JOYSTICK = 46;                       // até onde o pino vai; passou disso, o joystick segue o dedo

const usarCelular = () => document.body.classList.add('celular');
if (['android', 'android_x', 'ios'].includes(tg && tg.platform) || matchMedia('(hover: none) and (pointer: coarse)').matches) usarCelular();
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') usarCelular(); });

// ---------- joystick: descansa no canto e pula para onde o dedo encostar ----------
let dedoNoJoystick = null;
function moverJoystick() {
  if (!toque || toque.dedo !== dedoNoJoystick) {
    if (dedoNoJoystick === null) return;
    dedoNoJoystick = null;
    joystick.classList.remove('ativo');
    joystick.style.left = joystick.style.top = pino.style.transform = '';
    return;
  }
  let dx = toque.x - toque.x0, dy = toque.y - toque.y0;
  const d = Math.hypot(dx, dy);
  if (d > RAIO_JOYSTICK) {                      // o centro acompanha o dedo, para virar rápido
    const sobra = 1 - RAIO_JOYSTICK / d;
    toque.x0 += dx * sobra; toque.y0 += dy * sobra;
    dx = toque.x - toque.x0; dy = toque.y - toque.y0;
  }
  joystick.style.left = `${toque.x0}px`;
  joystick.style.top = `${toque.y0}px`;
  pino.style.transform = `translate(${dx}px, ${dy}px)`;
}
tela.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' || !toque || toque.dedo !== e.pointerId) return;
  dedoNoJoystick = e.pointerId;
  joystick.classList.add('ativo');
  moverJoystick();
});
addEventListener('pointermove', moverJoystick);
addEventListener('pointerup', moverJoystick);
addEventListener('pointercancel', moverJoystick);

// ---------- ataque ----------
const quemSegura = new Set();                   // Espaço e o botão podem estar apertados juntos
function apertarAtaque(quem) {
  if (!classe || caido) return;
  quemSegura.add(quem);
  ataque.apertado = ataque.pedido = true;
}
function soltarAtaque(quem) {
  if (quem) quemSegura.delete(quem); else quemSegura.clear();
  ataque.apertado = quemSegura.size > 0;
  botaoAtacar.classList.toggle('apertado', quemSegura.has('botao'));
}
botaoAtacar.addEventListener('pointerdown', e => {
  if (e.button) return;
  try { botaoAtacar.setPointerCapture(e.pointerId); } catch (erro) {}      // o dedo pode escorregar para fora
  apertarAtaque('botao');
  botaoAtacar.classList.add('apertado');
});
for (const fim of ['pointerup', 'pointercancel', 'lostpointercapture']) botaoAtacar.addEventListener(fim, () => soltarAtaque('botao'));
botaoAtacar.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('blur', () => soltarAtaque());                 // saiu da janela com a tecla apertada
document.addEventListener('visibilitychange', () => { if (document.hidden) soltarAtaque(); });

// ---------- teclado: Espaço ataca, 1 a 4 são as habilidades e 5 é a poção ----------
const digitando = e => ['INPUT', 'TEXTAREA'].includes(e.target.tagName);
const botoesDeTecla = [...botoesHabilidade, botaoPocao];
botoesDeTecla.forEach((b, n) => b.dataset.tecla = n + 1);
addEventListener('keydown', e => {
  if (!classe || digitando(e) || e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.code === 'Space') {
    e.preventDefault();                         // Espaço não "clica" no último botão usado
    if (!e.repeat) apertarAtaque('espaco');
    return;
  }
  const tecla = /^(?:Digit|Numpad)([1-5])$/.exec(e.code);
  const n = (tecla ? Number(tecla[1]) : ['1', '2', '3', '4', '5'].indexOf(e.key) + 1) - 1;
  if (n < 0 || e.repeat || caido) return;
  if (n < 4) usarHabilidade(n); else usarPocao();
  const b = botoesDeTecla[n];                   // o botão afunda junto com a tecla
  b.classList.add('apertado');
  setTimeout(() => b.classList.remove('apertado'), 130);
});
addEventListener('keyup', e => {
  if (e.code !== 'Space') return;
  if (classe && !digitando(e)) e.preventDefault();
  soltarAtaque('espaco');
});

// ---------- golpe no ar: sem inimigo ao alcance, o herói ataca para a frente (só na sua tela) ----------
let proximoNoAr = 0;
function golpeNoAr() {
  const agora = performance.now(), mago = classe === 'mago', alcance = mago ? 160 : alcanceEspada;
  if (!online || agora < proximoNoAr) return;
  const perto = (a, d) => Math.hypot(a.x - heroi.x, a.y - heroi.y) < d;
  if (monstros.some(m => !(m.morto > 0) && perto(m, alcance)) || outros.some(o => o.nacao !== nacao && perto(o, alcance))) return;
  if (golpes.some(g => g.fim > agora && Math.hypot(g.x0 - heroi.x, g.y0 - heroi.y) < 48)) return;
  const d = direcao(), lado = (herois.get('eu') || { lado: 1 }).lado, longe = mago ? 130 : 40;
  const parado = !d.x && !d.y;
  golpes.push({ x0: heroi.x, y0: heroi.y, x: heroi.x + (parado ? lado : d.x) * longe, y: heroi.y + (parado ? 0 : d.y) * longe, mago, fim: agora + DURACAO });
  proximoNoAr = agora + (mago ? 900 : 600);
}

const hudSemControles = atualizarHUD;
let classeDoBotao = null;
atualizarHUD = () => {
  hudSemControles();
  if ((!classe || caido) && quemSegura.size) soltarAtaque();
  if (classe !== classeDoBotao) {
    classeDoBotao = classe;
    botaoAtacar.hidden = !classe;
    document.body.classList.toggle('jogando', !!classe);
    comIcone(botaoAtacar, classe === 'mago' ? 'cajado' : 'arma');
  }
  if (ataque.apertado && classe) golpeNoAr();
};
