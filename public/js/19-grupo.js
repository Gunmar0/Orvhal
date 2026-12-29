// jogar em grupo (Menu → Grupo)
let grupo = null;
const janelaGrupo = document.getElementById('grupo');
const enviarGrupo = dados => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(dados)); };

document.getElementById('abrirGrupo').onclick = () => { janelaGrupo.hidden = false; mostrarGrupo(); };
document.getElementById('fecharGrupo').onclick = () => janelaGrupo.hidden = true;
document.getElementById('criarGrupo').onclick = () => enviarGrupo({ grupo: 'criar' });
document.getElementById('sairGrupo').onclick = () => enviarGrupo({ grupo: 'sair' });
document.getElementById('entrarGrupo').onsubmit = e => {
  e.preventDefault();
  const campo = document.getElementById('codigo');
  enviarGrupo({ grupo: 'entrar', codigo: campo.value.trim() });
  campo.blur();
};

function mostrarGrupo() {
  document.getElementById('semGrupo').hidden = !!grupo;
  document.getElementById('comGrupo').hidden = !grupo;
  texto('codigoGrupo', grupo ? grupo.codigo : '');
}
function mostrarMembros() {                    // nomes e vida dos companheiros, na tela
  const linhas = (grupo && classe ? grupo.membros : []).map(o =>
    `${o.nome} ${o.mapa !== mapa ? '(outro mapa)' : '❤' + Math.max(0, Math.round(o.vida)) + '%'}`);
  texto('membros', linhas.join('\n'));
}

const receberSemGrupo = receber;
receber = m => {
  if (m.erroGrupo) aviso = { texto: m.erroGrupo, tempo: 4 };
  receberSemGrupo(m);
  if (m.grupo === undefined) return;
  grupo = m.grupo;
  if (!janelaGrupo.hidden) mostrarGrupo();
  mostrarMembros();
};

const minimapaSemGrupo = desenharMinimapa;
desenharMinimapa = () => {                     // companheiros aparecem em verde
  minimapaSemGrupo();
  const mini = document.getElementById('minimapa');
  if (mini.hidden || !grupo) return;
  const c = mini.getContext('2d'), k = 96 / (TAMANHO * BLOCO);
  for (const o of grupo.membros.filter(o => o.mapa === mapa)) {
    c.fillStyle = '#000'; c.fillRect(o.x * k - 4, o.y * k - 4, 8, 8);
    c.fillStyle = '#5dff6a'; c.fillRect(o.x * k - 3, o.y * k - 3, 6, 6);
  }
};
