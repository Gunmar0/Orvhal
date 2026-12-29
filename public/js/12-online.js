// mensagens do servidor
function receber(m) {
  if (m.expulso && ws) {                         // o administrador desconectou: mostra o motivo
    ws.onclose = () => { classe = null; outros = []; aviso = { texto: m.expulso, tempo: 999 }; };
  }
  if (m.portal !== undefined) portalAberto = m.portal;
  if (m.levado) { irParaBase(); aviso = { texto: 'O administrador levou você', tempo: 4 }; }
  if (m.ermo !== undefined) ermoAberto = m.ermo;
  if (m.cidadela !== undefined) cidadelaAberta = m.cidadela;
  if (m.cidadelaAberta) aviso = { texto: 'O portal azul do Ermo aceita você (nível 15)', tempo: 6 };
  if (m.ermoAberto) aviso = { texto: 'O portal azul das Criptas aceita você (nível 8)', tempo: 6 };
  if (m.bau) aviso = { texto: `Baú aberto! +${m.bau.ouro} ouro, +${m.bau.pocoes} poções${m.bau.arma ? ', arma melhorada' : ''}`, tempo: 6 };
  if (m.efeitos) efeitos.push(...m.efeitos.map(e => ({ ...e, inicio: performance.now() })));
  if (m.usou) recargas[m.usou.classe + m.usou.n] = performance.now() + m.usou.recarga * 1000;
  if (m.protegido) aviso = { texto: 'Saia da base para atacar', tempo: 2 };
  if (m.semAlvo) aviso = { texto: 'Nenhum inimigo ao alcance', tempo: 2 };
  if (m.portalAberto) aviso = { texto: 'Missões cumpridas: o portal aceita você (nível 3)', tempo: 5 };
  if (m.caiuOuro) moedas.push({ ...m.caiuOuro, inicio: performance.now() });
  if (classe && m.mapa !== undefined && m.mapa !== mapa) {
    mapa = m.mapa;
    irParaBase();
    passos.clear();
    document.querySelector('p').textContent = ['Chegue perto dos Cinzentos para atacar', 'Criptas de Vhar: cuidado', 'Ermo Gelado: perigo', 'Cidadela do Sol Morto'][mapa] || '';
  }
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
    const { nivel, xp, arma, pocoes, vida, ouro, armadura } = m.eu;
    if (aviso.tempo > 0 && aviso.texto.startsWith('Baú')) status.sinc = false;   // não cobre o aviso do baú
    if (status.sinc && pocoes > status.pocoes) aviso = { texto: 'Você pegou uma poção', tempo: 2 };
    if (status.sinc && arma > status.arma) aviso = { texto: `Sua arma melhorou: +${arma}`, tempo: 2 };
    status.sinc = true;
    Object.assign(status, { nivel, xp, arma, pocoes, vida, ouro, armadura });
    mostrarPocoes();
  }
  if (m.corrigir) { heroi.x = m.corrigir.x; heroi.y = m.corrigir.y; }
  if (m.morreu) irParaBase();
  if (m.por) aviso = { texto: `${m.por} derrubou você`, tempo: 3 };
  if (m.abateu) aviso = { texto: `Você derrubou ${m.abateu}`, tempo: 3 };
  if (m.chefeCaiu) aviso = { texto: 'Chefe derrotado! Ele volta em 1 minuto', tempo: 4 };
  if (m.convidado) aviso = { texto: 'Modo visitante: o progresso não será salvo', tempo: 6 };
}
mostrarMenu();
if (online) {
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
  ws.onopen = () => ws.send(JSON.stringify({ auth: (tg && tg.initData) || '' }));
  ws.onmessage = e => receber(JSON.parse(e.data));
  ws.onclose = () => { classe = null; outros = []; aviso = { texto: 'Conexão perdida. Reabra o jogo.', tempo: 999 }; };
  setInterval(() => {
    if (ws.readyState === 1) ws.send(JSON.stringify({ x: heroi.x, y: heroi.y, classe }));
  }, 66);
}
