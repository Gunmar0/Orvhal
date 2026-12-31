// primeiros passos (guia e seta), crônicas da semana e convite de amigos. Textos e prêmios em public/jornada.js
const { PASSOS: PRIMEIROS, CRONICAS, NIVEL_CRONICA, CONVITE, textoPremio, pedido } = DADOS_JORNADA;
let jornada = null;                                 // { passo, feito, cronica: { n, abertas, parte, feito, premio }, lidas }
function guiando() { return !!(online && classe && jornada && PRIMEIROS[jornada.passo]); }

// ---------- ícones e janelas ----------
DESENHOS.pergaminho = ['.ssssssssss.', 'sSwwwwwwwwSs', '.swkkkkkkws.', '..wwwwwwww..', '..wkkkkwkw..', '..wwwwwwww..', '..wkkkkkkw..', '..wwwwrrww..', '.swwwwrRwws.', 'sSssssrsssSs'];
DESENHOS.convite = ['............', '.wwwwwwwwww.', '.wcwwwwwwcw.', '.wwcwwwwcww.', '.wwwcwwcwww.', '.wwwwrrwwww.', '.wwwrrrrwww.', '.wwcwrrwcww.', '.wcwwwwwwcw.', '.wwwwwwwwww.'];
for (const nome of ['pergaminho', 'convite']) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), pontos = [];
  c.width = 56; c.height = 48;
  DESENHOS[nome].forEach((l, y) => [...l].forEach((letra, x) => { if (letra !== '.') pontos.push([x + 1, y + 1, letra === 'S' ? '#b08a62' : PALETA[letra]]); }));
  g.fillStyle = '#0b0609';
  for (const [x, y] of pontos) g.fillRect(x * 4 - 4, y * 4 - 4, 12, 12);
  for (const [x, y, cor] of pontos) { g.fillStyle = cor; g.fillRect(x * 4, y * 4, 4, 4); }
  ICONES[nome] = c.toDataURL();
}
const janelaCronicas = el('janelaCronicas'), janelaConvidar = el('janelaConvidar');
for (const [janela, icone, titulo, botao] of [[janelaCronicas, 'pergaminho', 'Crônica da semana', 'abrirCronicas'], [janelaConvidar, 'convite', 'Convidar amigos', 'abrirConvite']]) {
  cabecalho(janela, icone, titulo, () => janela.hidden = true);
  JANELAS.push(janela);
  soUma.observe(janela, { attributes: true, attributeFilter: ['hidden'] });
  comIcone(el(botao), icone);
}
const criarE = (pai, tag, classeCss, conteudo) => { const e = document.createElement(tag); if (classeCss) e.className = classeCss; e.textContent = conteudo || ''; pai.append(e); return e; };

// ---------- guia dos primeiros passos ----------
el('guiaPular').onclick = () => enviarServidor({ pularPassos: true });
function lugarDoAlvo(alvo) {                        // aonde a seta aponta, ou null
  const b = BASES[nacao];
  if (!b || masmorra) return null;
  if (alvo === 'personagem') return { x: b.x + PERSONAGEM.dx, y: b.y + PERSONAGEM.dy };
  if (alvo === 'mercador') return { x: b.x + MERCADOR.dx, y: b.y + 80 };
  if (alvo === 'ferreiro') return { x: b.x + FERREIRO.dx, y: b.y + 80 };
  if (alvo !== 'monstro') return null;
  let perto = null, menor = Infinity;
  for (const m of monstros) {
    const d = Math.hypot(m.x - heroi.x, m.y - heroi.y);
    if (!m.morto && !m.chefe && d < menor) { menor = d; perto = m; }
  }
  return perto || { x: CENTRO, y: b.y };            // nenhum à vista: para fora da base
}
const monstrosSemGuia = desenharMonstros;
desenharMonstros = () => {
  monstrosSemGuia();
  if (!guiando() || !el('telaMorte').hidden) return;
  const p = PRIMEIROS[jornada.passo], alvo = lugarDoAlvo(p.alvo);
  if (!alvo) return;
  const dx = alvo.x - heroi.x, dy = alvo.y - heroi.y, longe = Math.hypot(dx, dy);
  if (longe < 50) return;
  const vai = Math.sin(performance.now() / 180) * 4, raio = 58 + vai, a = Math.atan2(dy, dx);
  ctx.save();
  ctx.translate(Math.round(tela.width / 2 + Math.cos(a) * raio), Math.round(tela.height / 2 + Math.sin(a) * raio));
  ctx.rotate(a);
  ctx.beginPath();
  ctx.moveTo(15, 0); ctx.lineTo(-7, -11); ctx.lineTo(-2, 0); ctx.lineTo(-7, 11); ctx.closePath();
  ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = '#0b0609'; ctx.stroke();
  ctx.fillStyle = '#ffd35a'; ctx.fill();
  ctx.restore();
};
function mostrarGuia() {
  const p = guiando() && PRIMEIROS[jornada.passo], livre = p && el('tutorial').hidden && el('telaMorte').hidden && JANELAS.every(j => j.hidden) && janelaConversa.hidden;
  el('guia').hidden = !livre;
  document.body.classList.toggle('guiando', !!livre);
  if (!livre) return;
  texto('guiaTitulo', `Passo ${jornada.passo + 1} de ${PRIMEIROS.length}: ${p.titulo}${p.meta ? ` (${jornada.feito}/${p.meta})` : ''}`);
  texto('guiaDica', p.dica);
}

