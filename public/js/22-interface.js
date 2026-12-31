// ícones em pixel art e janelas com o mesmo visual
// Para mudar um ícone, edite o desenho abaixo: cada letra é um ponto colorido e "." é vazio.
const PALETA = { r: '#d9473a', R: '#8c2f26', o: '#ff8a2f', y: '#ffd35a', Y: '#b8862b', w: '#fff6e0', c: '#c9d2e0', g: '#8b8f99', b: '#8a5a34', B: '#5c3a22', z: '#6fd3ff', Z: '#2f7fc0', l: '#7be07b', L: '#2f8f4f', v: '#b58cff', V: '#6a3fb0', s: '#e8c39e', k: '#1b1116' };
const DESENHOS = {
  menu: ['............', '.yyyyyyyyyy.', '.YYYYYYYYYY.', '............', '.yyyyyyyyyy.', '.YYYYYYYYYY.', '............', '.yyyyyyyyyy.', '.YYYYYYYYYY.', '............'],
  chat: ['............', '.wwwwwwwwww.', 'wwwwwwwwwwww', 'wwkkwkkwkkww', 'wwkkwkkwkkww', 'wwwwwwwwwwww', '.cccccccccc.', '...ccc......', '..cc........', '............'],
  giro: ['....cccc....', '..cc....cw..', '.c.......cw.', '.c...yy..cw.', '....yBBy....', '....yBBy....', '.wc..yy...c.', '.wc.......c.', '..wc....cc..', '....cccc....'],
  escudo: ['.yyyyyyyyyy.', '.yZZZzzzzzy.', '.yZZZzzzzzy.', '.yZZZwwzzzy.', '.yZZwwwwzzy.', '.yZZZwwzzzy.', '..yZZzzzzy..', '...yZzzzy...', '....yzzy....', '.....yy.....'],
  tremor: ['.....oo.....', '....oyyo....', '.o...yy...o.', '..o..oo..o..', '............', 'bbbbkbbbbbbb', 'bbbkbbbkbbbb', 'bBkBBBBBkBBB', 'BkBBBBkBBkBB', 'BBBBBkBBBBBB'],
  furia: ['r..........r', 'rr........rr', '.rrrrrrrrrr.', '.rRRrrrrRRr.', '.rywrrrrwyr.', '.ryyrrrryyr.', '.rrrrRRrrrr.', '.rkwkwkwkwr.', '..rkkkkkkr..', '...rrrrrr...'],
  fogo: ['.....r......', '....rr......', '....rrr..r..', '..r.roor.r..', '..rrrooorr..', '.rroooyoorr.', '.rooyyyyoor.', '.royywwyyor.', '..royywwor..', '...rrooorr..'],
  cura: ['....llll....', '....lwwl....', '....lwwl....', 'llllLwwLllll', 'lwwwwwwwwwwl', 'lwwwwwwwwwwl', 'llllLwwLllll', '....lwwl....', '....lwwl....', '....llll....'],
  gelo: ['.....zz.....', '.z...ww...z.', '..z..zz..z..', '...z.zz.z...', '.zz..ww..zz.', 'zwzzwwwwzzwz', '.zz..ww..zz.', '...z.zz.z...', '..z..zz..z..', '.....zz.....'],
  meteoro: ['y...........', 'oyy.........', '.ooyy.......', '.roooyy.....', '..rroooyy...', '...rroBBbb..', '....rBBbbbb.', '....rBbbBbb.', '.....bbbbbB.', '......bbBB..'],
  pocao: ['....bbbb....', '....BBBB....', '.....cc.....', '....cwwc....', '...crrrrc...', '..crwrrrrc..', '.crwrrrrrrc.', '.crrrrrrrrc.', '..cRRRRRRc..', '...cccccc...'],
  missoes: ['.bbbbbbbbbb.', '.BwwwwwwwwB.', '..wkkkkkkw..', '..wwwwwwww..', '..wkkkkkww..', '..wwwwwwww..', '..wkkkkkkw..', '..wwwwwwww..', '.bbbbbbbbbb.', '.BBBBBBBBBB.'],
  ranking: ['yyyyyyyyyyyy', 'y.yyyyyyyy.y', 'y.ywyyyyyy.y', '.yywyyyyyyy.', '...wyyyyy...', '....yyyy....', '.....YY.....', '.....YY.....', '...yyyyyy...', '..YYYYYYYY..'],
  grupo: ['............', '....ssss....', '....ssss....', '.ss..vv..ss.', '.ssvvvvvvss.', 'zzzzvvvvllll', 'zzzzvvvvllll', 'zzzzVVVVllll', 'zzzz....llll', '............'],
  masmorra: ['...gggggg...', '..gccccccg..', '.gccggggccg.', '.gcgLllLgcg.', '.gcLllllLcg.', '.gcllwwllcg.', '.gcllwwllcg.', '.gcLllllLcg.', '.gcLllllLcg.', 'gggggggggggg'],
  ajuda: ['...yyyyyy...', '..yy....yy..', '..yy....yy..', '........yy..', '......yyy...', '.....yy.....', '.....yy.....', '............', '.....yy.....', '.....yy.....'],
  trocar: ['......y.....', '......yy....', '.yyyyyyyy...', '.yyyyyyyyy..', '......yy....', '....zz......', '..zzzzzzzzz.', '...zzzzzzzz.', '....zz......', '.....z......'],
  som: ['.....c......', '....cc..y...', '..cccc...y..', 'ccccwc.y..y.', 'ccccwc..y.y.', 'ccccwc..y.y.', 'ccccwc.y..y.', '..cccc...y..', '....cc..y...', '.....c......'],
  mudo: ['.....g......', '....gg......', '..gggg......', 'ggggwg.r..r.', 'ggggwg..rr..', 'ggggwg..rr..', 'ggggwg.r..r.', '..gggg......', '....gg......', '.....g......'],
  moeda: ['...yyyyyy...', '..yyYYYYyy..', '.yyYwyyyYyy.', '.yYwyYYyyYy.', '.yYwyYYyyYy.', '.yYyyYYyyYy.', '.yYyyYYyyYy.', '.yyYyyyyYyy.', '..yyYYYYyy..', '...yyyyyy...'],
  arma: ['.........cw.', '........cwc.', '.......cwc..', '......cwc...', '.....cwc....', '.y..cwc.....', '..ycwc......', '...yy.......', '..bBy.......', '.bb...y.....'],
  alvo: ['....yyyy....', '..yy.yy.yy..', '.y...yy...y.', '.y........y.', 'yyy..rr..yyy', 'yyy..rr..yyy', '.y........y.', '.y...yy...y.', '..yy.yy.yy..', '....yyyy....'],
  cajado: ['....orro....', '...oyyyyo...', '...rywwyr...', '...oyyyyo...', '.y..orro..y.', '.yy..bB..yy.', '..yyybByyy..', '.....bB.....', '.....bB.....', '.....bB.....'],
  armadura: ['.cc......cc.', 'cwwc.cc.cwwc', 'cwccccccccwc', '.ccwccccwcc.', '..cwccccgc..', '..cwccccgc..', '..ccccccgc..', '..yyyyyyyy..', '..cccggccc..', '..ccg..gcc..'],
  fragmento: ['.....oo.....', '....oyyo....', '...oywwyo...', '..ooyywyoo..', '.rooyyyyooR.', '.rroooooorR.', '..rrooorRR..', '...rrorRR...', '....rrRR....', '.....RR.....'],
  diaria: ['...yy..yy...', '..y..yy..y..', '...yyyyyy...', '.rrrryyrrrr.', '.rrrryyrrrr.', '.RRRRyyRRRR.', '..rrryyrrr..', '..rrryyrrr..', '..rrryyrrr..', '..RRRyyRRR..'],
  mochila: ['....bbbb....', '...b....b...', '..BBBBBBBB..', '.BbbbbbbbbB.', '.BbbbyybbbB.', '.BBBBYYBBBB.', '.BbbbbbbbbB.', '.BbBBBBBBbB.', '.BbbbbbbbbB.', '..BBBBBBBB..'],
  livro: ['............', '.rrrrr.rrrrr', '.rwwwwrwwwwr', '.rwkkwrwkkwr', '.rwwwwrwwwwr', '.rwkkwrwkkwr', '.rwwwwrwwwwr', '.rRRRRrRRRRr', '..yy........', '............'],
  martelo: ['............', '..gggggggg..', '.gcccccccgg.', '.gccccccccg.', '.gggggggggg.', '.....bb.....', '..o..bb..o..', '.....bb.....', '.y...bB...y.', '.....BB.....'],
  cadeado: ['....gggg....', '...g....g...', '...g....g...', '...g....g...', '..yyyyyyyy..', '..yyyyyyyy..', '..yyykkyyy..', '..yyyykyyy..', '..YYYYYYYY..', '..YYYYYYYY..']
};
const ICONES = {};
for (const [nome, linhas] of Object.entries(DESENHOS)) {      // desenha cada ícone com contorno escuro
  const tela = document.createElement('canvas');
  tela.width = 56; tela.height = 48;
  const c = tela.getContext('2d');
  const pontos = [];
  linhas.forEach((l, y) => [...l].forEach((letra, x) => { if (letra !== '.') pontos.push([x + 1, y + 1, PALETA[letra]]); }));
  c.fillStyle = '#0b0609';
  for (const [x, y] of pontos) c.fillRect(x * 4 - 4, y * 4 - 4, 12, 12);
  for (const [x, y, cor] of pontos) { c.fillStyle = cor; c.fillRect(x * 4, y * 4, 4, 4); }
  ICONES[nome] = tela.toDataURL();
}
const imagem = nome => { const i = document.createElement('img'); i.src = ICONES[nome]; i.alt = ''; i.className = 'icone'; return i; };
const comIcone = (e, nome) => e.style.setProperty('--icone', `url(${ICONES[nome]})`);

