// tela de morte: o herói fica onde caiu até o jogador escolher
const telaMorte = document.getElementById('telaMorte');
let caido = false;

function mostrarMorte(info) {
  caido = true;
  toque = null;
  for (const j of JANELAS) j.hidden = true;
  const causa = info.por ? `${info.por} derrubou você.` : 'Seu herói foi derrotado.';
  const perda = info.xp ? `Você perdeu ${info.xp} de XP.` : '';
  document.getElementById('textoMorte').textContent = [causa, info.texto || perda].filter(Boolean).join(' ');
  document.getElementById('voltarBase').firstChild.textContent = info.botao || 'Voltar à base';
  telaMorte.hidden = false;
}
function fecharMorte() {
  caido = false;
  telaMorte.hidden = true;
}

document.getElementById('voltarBase').onclick = () => {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify({ voltar: true }));
};

const direcaoSemMorte = direcao;
direcao = () => caido ? { x: 0, y: 0 } : direcaoSemMorte();

const receberSemMorte = receber;
receber = m => {
  if (m.voltou) { heroi.x = m.voltou.x; heroi.y = m.voltou.y; }
  receberSemMorte(m);
  if (m.morreu) mostrarMorte(m.morreu);
  else if (m.caido === false && caido) fecharMorte();
};
