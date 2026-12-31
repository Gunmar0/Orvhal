// o servidor manda só o que mudou (src/rede.js); aqui o estado completo é remontado
const estado = {}, vistos = { monstros: new Map(), jogadores: new Map() };
function juntar(parte) {
  for (const k in parte) {
    if (!vistos[k]) { estado[k] = parte[k]; continue; }
    const [mudou, sairam] = parte[k];
    for (const id of sairam) vistos[k].delete(id);
    for (const p of mudou) vistos[k].set(p.id, { ...vistos[k].get(p.id), ...p });
    estado[k] = [...vistos[k].values()].sort((a, b) => a.id - b.id);
  }
  // o que acontece uma vez só não se repete na próxima mensagem
  return { monstros: [], jogadores: [], ...estado, golpes: parte.golpes || [], efeitos: parte.efeitos || [] };
}

// mensagens do servidor
function receber(m) {
  if (m.expulso && ws) {                         // o administrador desconectou: mostra o motivo
    ws.onclose = () => { classe = null; outros = []; aviso = { texto: m.expulso, tempo: 999 }; };
  }
  if (m.abertos) abertos = new Set(m.abertos);
  if (m.liberou) { const x = DADOS.MAPAS[m.liberou]; aviso = { texto: `Missões cumpridas: portal de ${x.nome} liberado (nível ${x.nivel})`, tempo: 6 }; }
  if (m.bau) aviso = { texto: `Baú aberto! +${m.bau.ouro} ouro, +${m.bau.pocoes} poções${m.bau.arma ? ', arma melhorada' : ''}`, tempo: 6 };
  if (m.efeitos) efeitos.push(...m.efeitos.map(e => ({ ...e, inicio: performance.now() })));
  if (m.recarregou) for (const k of Object.keys(recargas)) delete recargas[k];
  if (m.usou) recargas[m.usou.classe + m.usou.n] = performance.now() + m.usou.recarga * 1000;
  if (m.protegido) aviso = { texto: 'Saia da base para atacar', tempo: 2 };
  if (m.semAlvo) aviso = { texto: 'Nenhum inimigo ao alcance', tempo: 2 };
  if (m.caiuOuro) moedas.push({ ...m.caiuOuro, inicio: performance.now() });
  if (classe && m.mapa !== undefined && m.mapa !== mapa) {
    mapa = m.mapa;
    irParaBase();
    passos.clear();
    document.querySelector('p').textContent = DADOS.MAPAS[mapa] ? DADOS.MAPAS[mapa].legenda : '';
  }
  // depois da troca de mapa, que põe o herói na base
  if (m.levado) { if (m.levado.x) { heroi.x = m.levado.x; heroi.y = m.levado.y; } else irParaBase(); aviso = { texto: m.levado.texto || 'O administrador levou você', tempo: 4 }; }
  if (m.missoes) mostrarMissoes(m.missoes);
  if (m.missaoFeita) aviso = { texto: `Missão cumprida! +${m.missaoFeita} XP`, tempo: 4 };
  if (m.fala) mostrarFala(m.fala);
  if (m.semChat) aviso = { texto: 'Para falar, abra pelo Telegram', tempo: 4 };
  if (m.entrou) { nacao = m.entrou.nacao; mostrarMenu(); }
  if (m.monstros) {
    if (chefao && chefao.morto && !m.chefao.morto) avisoChefe = 4;
    chefao = m.chefao;
    monstros.splice(0, monstros.length, ...m.monstros);
    outros = m.jogadores;
    itens = m.itens;
    golpes = golpes.filter(g => g.fim > performance.now()).concat(m.golpes.map(g => ({ ...g, fim: performance.now() + DURACAO })));
  }
  if (!classe) return;
  if (m.eu && m.eu.classe === classe) {          // o servidor manda a sua ficha
    const { nivel, xp, arma, pocoes, vida, vidaMax, ouro, armadura, xpMeta, esperaTroca } = m.eu;
    if (aviso.tempo > 0 && aviso.texto.startsWith('Baú')) status.sinc = false;   // não cobre o aviso do baú
    if (status.sinc && pocoes > status.pocoes) aviso = { texto: 'Você pegou uma poção', tempo: 2 };
    if (status.sinc && arma > status.arma) aviso = { texto: `Sua arma melhorou: +${arma}`, tempo: 2 };
    status.sinc = true;
    Object.assign(status, { nivel, xp, arma, pocoes, vida, vidaMax, ouro, armadura, xpMeta, esperaTroca });
    mostrarPocoes();
  }
  if (m.corrigir) { heroi.x = m.corrigir.x; heroi.y = m.corrigir.y; }
  if (m.abateu) aviso = { texto: `Você derrubou ${m.abateu}`, tempo: 3 };
  if (m.chefeCaiu) aviso = { texto: `Chefe derrotado! Ele volta em ${m.chefeCaiu > 60 ? Math.round(m.chefeCaiu / 60) + ' minutos' : '1 minuto'}`, tempo: 4 };
  if (m.convidado) aviso = { texto: 'Modo visitante: o progresso não será salvo', tempo: 6 };
}
mostrarMenu();
if (online) {
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
  ws.onopen = () => ws.send(JSON.stringify({ auth: (tg && tg.initData) || '' }));
  ws.onmessage = e => { const m = JSON.parse(e.data); receber(m.parte ? juntar(m.parte) : m); };
  ws.onclose = () => { classe = null; outros = []; aviso = { texto: 'Conexão perdida. Reabra o jogo.', tempo: 999 }; };
  let enviado = '', quando = 0;
  setInterval(() => {                            // parado, avisa só 3 vezes por segundo
    if (ws.readyState !== 1) return;
    const a = classe && (ataque.apertado || ataque.pedido) ? 1 : undefined;      // 1 = atacando
    ataque.pedido = false;
    const texto = JSON.stringify({ x: heroi.x, y: heroi.y, classe, a }), agora = performance.now();
    if (texto === enviado && agora - quando < 300) return;
    enviado = texto; quando = agora;
    ws.send(texto);
  }, 66);
}