// ---------- barra de ações ----------
const NOMES_ICONE = { Giro: 'giro', Escudo: 'escudo', Tremor: 'tremor', Fúria: 'furia', Fogo: 'fogo', Cura: 'cura', Gelo: 'gelo', Meteoro: 'meteoro' };
const RECARGA_VISTA = {};                 // duração total de cada recarga, para o sombreado
for (const lista of Object.values(HABILIDADES)) for (const h of lista) h.nome = h.nome.split('\n').pop();
const habilidadesSemIcone = atualizarHabilidades;
const estadoBotao = [];
atualizarHabilidades = () => {
  botoesHabilidade.forEach((b, n) => {
    const h = classe && HABILIDADES[classe][n];
    let icone = 'cadeado', rotulo = '', sombra = 0, pronta = false;
    if (h && status.nivel < h.nivel) rotulo = `Nv ${h.nivel}`;
    else if (h) {
      icone = NOMES_ICONE[h.nome];
      const chave = classe + n, falta = ((recargas[chave] || 0) - performance.now()) / 1000;
      pronta = falta <= 0;
      if (!pronta) {
        RECARGA_VISTA[chave] = Math.max(RECARGA_VISTA[chave] || 0, falta);
        sombra = Math.round(falta / RECARGA_VISTA[chave] * 100);
        rotulo = `${Math.ceil(falta)}`;
      } else { delete RECARGA_VISTA[chave]; rotulo = h.nome; }
    }
    const novo = `${icone}|${rotulo}|${sombra}|${pronta}`;
    if (estadoBotao[n] === novo) return;
    estadoBotao[n] = novo;
    b.textContent = rotulo;
    comIcone(b, icone);
    b.style.setProperty('--sombra', `${sombra}%`);
    b.classList.toggle('pronta', pronta);
    b.classList.toggle('recarregando', sombra > 0);
    b.classList.toggle('bloqueada', icone === 'cadeado' || rotulo.startsWith('Nv'));
  });
};
atualizarHabilidades();
mostrarPocoes = () => {
  botaoPocao.textContent = 'Poção';
  botaoPocao.dataset.qtd = status.pocoes;
  botaoPocao.classList.toggle('vazia', !status.pocoes);
};
comIcone(botaoPocao, 'pocao');
mostrarPocoes();
el('abrirMenu').textContent = 'Menu';
comIcone(el('abrirMenu'), 'menu');
botaoChat.textContent = '';
botaoChat.setAttribute('aria-label', 'Chat');
comIcone(botaoChat, 'chat');

