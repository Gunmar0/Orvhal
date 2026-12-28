// ranking dos jogadores (Menu → Ranking)
const janelaRanking = document.getElementById('ranking');
const listaRanking = document.getElementById('listaRanking');
const filtros = janelaRanking.querySelectorAll('button[data-filtro]');

function linhaRanking(texto, classe) {
  const li = document.createElement('li');
  li.textContent = texto;                    // textContent: nomes nunca viram código
  li.className = classe || '';
  listaRanking.append(li);
}
function pedirRanking(filtro) {
  filtros.forEach(b => b.classList.toggle('ativo', b.dataset.filtro === filtro));
  listaRanking.textContent = '';
  if (!ws || ws.readyState !== 1) return linhaRanking('Sem conexão');
  linhaRanking('Carregando...');
  ws.send(JSON.stringify({ ranking: filtro }));
}
document.getElementById('abrirRanking').onclick = () => { janelaRanking.hidden = false; pedirRanking('todos'); };
document.getElementById('fecharRanking').onclick = () => janelaRanking.hidden = true;
filtros.forEach(b => b.onclick = () => pedirRanking(b.dataset.filtro));

const receberSemRanking = receber;
receber = m => {
  if (!m.ranking) return receberSemRanking(m);
  listaRanking.textContent = '';
  if (!m.ranking.linhas.length) linhaRanking('Ninguém aqui ainda. Derrote um Cinzento para entrar!');
  for (const l of m.ranking.linhas)
    linhaRanking(`${l.nome}: nível ${l.nivel} (${l.classe === 'mago' ? 'Mago' : 'Guerreiro'})`, `${l.nacao}${l.voce ? ' voce' : ''}`);
};