// ---------- crônicas ----------
const DIAS_ABRE = ['segunda-feira', 'quarta-feira', 'sexta-feira'];
function retratoDe(pai, npc) {
  const c = criarE(pai, 'canvas', 'retratoCronica');
  c.width = 40; c.height = 42;
  c.getContext('2d').drawImage(quadroPersonagem(npc, 0), 20, 26, 40, 42, 0, 0, 40, 42);
}
function desenharCronicas() {
  const lista = el('listaCronicas'), nivelBaixo = status.nivel < NIVEL_CRONICA, chave = JSON.stringify([jornada && jornada.cronica, jornada && jornada.lidas, nivelBaixo]);
  if (lista.dataset.chave === chave) return;
  lista.dataset.chave = chave;
  const lendo = [...lista.querySelectorAll('details[open]')].map(d => d.dataset.n);       // continua aberto o que a pessoa abriu
  lista.textContent = '';
  if (!jornada) return void criarE(lista, 'div', 'resto', 'Abra o jogo online para ver as crônicas');
  const { n, abertas, parte, feito, premio } = jornada.cronica, c = CRONICAS[n];
  const topo = criarE(lista, 'div', 'topoCronica');
  retratoDe(topo, c.npc);
  const nomes = criarE(topo, 'div');
  criarE(nomes, 'b', '', c.titulo);
  criarE(nomes, 'small', '', `Contada por ${c.nome}`);
  c.partes.forEach((p, i) => {
    if (i > parte || i >= abertas) return;
    const caixa = criarE(lista, 'div', `parteCronica${i < parte ? ' feita' : ''}`);
    criarE(caixa, 'h4', '', `${i < parte ? '✔ ' : ''}Parte ${i + 1}`);
    criarE(caixa, 'div', 'conto', p.texto);
    if (i < parte) return void criarE(caixa, 'div', 'conto desfecho', p.fim);
    const tem = Math.min(feito, p.meta);
    criarE(caixa, 'b', 'meta', nivelBaixo ? `Chegue ao nível ${NIVEL_CRONICA} para participar` : pedido(p));
    const barra = criarE(caixa, 'i', 'andamento');
    criarE(barra, 'i').style.width = `${tem / p.meta * 100}%`;
    criarE(caixa, 'small', '', `${tem}/${p.meta}  ·  Prêmio: ${textoPremio(premio)}`);
  });
  if (parte >= c.partes.length) criarE(lista, 'div', 'resto', 'Você viveu esta crônica inteira. Na segunda-feira começa outra.');
  else if (abertas < c.partes.length) criarE(lista, 'div', 'resto', `A parte ${abertas + 1} abre na ${DIAS_ABRE[abertas]}.`);
  const outras = jornada.lidas.filter(k => k !== n);
  if (outras.length) criarE(lista, 'h4', '', 'Crônicas que você já viveu');
  for (const k of outras) {
    const d = criarE(lista, 'details', 'capitulo');
    d.dataset.n = k;
    d.open = lendo.includes(String(k));
    criarE(d, 'summary', '', CRONICAS[k].titulo);
    criarE(d, 'div', '', CRONICAS[k].partes.map(p => `${p.texto}\n\n${p.fim}`).join('\n\n'));
  }
}
el('abrirCronicas').onclick = () => { desenharCronicas(); janelaCronicas.hidden = false; janelaCronicas.scrollTop = 0; };
const linhaCronica = document.createElement('div');           // no alto da janela Missões, depois da história
linhaCronica.className = 'linhaHistoria';
linhaHistoria.after(linhaCronica);
function resumoCronica() {
  if (!jornada || status.nivel < NIVEL_CRONICA) return '';
  const { n, abertas, parte, feito } = jornada.cronica, p = CRONICAS[n].partes[parte];
  if (!p || parte >= abertas) return '';
  return `📜 ${CRONICAS[n].titulo}, parte ${parte + 1}: ${pedido(p)} (${Math.min(feito, p.meta)}/${p.meta})`;
}

