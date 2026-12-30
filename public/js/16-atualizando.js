// tela de atualização: aparece quando o servidor vai reiniciar ou a conexão cai
const telaAtualizando = document.getElementById('atualizando');
let atualizacaoNoServidor = false, contando = false;
let parada = null;                       // quando não adianta tentar de novo sozinho: { titulo, texto, botao, acao }

const forja = document.getElementById('forja').getContext('2d');
function bloco(cor, x, y, l, a) { forja.fillStyle = cor; forja.fillRect(Math.round(x), Math.round(y), l, a); }
function desenharForja(agora) {          // bigorna, martelo e faíscas
  const t = agora / 1000, fase = (t * 1.4) % 1;
  forja.clearRect(0, 0, 64, 48);
  bloco('#5a2226', 8, 43, 48, 3);
  bloco('#6e4a35', 26, 35, 14, 9);
  bloco('#8b8f99', 27, 30, 12, 5);
  bloco('#c9ccd6', 16, 25, 34, 5);
  bloco('#c9ccd6', 11, 26, 5, 2);
  bloco('#ff7a2f', 27, 22, 14, 3);                                  // ferro em brasa
  const alto = fase < 0.75 ? Math.min(14, fase * 28) : 14 * (1 - (fase - 0.75) * 4);   // sobe devagar, bate rápido
  bloco('#8a5a3a', 39, 15 - alto, 18, 3);
  bloco('#8b8f99', 31, 11 - alto, 9, 11);
  if (fase < 0.25) for (let i = 0; i < 10; i++) {                   // faíscas depois da batida
    const lado = i % 2 ? 1 : -1;
    bloco(i % 3 ? '#ffd35a' : '#ff7a2f', 34 + lado * (6 + i * 9 * fase), 22 - fase * (30 + i * 5) + fase * fase * 90, 1, 1);
  }
  if (contando) requestAnimationFrame(desenharForja);
}

function mostrarAtualizando() {
  if (contando) return;
  contando = true;
  document.getElementById('tituloAtualizando').textContent = atualizacaoNoServidor ? 'A forja está trabalhando' : 'Conexão perdida';
  document.getElementById('textoAtualizando').textContent = atualizacaoNoServidor
    ? 'O jogo está sendo atualizado. Seu progresso está sendo guardado.'
    : 'Tentando voltar ao mundo de Orvhal. Confira sua internet.';
  telaAtualizando.hidden = false;
  requestAnimationFrame(desenharForja);
  if (parada) return mostrarParada();
  contar(20);
}

function mostrarParada() {                // espera a pessoa tocar no botão
  const botao = document.getElementById('botaoAtualizando');
  document.getElementById('tituloAtualizando').textContent = parada.titulo;
  document.getElementById('textoAtualizando').textContent = parada.texto;
  document.getElementById('voltaSozinho').hidden = true;
  document.getElementById('contador').textContent = '';
  botao.textContent = parada.botao;
  botao.onclick = parada.acao;
  botao.hidden = false;
}

function contar(segundos) {
  const relogio = document.getElementById('contador');
  if (segundos > 0) {
    relogio.textContent = segundos;
    setTimeout(() => contar(segundos - 1), 1000);
    return;
  }
  relogio.textContent = '...';
  fetch('/', { cache: 'no-store' })                    // o servidor já voltou?
    .then(r => { if (r.ok) location.reload(); else contar(10); })
    .catch(() => contar(10));
}

if (online) {
  ws.addEventListener('message', e => {
    if (e.data.startsWith('{"parte"')) return;           // estado do jogo: já é lido em 12-online.js
    const m = JSON.parse(e.data);
    if (m.atualizando) { atualizacaoNoServidor = true; mostrarAtualizando(); }
    if (m.outroAparelho) parada = { titulo: 'Jogo aberto em outro lugar', texto: 'Sua conta entrou em outra tela ou aparelho. Seu progresso foi salvo.', botao: 'Jogar aqui', acao: () => location.reload() };
    if (m.soTelegram) parada = { titulo: 'Jogue pelo Telegram', texto: 'Cinzas de Orvhal precisa da sua conta do Telegram para salvar o progresso. Abra o bot @CinzasDeOrvhalBot e toque em Jogar.', botao: 'Abrir o bot', acao: () => { location.href = 'https://t.me/CinzasDeOrvhalBot'; } };
    if (m.loginVencido) parada = { titulo: 'Abra o jogo de novo', texto: 'O jogo ficou aberto por mais de um dia e o Telegram pede uma nova entrada. Feche e toque em Jogar no bot. Seu progresso está salvo.', botao: 'Fechar', acao: () => tg && tg.close && tg.close() };
  });
  ws.addEventListener('close', mostrarAtualizando);
}
