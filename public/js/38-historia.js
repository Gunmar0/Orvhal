// história: o personagem de cada mapa na base, a conversa com ele e o diário (Menu → História)
const { HISTORIA, objetivoDaHistoria } = DADOS_HISTORIA;
const PERSONAGEM = { dx: 0, dy: 128 };              // mesmo lugar do servidor (src/mapa.js)
let historia = null;                                // { cap, etapa, feito }, vem do servidor
const capituloDaqui = () => !masmorra && HISTORIA[mapa];
// o que aparece sobre a cabeça: ! tem missão | ? tem prêmio | nada
const marcaDoPersonagem = () => historia && historia.cap === mapa ? { 0: '!', 3: '?' }[historia.etapa] || '' : '';

// ---------- desenho na base ----------
function desenharPersonagens(camX, camY, naFrente) {
  const c = online && capituloDaqui();
  if (!c) return;
  for (const b of Object.values(BASES)) {
    const x = b.x + PERSONAGEM.dx, y = b.y + PERSONAGEM.dy + 18;          // y = os pés
    if ((heroi.y + 20 < y) !== naFrente) continue;                        // quem está mais embaixo fica por cima
    desenharPersonagem(c.npc, x - camX, y - camY);
  }
}
const arvoresSemPersonagem = desenharArvores;
desenharArvores = (camX, camY) => { arvoresSemPersonagem(camX, camY); desenharPersonagens(camX, camY, false); };
const baseSemPersonagem = desenharBase;
desenharBase = (b, camX, camY) => {
  baseSemPersonagem(b, camX, camY);
  const c = capituloDaqui();
  if (!c) return;
  if (b === BASES.brasa) desenharPersonagens(camX, camY, true);            // uma vez só: ela já desenha nas duas bases
  const x = Math.round(b.x + PERSONAGEM.dx - camX), y = Math.round(b.y + PERSONAGEM.dy - camY), marca = b === BASES[nacao] && marcaDoPersonagem();
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '13px serif';
  ctx.fillStyle = '#ffd35a';
  ctx.fillText(c.nome, x, y + 36);
  if (marca) {
    const alto = y - 62 + Math.round(Math.sin(performance.now() / 260) * 3);
    ctx.font = 'bold 28px serif';
    ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0b0609'; ctx.strokeText(marca, x, alto);
    ctx.fillStyle = marca === '?' ? '#8dff96' : '#ffd35a'; ctx.fillText(marca, x, alto);
  }
  ctx.restore();
};

// ---------- conversa ----------
const janelaConversa = el('janelaConversa'), botaoFalar = el('falarPersonagem'), janelaHistoria = el('janelaHistoria');
for (const [janela, titulo] of [[janelaConversa, 'Conversa'], [janelaHistoria, 'História']]) {
  cabecalho(janela, 'livro', titulo, () => janela.hidden = true);
  JANELAS.push(janela);
  soUma.observe(janela, { attributes: true, attributeFilter: ['hidden'] });
}
comIcone(el('abrirHistoria'), 'livro');
let conversa = null;                                // { c, paginas, pagina, lido, botao }
function abrirConversa() {
  const c = capituloDaqui();
  if (!c || !historia) return;
  const { cap, etapa } = historia, daqui = cap === mapa;
  let paginas, botao = 'Até logo', lido = null;
  if (cap > mapa) paginas = [c.depois];
  else if (!daqui) {
    const atual = HISTORIA[cap];
    paginas = [`Eu tenho uma história para contar, mas ela não começa aqui. Procure ${atual.nome}, ${atual.oficio}, na base do mapa ${nomeDoMapa(cap)}, e depois venha me ver.`];
  } else if (etapa === 0) { paginas = c.inicio; botao = 'Aceitar missão'; lido = { cap, etapa }; }
  else if (etapa === 3) { paginas = [...c.fim, ...(c.finais ? c.finais[nacao] || [] : [])]; botao = 'Receber prêmio'; lido = { cap, etapa }; }
  else paginas = [etapa === 1 ? `Ainda faltam ${c.caca.meta - historia.feito} (${c.caca.nome}). Volte quando o caminho estiver livre.` : `Agora só falta ${c.nomeChefe}. O esconderijo muda a cada vez: procure com calma pelo mapa e, se puder, leve companhia.`];
  conversa = { c, paginas, pagina: 0, botao, lido };
  mostrarConversa();
  janelaConversa.hidden = false;
}
const nomeDoMapa = n => DADOS.MAPAS[n].nomeLongo || DADOS.MAPAS[n].nome;
const textoDoPremio = p => `+${p.xp} XP, +${p.ouro} ouro, +${p.fragmentos} fragmentos`;
function mostrarConversa() {
  const { c, paginas, pagina, botao, lido } = conversa, ultima = pagina === paginas.length - 1;
  const g = el('retratoPersonagem').getContext('2d');
  g.clearRect(0, 0, 40, 42);
  g.drawImage(quadroPersonagem(c.npc, 0), 20, 26, 40, 42, 0, 0, 40, 42);
  texto('nomePersonagem', `${c.nome}, ${c.oficio}`);
  texto('textoConversa', paginas[pagina]);
  texto('continuarConversa', ultima ? botao : 'Continuar');
  texto('premioConversa', ultima && lido ? `${lido.etapa === 0 ? `Missão: ${c.caca.meta} ${c.caca.nome} e ${c.nomeChefe}\nPrêmio: ` : 'Prêmio: '}${textoDoPremio(c.premio)}` : '');
}
el('continuarConversa').onclick = () => {
  if (!conversa) return;
  if (conversa.pagina < conversa.paginas.length - 1) { conversa.pagina++; mostrarConversa(); return; }
  if (conversa.lido) enviarServidor({ historia: conversa.lido });
  janelaConversa.hidden = true;
  conversa = null;
};
botaoFalar.onclick = abrirConversa;
const pertoDoPersonagem = raio => !masmorra && !!capituloDaqui() && !!historia && pertoDe(PERSONAGEM.dy, raio, PERSONAGEM.dx);

