// tocar numa mensagem do chat: bloquear ou denunciar
const janelaFala = document.getElementById('moderar');
let falaEscolhida = null;

const mostrarFalaSimples = mostrarFala;
mostrarFala = fala => {
  mostrarFalaSimples(fala);
  if (fala.voce) return;                       // as suas mensagens não têm opções
  const linha = document.getElementById('mensagens').lastChild;
  linha.className = 'tocavel';
  linha.onclick = () => {
    falaEscolhida = fala;
    document.getElementById('falaEscolhida').textContent = `${fala.nome}: ${fala.texto}`;
    janelaFala.hidden = false;
  };
};
function pedirModeracao(acao) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify({ moderar: acao, id: falaEscolhida && falaEscolhida.id }));
  janelaFala.hidden = true;
}
document.getElementById('bloquear').onclick = () => {
  const nome = falaEscolhida.nome;
  pedirModeracao('bloquear');
  aviso = { texto: `${nome} bloqueado`, tempo: 3 };
};
document.getElementById('denunciar').onclick = () => {
  pedirModeracao('denunciar');
  aviso = { texto: 'Denúncia enviada. Obrigado!', tempo: 3 };
};
document.getElementById('cancelarModerar').onclick = () => janelaFala.hidden = true;
document.getElementById('desbloquear').onclick = () => {
  falaEscolhida = null;
  pedirModeracao('desbloquear');
  document.getElementById('escrever').hidden = true;
  aviso = { texto: 'Todos foram desbloqueados', tempo: 3 };
};

const receberSemModeracao = receber;
receber = m => {
  if (m.silenciado) aviso = { texto: `Você está silenciado no chat por ${m.silenciado} min`, tempo: 5 };
  else receberSemModeracao(m);
};