// ---------- menu ----------
for (const [id, icone] of [['abrirMissoes', 'missoes'], ['abrirRanking', 'ranking'], ['abrirGrupo', 'grupo'], ['abrirMasmorra', 'masmorra'], ['abrirAjuda', 'ajuda'], ['trocar', 'trocar']])
  comIcone(el(id), icone);
mostrarSom = () => {
  botaoSom.textContent = somLigado ? 'Som ligado' : 'Som mudo';
  comIcone(botaoSom, somLigado ? 'som' : 'mudo');
};
mostrarSom();

// ---------- janelas ----------
function cabecalho(janela, icone, titulo, fechar) {        // faixa de título com ícone e X
  const topo = document.createElement('header'), nome = document.createElement('span'), x = document.createElement('button');
  nome.textContent = titulo;
  x.type = 'button'; x.textContent = '✕'; x.className = 'fechar';
  x.setAttribute('aria-label', 'Fechar');
  x.onclick = fechar;
  topo.append(imagem(icone), nome, x);
  janela.prepend(topo);
  janela.classList.add('janela');
}
const corpoMissoes = document.createElement('div');
corpoMissoes.textContent = painel.textContent;
painel.textContent = '';
painel.append(corpoMissoes);
cabecalho(painel, 'missoes', 'Missões de hoje', () => painel.hidden = true);
mostrarMissoes = p => {                                     // cada missão com barra de progresso
  const alcance = Math.max(mapa < 10 ? mapa : 0, ...abertos);
  const futuras = new Set(DADOS.MAPAS.slice(alcance + 1).flatMap(r => r.monstros.map(t => DADOS.TIPOS[t].missao)));
  const lista = Object.entries(DADOS.MISSOES).filter(([k]) => !futuras.has(k)).map(([k, m]) => [m.texto, p[k], m.meta, m.xp]);
  const chave = JSON.stringify(lista);
  if (corpoMissoes.dataset.chave === chave) return;
  corpoMissoes.dataset.chave = chave;
  corpoMissoes.textContent = '';
  for (const [nome, feito = 0, meta, xp] of lista) {
    const linha = document.createElement('div'), t = document.createElement('span'), n = document.createElement('b'), barra = document.createElement('i');
    linha.className = feito >= meta ? 'missao feita' : 'missao';
    t.textContent = nome;
    n.textContent = feito >= meta ? '✔' : `${feito}/${meta}`;
    barra.style.setProperty('--feito', `${Math.min(100, feito / meta * 100)}%`);
    barra.textContent = `+${xp} XP`;
    linha.append(t, n, barra);
    corpoMissoes.append(linha);
  }
};
cabecalho(loja, 'moeda', 'Mercador', () => loja.hidden = true);
for (const [item, icone] of [['pocao', 'pocao'], ['arma', 'arma'], ['armadura', 'armadura']]) comIcone(loja.querySelector(`[data-item=${item}]`), icone);
const lojaSemIcone = atualizarLoja;
atualizarLoja = () => {
  lojaSemIcone();
  const titulo = loja.querySelector('header span');
  if (titulo && titulo.textContent !== atendente.nome) titulo.textContent = atendente.nome;
  el('saldo').textContent = `Seu ouro: ${status.ouro || 0}`;
};
cabecalho(painelMenu, 'menu', 'Menu', () => painelMenu.hidden = true);
cabecalho(janelaRanking, 'ranking', 'Heróis de Orvhal', () => janelaRanking.hidden = true);
cabecalho(janelaGrupo, 'grupo', 'Grupo (até 4)', () => janelaGrupo.hidden = true);
cabecalho(janelaMasmorra, 'masmorra', 'Masmorras', () => janelaMasmorra.hidden = true);
cabecalho(janelaFala, 'chat', 'Jogador', () => janelaFala.hidden = true);
cabecalho(janelaConvite, 'grupo', 'Convite', () => janelaConvite.hidden = true);
janelaChat.classList.add('janela');
cabecalho(janelaChat, 'chat', 'Conversas', () => janelaChat.hidden = true);
// só uma janela aberta por vez
const JANELAS = [painel, loja, painelMenu, janelaRanking, janelaGrupo, janelaMasmorra, janelaChat];
const soUma = new MutationObserver(mudancas => {
  for (const m of mudancas) if (!m.target.hidden) JANELAS.forEach(j => { if (j !== m.target && !j.hidden) j.hidden = true; });
});
JANELAS.forEach(j => soUma.observe(j, { attributes: true, attributeFilter: ['hidden'] }));

// ---------- ficha do herói (ouro, arma, armadura) ----------
const bolsa = el('bolsa'), valores = {};
bolsa.hidden = true;
const fichaBolsa = document.createElement('div');
fichaBolsa.id = 'bolsaIcones';
for (const [chave, icone] of [['ouro', 'moeda'], ['arma', 'arma'], ['armadura', 'armadura']]) {
  valores[chave] = document.createElement('span');
  const caixaIcone = document.createElement('span');
  caixaIcone.append(imagem(icone), valores[chave]);
  fichaBolsa.append(caixaIcone);
}
bolsa.after(fichaBolsa);
const hudSemIcone = atualizarHUD;
atualizarHUD = () => {
  hudSemIcone();
  texto2(valores.ouro, `${status.ouro || 0}`);
  texto2(valores.arma, `+${status.arma || 0}`);
  texto2(valores.armadura, `+${status.armadura || 0}`);
};
function texto2(e, valor) { if (e.textContent !== valor) e.textContent = valor; }
