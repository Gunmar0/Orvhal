// chat (global, grupo, privado), convites, bloqueio e denúncia
const janelaChat = document.getElementById('chat');
const janelaFala = document.getElementById('moderar');
const historico = document.getElementById('historico');
const campo = document.getElementById('texto');
const conversas = { global: [], grupo: [], privado: new Map() };   // privado: número -> { nome, falas }
let canal = 'global', privadoCom = null, online_ = [], escolhido = null;
const enviarChat = dados => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(dados)); };

function elemento(tag, conteudo, classeCss) {      // textContent: nada vira código
  const e = document.createElement(tag);
  e.textContent = conteudo || '';
  if (classeCss) e.className = classeCss;
  return e;
}
function nomeClicavel(f) {
  const b = elemento('b', `${f.nome}: `);
  b.style.color = BASES[f.nacao] ? BASES[f.nacao].cor : '#fff';
  if (!f.voce) b.onclick = () => opcoes(f);
  return b;
}
function opcoes(alvo) {                      // o que fazer com o jogador tocado
  escolhido = alvo;
  document.getElementById('falaEscolhida').textContent = alvo.texto ? `${alvo.nome}: ${alvo.texto}` : alvo.nome;
  document.getElementById('bloquear').hidden = document.getElementById('denunciar').hidden = !alvo.id;
  janelaFala.hidden = false;
}

function desenharChat() {
  janelaChat.querySelectorAll('[data-canal]').forEach(b => b.classList.toggle('ativo', b.dataset.canal === canal));
  historico.textContent = '';
  const conversa = canal === 'privado' && conversas.privado.get(privadoCom);
  if (canal === 'privado' && !privadoCom) {  // escolher com quem falar
    for (const [pid, c] of conversas.privado) {
      const b = elemento('button', `✉️ ${c.nome}`, 'pessoa');
      b.onclick = () => { privadoCom = pid; desenharChat(); };
      historico.append(b);
    }
    historico.append(elemento('div', online_.length ? 'Jogando agora (toque no nome):' : 'Ninguém mais online', 'nota'));
    for (const o of online_) {
      const b = elemento('button', `${o.nome} · nível ${o.nivel}`, 'pessoa');
      b.style.color = BASES[o.nacao] ? BASES[o.nacao].cor : '#fff';
      b.onclick = () => opcoes(o);
      historico.append(b);
    }
  } else {
    if (conversa !== false) {
      const voltar = elemento('button', `‹ Conversa com ${conversa ? conversa.nome : escolhido.nome}`, 'pessoa');
      voltar.onclick = () => { privadoCom = null; enviarChat({ online: true }); desenharChat(); };
      historico.append(voltar);
    }
    const falas = canal === 'privado' ? (conversa ? conversa.falas : []) : conversas[canal];
    for (const f of falas) {
      const linha = elemento('div');
      linha.append(nomeClicavel(f), f.texto);
      historico.append(linha);
    }
    if (canal === 'grupo' && !grupo) historico.append(elemento('div', 'Entre em um grupo para usar este canal', 'nota'));
    historico.scrollTop = historico.scrollHeight;
  }
  document.getElementById('escrever').hidden = canal === 'privado' && !privadoCom;
  document.getElementById('desbloquear').hidden = canal !== 'privado';   // só na aba Privado, para sobrar espaço
}
function abrirCanal(nome) {
  canal = nome;
  if (nome === 'privado') enviarChat({ online: true });
  desenharChat();
}
const botaoChat = document.getElementById('abrirChat');
botaoChat.onclick = () => {
  janelaChat.hidden = !janelaChat.hidden;
  botaoChat.classList.remove('novo');
  document.getElementById('mensagens').textContent = '';
  if (!janelaChat.hidden) abrirCanal(canal);
};
document.getElementById('fecharChat').onclick = () => janelaChat.hidden = true;
janelaChat.querySelectorAll('[data-canal]').forEach(b => b.onclick = () => { privadoCom = null; abrirCanal(b.dataset.canal); });
document.getElementById('escrever').onsubmit = e => {
  e.preventDefault();
  const texto = campo.value.trim();
  if (texto) enviarChat({ chat: { texto, canal, para: privadoCom } });
  campo.value = '';
};

mostrarFala = f => {                         // chegou uma mensagem
  if (f.canal === 'privado') {
    const c = conversas.privado.get(f.com) || { nome: f.comNome, falas: [] };
    conversas.privado.set(f.com, c);
    c.falas.push(f);
    if (c.falas.length > 50) c.falas.shift();
  } else {
    conversas[f.canal].push(f);
    if (conversas[f.canal].length > 50) conversas[f.canal].shift();
  }
  if (!janelaChat.hidden) return desenharChat();
  if (!f.voce) botaoChat.classList.add('novo');
  const linha = elemento('div');                // aviso rápido com o chat fechado
  linha.append(f.canal === 'global' ? '' : f.canal === 'grupo' ? '[Grupo] ' : '[Privado] ', nomeClicavel(f), f.texto);
  const lista = document.getElementById('mensagens');
  lista.append(linha);
  if (lista.children.length > 3) lista.firstChild.remove();
  setTimeout(() => linha.remove(), 10000);
};

function escolher(fazer) { return () => { janelaFala.hidden = true; fazer(); }; }
document.getElementById('convidar').onclick = escolher(() => enviarChat({ convidar: escolhido.pid }));
document.getElementById('privado').onclick = escolher(() => {
  privadoCom = escolhido.pid;
  if (!conversas.privado.has(privadoCom)) conversas.privado.set(privadoCom, { nome: escolhido.nome, falas: [] });
  janelaChat.hidden = false;
  abrirCanal('privado');
});
document.getElementById('bloquear').onclick = escolher(() => {
  enviarChat({ moderar: 'bloquear', id: escolhido.id });
  aviso = { texto: `${escolhido.nome} bloqueado`, tempo: 3 };
});
document.getElementById('denunciar').onclick = escolher(() => {
  enviarChat({ moderar: 'denunciar', id: escolhido.id });
  aviso = { texto: 'Denúncia enviada. Obrigado!', tempo: 3 };
});
document.getElementById('cancelarModerar').onclick = escolher(() => {});
document.getElementById('desbloquear').onclick = () => {
  enviarChat({ moderar: 'desbloquear' });
  aviso = { texto: 'Todos foram desbloqueados', tempo: 3 };
};

const janelaConvite = document.getElementById('convite');
document.getElementById('aceitarConvite').onclick = () => { janelaConvite.hidden = true; enviarChat({ grupo: 'aceitar' }); };
document.getElementById('recusarConvite').onclick = () => janelaConvite.hidden = true;

const receberSemChat = receber;
receber = m => {
  if (m.silenciado) return aviso = { texto: `Você está silenciado no chat por ${m.silenciado} min`, tempo: 5 };
  if (m.online) { online_ = m.online; if (!janelaChat.hidden) desenharChat(); return; }
  if (m.convite) {
    texto('textoConvite', `${m.convite.nome} convidou você para o grupo`);
    janelaConvite.hidden = false;
    setTimeout(() => janelaConvite.hidden = true, 60000);
    return;
  }
  receberSemChat(m);
};
