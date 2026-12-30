// lápide do Chefe do Campo: fica onde ele caiu, com o rosto dele e o tempo que falta para voltar
let lapide = null;                              // { x, y, tempo em segundos }, vem do servidor
let desenhoLapide = null;
function montarLapide() {                       // mesmo "pintor" dos monstros (36-monstros.js)
  const p = pintor(1);
  p.bola('couro', 0.5, -1, 16, 3);                                         // monte de terra
  p.poligono('pedra', [[-12, -2], [-12, -27], [-9, -33], [-4, -36], [5, -36], [10, -33], [13, -27], [13, -2]]);
  p.poligono('cinza', [[-14, -1], [-14, -5], [15, -5], [15, -1]]);          // base
  for (const l of [-1, 1]) {                                               // chifres dourados
    const x = v => 0.5 + l * v;
    p.poligono('ouro', [[x(4), -26], [x(8), -27], [x(9), -33], [x(11), -27], [x(9), -22], [x(4), -21]]);
  }
  p.bola('carne', 0.5, -20, 7.5, 7);                                       // rosto
  p.ponto(PRETO, -5, -22, 4, 3); p.ponto(PRETO, 3, -22, 4, 3);
  p.ponto('#ffd35a', -4, -21, 2, 2); p.ponto('#ffd35a', 4, -21, 2, 2);
  p.ponto(PRETO, -4, -17, 10, 4);
  for (const x of [-3, 0, 3]) p.ponto('#f2efe6', x, -17, 1, 2);
  p.ponto('#ff7a2f', -2, -14, 6, 1);
  p.ponto('#2b2c34', -7, -10, 16, 1); p.ponto('#2b2c34', -5, -8, 12, 1);     // inscrição
  p.ponto('#2b2c34', 9, -15, 1, 5); p.ponto('#2b2c34', 10, -11, 1, 3);        // rachadura
  p.ponto('#56633f', -12, -7, 4, 2); p.ponto('#56633f', 9, -6, 4, 1);         // musgo
  const c = document.createElement('canvas');
  c.width = MONSTRO_L; c.height = MONSTRO_A;
  const g = c.getContext('2d');
  p.px.forEach((cor, i) => { if (cor) { g.fillStyle = cor; g.fillRect(i % MONSTRO_L, Math.floor(i / MONSTRO_L), 1, 1); } });
  return c;
}
const relogio = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

const arvoresSemLapide = desenharArvores;       // no chão, por baixo dos heróis
desenharArvores = (camX, camY) => {
  arvoresSemLapide(camX, camY);
  if (!lapide || mapa || masmorra) return;
  desenhoLapide = desenhoLapide || montarLapide();
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(lapide.x - camX), Math.round(lapide.y - camY) + 16);
  ctx.drawImage(desenhoLapide, -MONSTRO_PE_X * 2, -MONSTRO_PE_Y * 2, MONSTRO_L * 2, MONSTRO_A * 2);
  ctx.restore();
};
const monstrosSemLapide = desenharMonstros;     // o contador fica por cima de tudo
desenharMonstros = () => {
  monstrosSemLapide();
  if (!lapide || !classe || mapa || masmorra) return;
  const x = Math.round(lapide.x - heroi.x + tela.width / 2), y = Math.round(lapide.y - heroi.y + tela.height / 2) - 64;
  ctx.save();
  ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = '#0b0609';
  for (const [texto, fonte, cor, dy] of [['Chefe do Campo', '12px serif', '#e8b070', -19], [relogio(lapide.tempo), 'bold 18px serif', '#ffd35a', 0]]) {
    ctx.font = fonte; ctx.strokeText(texto, x, y + dy); ctx.fillStyle = cor; ctx.fillText(texto, x, y + dy);
  }
  ctx.restore();
};
const receberSemLapide = receber;
receber = m => {
  receberSemLapide(m);
  if (m.lapide !== undefined) lapide = m.lapide;
};
