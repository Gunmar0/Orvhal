// painel da tela e minimapa
// ---------- painel da tela ----------
let chefao = null;
function desenharMinimapa() {          // só a sua base, o portal da masmorra e você: o resto se procura
  const mini = document.getElementById('minimapa');
  mini.hidden = !(online && classe);
  if (mini.hidden) return;
  const c = mini.getContext('2d'), k = 96 / (TAMANHO * BLOCO);
  const ponto = (x, y, cor, t) => { c.fillStyle = cor; c.fillRect(x * k - t / 2, y * k - t / 2, t, t); };
  c.fillStyle = mapa ? '#1c2a2c' : '#2b2226';
  c.fillRect(0, 0, 96, 96);
  if (BASES[nacao]) ponto(BASES[nacao].x, BASES[nacao].y, BASES[nacao].cor, 7);
  if (!mapa) { ponto(CENTRO, CENTRO, '#000', 8); ponto(CENTRO, CENTRO, '#2fd07a', 4); }
  ponto(heroi.x, heroi.y, '#ffffff', 5);
}
const el = id => document.getElementById(id);
function texto(id, valor) { const e = el(id); if (e.textContent !== valor) e.textContent = valor; }
function atualizarHUD() {
  const meta = status.nivel * 100;
  const nomeClasse = classe === 'mago' ? 'Mago' : classe ? 'Guerreiro' : '';
  texto('titulo', `Nível ${status.nivel} ${nomeClasse}`);
  texto('vidaTexto', `Vida ${Math.max(0, Math.round(status.vida))}/100`);
  texto('xpTexto', `XP ${status.xp}/${meta}`);
  el('vidaBarra').style.width = Math.max(0, Math.min(100, status.vida)) + '%';
  el('xpBarra').style.width = Math.min(100, status.xp / meta * 100) + '%';
  texto('bolsa', `Ouro ${status.ouro || 0} | Arma +${status.arma || 0} | Arm. +${status.armadura || 0}`);
  el('placar').hidden = !(placar && classe);
  if (placar) {
    texto('placarBrasa', `Brasa ${placar.brasa}`);
    texto('placarPacto', `Cinzas ${placar.pacto}`);
  }
  const linhas = [];
  if (avisoChefe > 0 && classe && chefao) linhas.push('O chefe surgiu em algum lugar. Procure-o!');
  desenharMinimapa();
  if (aviso.tempo > 0) linhas.push(aviso.texto);
  texto('alerta', linhas.join(' | '));
  atualizarHabilidades();
}
const painelMenu = el('painelMenu');
el('abrirMenu').onclick = () => {
  painelMenu.hidden = !painelMenu.hidden;
  el('missoes').hidden = true;
};
painelMenu.addEventListener('click', () => painelMenu.hidden = true);   // fecha ao escolher