// ---------- diário ----------
function desenharHistoria() {
  const lista = el('listaHistoria'), chave = JSON.stringify([historia, nacao]);
  if (lista.dataset.chave === chave) return;
  lista.dataset.chave = chave;
  lista.textContent = '';
  const bloco = (tag, classeCss, conteudo) => { const e = document.createElement(tag); e.className = classeCss; e.textContent = conteudo; lista.append(e); return e; };
  if (!historia) return void bloco('div', 'agora', 'Abra o jogo online para ver a história');
  const c = HISTORIA[historia.cap];
  bloco('div', 'agora', c ? `Agora: ${objetivoDaHistoria(historia, DADOS.MAPAS)}` : 'Você libertou o sol. Obrigado por jogar esta história!');
  HISTORIA.forEach((h, n) => {
    if (n > historia.cap) return;
    const d = bloco('details', 'capitulo', ''), s = document.createElement('summary'), t = document.createElement('div');
    s.textContent = `${n < historia.cap ? '✔' : '•'} ${n + 1}. ${h.titulo}`;
    const falas = [];
    if (n < historia.cap || historia.etapa > 0) falas.push(`${h.nome}: ${h.inicio.join(' ')}`);
    if (n < historia.cap || historia.etapa > 2) falas.push(`${h.nomeChefe[0].toUpperCase()}${h.nomeChefe.slice(1)}, ao cair: "${h.chefe}"`);
    if (n < historia.cap) falas.push(`${h.nome}: ${[...h.fim, ...(h.finais ? h.finais[nacao] || [] : [])].join(' ')}`);
    t.textContent = falas.join('\n\n') || `Procure ${h.nome}, ${h.oficio}, na base do mapa ${nomeDoMapa(n)}.`;
    d.append(s, t);
  });
  if (historia.cap < HISTORIA.length - 1) bloco('div', 'resto', `Faltam ${HISTORIA.length - 1 - historia.cap} capítulos depois deste`);
}
el('abrirHistoria').onclick = () => { desenharHistoria(); janelaHistoria.hidden = false; };

// linha da história no alto da janela Missões
const linhaHistoria = document.createElement('div');
linhaHistoria.className = 'linhaHistoria';
corpoMissoes.before(linhaHistoria);

// ---------- mensagens do servidor ----------
const receberSemHistoria = receber;
receber = m => {
  receberSemHistoria(m);
  if (m.historia) historia = m.historia;
  if (!classe || !historia) return;
  const c = HISTORIA[historia.cap], daqui = HISTORIA[mapa];
  if (m.historiaAviso === 'nova') { aviso = { texto: `📖 Missão da história: derrote ${c.caca.meta} ${c.caca.nome}`, tempo: 6 }; SONS.item(); }
  if (m.historiaAviso === 'chefe') { aviso = { texto: `📖 Caminho livre! Agora procure ${daqui.nomeChefe}`, tempo: 7 }; SONS.missao(); }
  if (m.historiaAviso === 'volte') { aviso = { texto: `“${daqui.chefe}”\n📖 Volte à base e fale com ${daqui.nome}`, tempo: 10 }; SONS.missao(); }
  if (m.historiaPremio) {
    aviso = { texto: `📖 Capítulo concluído! ${textoDoPremio(m.historiaPremio)}${m.historiaFim ? '\nVocê chegou ao fim da história de Orvhal.' : ''}`, tempo: 9 };
    SONS.vitoria();
  }
};
setInterval(() => {
  const perto = pertoDoPersonagem(46) && abrirLoja.hidden;      // perto da loja, vale o botão da loja
  botaoFalar.hidden = !perto || !janelaConversa.hidden;
  if (perto) texto('falarPersonagem', `Falar com ${capituloDaqui().nome}`);
  if (!janelaConversa.hidden && !pertoDoPersonagem(80)) janelaConversa.hidden = true;     // afastou-se
  if (!janelaHistoria.hidden) desenharHistoria();
  const agora = historia ? `📖 ${objetivoDaHistoria(historia, DADOS.MAPAS)}` : '';
  texto2(linhaHistoria, agora);
}, 150);