// ---------- convite ----------
let convite = null;                                 // { link, vieram, chegaram } ou { semConta } ou { erro }
const TEXTO_CONVITE = 'Vem lutar comigo em Cinzas de Orvhal! Alguém acorrentou o sol, e a gente vai soltar. Dá para jogar direto no Telegram.';
function desenharConvite() {
  const c = convite || {}, pronto = !!c.link;
  texto('textoConvidar', `Mande seu link para quem ainda não joga. Quando a pessoa chegar ao nível ${CONVITE.nivel}, os dois ganham:\n\nVocê: ${textoPremio(CONVITE.voce)}\nSeu amigo: ${textoPremio(CONVITE.amigo)}`);
  texto('contaConvidar', pronto ? `${c.vieram} ${c.vieram === 1 ? 'pessoa abriu' : 'pessoas abriram'} seu link, ${c.chegaram} ${c.chegaram === 1 ? 'chegou' : 'chegaram'} ao nível ${CONVITE.nivel}. O prêmio vale para os ${CONVITE.maximo} primeiros.`
    : c.semConta ? 'Abra o jogo pelo Telegram para ter o seu link.' : c.erro ? 'Não consegui buscar seu link agora. Feche e abra de novo.' : 'Buscando seu link...');
  el('mandarConvite').disabled = el('copiarConvite').disabled = !pronto;
}
el('abrirConvite').onclick = () => { enviarServidor({ amigos: true }); desenharConvite(); texto('copiarConvite', 'Copiar link'); janelaConvidar.hidden = false; };
el('mandarConvite').onclick = () => {
  const url = `https://t.me/share/url?url=${encodeURIComponent(convite.link)}&text=${encodeURIComponent(TEXTO_CONVITE)}`;
  if (tg && tg.initData && tg.openTelegramLink) tg.openTelegramLink(url); else window.open(url, '_blank', 'noopener');
};
el('copiarConvite').onclick = async () => {
  try { await navigator.clipboard.writeText(convite.link); texto('copiarConvite', 'Copiado!'); }
  catch (e) { texto('contaConvidar', convite.link); el('contaConvidar').style.userSelect = 'text'; }       // sem permissão para copiar: mostra o link
};

// ---------- mensagens do servidor ----------
const receberSemJornada = receber;
receber = m => {
  receberSemJornada(m);
  if (m.jornada !== undefined) jornada = m.jornada;
  if (m.amigos) { convite = m.amigos; desenharConvite(); }
  if (!classe) return;
  if (m.passoFeito) {
    const { titulo, premio, fim } = m.passoFeito;
    aviso = { texto: `✔ ${titulo}: ${textoPremio(premio)}${fim ? '\nAgora Orvhal conta com você. Siga a História no Menu.' : ''}`, tempo: fim ? 7 : 3 };
    if (fim) SONS.vitoria(); else SONS.missao();
  }
  if (m.cronicaFeita) {
    const { n, parte, premio, fim } = m.cronicaFeita;
    aviso = { texto: `📜 ${CRONICAS[n].titulo}: ${fim ? 'crônica completa' : `parte ${parte} concluída`}!\n${textoPremio(premio)}\nLeia o que aconteceu em Menu → Crônicas`, tempo: 8 };
    SONS.vitoria();
  }
};
setInterval(() => {
  mostrarGuia();
  if (!janelaCronicas.hidden) desenharCronicas();
  texto2(linhaCronica, resumoCronica());
}, 200);
