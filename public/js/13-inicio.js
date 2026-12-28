// laço principal do jogo
let antes = performance.now();
function ciclo(agora) {
  const dt = Math.min((agora - antes) / 1000, 0.05);
  antes = agora;
  const d = classe ? direcao() : { x: 0, y: 0 };
  const nx = heroi.x + d.x * VELOCIDADE * dt;
  const ny = heroi.y + d.y * VELOCIDADE * dt;
  if (livre(nx, heroi.y)) heroi.x = nx;
  if (livre(heroi.x, ny)) heroi.y = ny;
  atualizar(dt);
  desenhar();
  desenharMonstros();
  requestAnimationFrame(ciclo);
}
requestAnimationFrame(ciclo);
