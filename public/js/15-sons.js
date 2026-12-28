// sons do jogo, criados na hora pelo navegador (não há arquivos de áudio)
let audio = null, somLigado = true;
try { somLigado = localStorage.getItem('som') !== 'nao'; } catch (e) { /* sem memória no aparelho */ }

function ligarAudio() {                     // o celular só libera o som depois de um toque
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  if (!audio) audio = new Audio();
  if (audio.state === 'suspended') audio.resume();
}
addEventListener('pointerdown', ligarAudio);
addEventListener('keydown', ligarAudio);

// uma nota: frequência inicial e final, duração, formato da onda, volume e atraso
function nota(de, ate, dura, onda = 'square', volume = 0.08, atraso = 0) {
  if (!somLigado || !audio || audio.state !== 'running' || document.hidden) return;
  const t = audio.currentTime + atraso;
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = onda;
  o.frequency.setValueAtTime(de, t);
  o.frequency.exponentialRampToValueAtTime(ate, t + dura);
  g.gain.setValueAtTime(volume, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dura);
  o.connect(g);
  g.connect(audio.destination);
  o.start(t);
  o.stop(t + dura);
}
const melodia = (notas, passo, onda, volume) => notas.forEach((f, i) => nota(f, f, passo * 1.6, onda, volume, i * passo));

const SONS = {
  espada: () => nota(320, 90, 0.09, 'sawtooth', 0.06),
  magia: () => nota(500, 1200, 0.15, 'sine', 0.08),
  dano: () => nota(160, 60, 0.14, 'square', 0.09),
  ouro: () => melodia([988, 1319], 0.07, 'square', 0.05),
  item: () => melodia([660, 880], 0.08, 'triangle', 0.12),
  pocao: () => melodia([330, 440, 550], 0.06, 'sine', 0.12),
  compra: () => melodia([784, 1047], 0.09, 'triangle', 0.12),
  habilidade: () => nota(200, 800, 0.25, 'triangle', 0.14),
  nivel: () => melodia([523, 659, 784, 1047], 0.11, 'square', 0.07),
  missao: () => melodia([659, 784, 988], 0.12, 'triangle', 0.12),
  bau: () => melodia([523, 784, 1047, 1319], 0.08, 'triangle', 0.14),
  chefe: () => { nota(110, 55, 0.9, 'sawtooth', 0.14); nota(116, 58, 0.9, 'sawtooth', 0.1); },
  vitoria: () => melodia([392, 523, 659, 784, 1047], 0.13, 'square', 0.07),
  morte: () => melodia([330, 262, 196, 131], 0.16, 'sawtooth', 0.08),
  portal: () => nota(150, 900, 0.7, 'sine', 0.14),
};

// escuta o que o servidor manda, antes e depois de o jogo aplicar a mensagem
const receberSemSom = receber;
let classeDoSom = null;
receber = m => {
  const antes = { ...status }, mapaAntes = mapa, chefeMorto = chefao && chefao.morto;
  receberSemSom(m);
  if (chefeMorto && m.chefao && !m.chefao.morto) SONS.chefe();
  const meu = (m.golpes || []).find(g => Math.hypot(g.x0 - heroi.x, g.y0 - heroi.y) < 30);
  if (meu) (meu.mago ? SONS.magia : SONS.espada)();
  if (m.usou) SONS.habilidade();
  if (m.caiuOuro) SONS.ouro();
  if (m.missaoFeita) SONS.missao();
  if (m.bau) SONS.bau();
  if (m.chefeCaiu) SONS.vitoria();
  if (mapa !== mapaAntes) SONS.portal();
  if (m.morreu) return SONS.morte();
  if (!classe || classe !== classeDoSom) { if (m.eu) classeDoSom = m.eu.classe; return; }
  if (!antes.sinc || !m.eu) return;
  if (status.nivel > antes.nivel) SONS.nivel();
  else if (status.vida < antes.vida) SONS.dano();
  if (status.ouro < antes.ouro) SONS.compra();
  else if (status.arma > antes.arma || status.pocoes > antes.pocoes) SONS.item();
  if (status.pocoes < antes.pocoes) SONS.pocao();
};

const botaoSom = document.getElementById('som');
function mostrarSom() { botaoSom.textContent = somLigado ? '🔊 Som ligado' : '🔇 Som desligado'; }
botaoSom.onclick = () => {
  somLigado = !somLigado;
  try { localStorage.setItem('som', somLigado ? 'sim' : 'nao'); } catch (e) { /* sem memória no aparelho */ }
  mostrarSom();
  ligarAudio();
  SONS.item();
};
mostrarSom();
