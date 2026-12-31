// bases, itens e escolha de classe
const BASES = { brasa: { x: 216, y: CENTRO + 24, cor: '#ff7a2f' }, pacto: { x: TAMANHO * BLOCO - 216, y: CENTRO + 24, cor: '#b58cff' } };
function mostrarMenu() {          // primeiro a nação, depois a classe
  const falta = online && !nacao;
  document.getElementById('nacoes').hidden = !falta;
  document.getElementById('classes').hidden = falta;
}
function irParaBase() {
  const b = BASES[nacao];
  heroi.x = b ? b.x : CENTRO;
  heroi.y = b ? b.y : CENTRO;
}
const online = !!(window.location && location.host && !location.host.endsWith('github.io'));
let itens = [];
let aviso = { texto: '', tempo: 0 };
const botaoPocao = document.getElementById('pocao');
function mostrarPocoes() { botaoPocao.textContent = `Poção (${status.pocoes})`; }
function usarPocao() {
  if (!classe || status.pocoes < 1 || status.vida >= (status.vidaMax || 100)) return;
  if (online) { if (ws.readyState === 1) ws.send(JSON.stringify({ pocao: true })); return; }
  status.pocoes--;
  status.vida = Math.min(100, status.vida + 40);
  mostrarPocoes();
  salvar();
}
aoTocar(botaoPocao, usarPocao);
function pegarItens() {
  itens = itens.filter(i => {
    if (Math.hypot(i.x - heroi.x, i.y - heroi.y) > 28) return true;
    ganhar(i.tipo);
    return false;
  });
}
function ganhar(tipo) {
  if (tipo === 'pocao') {
    status.pocoes = Math.min(5, status.pocoes + 1);
    mostrarPocoes();
    aviso = { texto: 'Você pegou uma poção', tempo: 2 };
  } else {
    status.arma++;
    aviso = { texto: `Sua arma melhorou: +${status.arma}`, tempo: 2 };
  }
  salvar();
}
let golpes = [];
let alcanceEspada = 85;          // o servidor manda o valor certo (/alcanceespada)
const menu = document.getElementById('menu');

function salvar() {
  try { localStorage.setItem('orvhal2-' + classe, JSON.stringify({ nivel: status.nivel, xp: status.xp, arma: status.arma, pocoes: status.pocoes })); } catch (e) {}
}
menu.querySelectorAll('button[data-nacao]').forEach(b => b.onclick = () => {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify({ nacao: b.dataset.nacao }));
});
menu.querySelectorAll('button[data-classe]').forEach(b => b.onclick = () => {
  classe = b.dataset.classe;
  let dados = null;
  try { dados = JSON.parse(localStorage.getItem('orvhal2-' + classe)); } catch (e) {}
  Object.assign(status, { nivel: 1, xp: 0, arma: 0, pocoes: 0, vida: 100, espera: 0, esperaTroca: 0, sinc: false }, dados);
  itens = [];
  mostrarPocoes();
  irParaBase();
  monstros.forEach((m, i) => monstros[i] = criar(i));
  avisoChefe = 4;
  menu.style.display = 'none';
});
document.getElementById('trocar').onclick = () => {
  if (online && status.esperaTroca > 0 && !caido) {     // no meio da luta não dá: o servidor também confere
    aviso = { texto: `Você está em luta. Troque de classe em ${status.esperaTroca} s`, tempo: 3 };
    return;
  }
  classe = null; menu.style.display = 'flex';
};
