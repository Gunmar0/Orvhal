// alvo: Tab, clique, toque ou o botão Alvo escolhem quem atacar. O servidor guarda a escolha (src/alvo.js)
const NOMES_MONSTRO = { cinzento: 'Cinzento', chefe: 'Chefe do Campo', esqueleto: 'Esqueleto', espectro: 'Espectro', rei: 'Rei das Criptas', lobo: 'Lobo', golem: 'Golem', tita: 'Titã do Ermo',
  cavaleiro: 'Cavaleiro', sombra: 'Sombra', solmorto: 'Sol Morto', afogado: 'Afogado', sapo: 'Sapo', hidra: 'Hidra do Pântano', escorpiao: 'Escorpião', miragem: 'Miragem', colosso: 'Colosso de Vidro',
  aranha: 'Aranha', espinheiro: 'Espinheiro', anciao: 'Ancião da Floresta', mineiro: 'Mineiro', verme: 'Verme', devorador: 'Devorador das Minas', harpia: 'Harpia', sentinela: 'Sentinela', tormenta: 'Tormenta',
  guardiao: 'Guardião', arauto: 'Arauto', eclipse: 'Eclipse', forjador: 'Forjador da Corrente', elo: 'Elo vivo' };
let alvos = {}, treguaDe = null;                // alvos: o que o servidor confirmou
let alvoPedido = { chave: null, ate: 0 };           // a escolha aparece na hora, sem esperar a resposta
const receberSemAlvo = receber;
receber = m => {
  receberSemAlvo(m);
  if (m.alvos) { alvos = m.alvos; alcanceEspada = m.alvos.alcance; }
  if (m.mundial !== undefined) treguaDe = m.mundial;
};
const alvoEscolhido = () => {
  if (alvos.escolhido === alvoPedido.chave) alvoPedido.ate = 0;
  return performance.now() < alvoPedido.ate ? alvoPedido.chave : alvos.escolhido || null;
};
function escolherAlvo(chave) {
  if (!classe || !ws || ws.readyState !== 1 || !chave && !alvoEscolhido()) return;
  alvoPedido = { chave, ate: performance.now() + 700 };
  ws.send(JSON.stringify({ alvo: chave }));
}

// ---------- quem pode ser escolhido ----------
const emTregua = () => !mapa && !masmorra && treguaDe && treguaDe.fase === 'ativa' && Math.hypot(heroi.x - CHAMA.x, heroi.y - CHAMA.y) < treguaDe.zona;
function inimigos() {
  const lista = monstros.filter(m => !(m.morto > 0)).map(m => ({ chave: 'm' + m.id, o: m }));
  if (!emTregua()) for (const j of outros) if (j.nacao !== nacao && !j.protegido) lista.push({ chave: 'j' + j.id, o: j });
  return lista;
}
const alvoDaChave = chave => !chave ? null : chave[0] === 'm' ? monstros.find(m => 'm' + m.id === chave && !(m.morto > 0)) : outros.find(j => 'j' + j.id === chave);

// Tab: do mais perto ao mais longe, sem repetir até passar por todos
const jaPassou = new Set();
let ultimaTroca = 0;
function proximoAlvo() {
  const agora = performance.now(), atual = alvoEscolhido();
  if (agora - ultimaTroca > 4000) jaPassou.clear();
  ultimaTroca = agora;
  if (atual) jaPassou.add(atual);
  const lista = inimigos().filter(({ o }) => Math.abs(o.x - heroi.x) < tela.width / 2 - 12 && Math.abs(o.y - heroi.y) < tela.height / 2 - 12)
    .sort((a, b) => Math.hypot(a.o.x - heroi.x, a.o.y - heroi.y) - Math.hypot(b.o.x - heroi.x, b.o.y - heroi.y));
  if (!lista.length) { aviso = { texto: 'Nenhum inimigo por perto', tempo: 2 }; return; }
  let novo = lista.find(i => !jaPassou.has(i.chave));
  if (!novo) { jaPassou.clear(); novo = lista.find(i => i.chave !== atual) || lista[0]; }
  jaPassou.add(novo.chave);
  if (novo.chave !== atual) escolherAlvo(novo.chave);
}
addEventListener('keydown', e => {
  if (e.key !== 'Tab' || !classe || caido || digitando(e) || e.ctrlKey || e.altKey || e.metaKey || JANELAS.some(j => !j.hidden) || !el('tutorial').hidden) return;
  e.preventDefault();
  if (!e.repeat) proximoAlvo();
});
const botaoAlvo = el('botaoAlvo');
comIcone(botaoAlvo, 'alvo');
aoTocar(botaoAlvo, () => {
  if (classe && !caido) proximoAlvo();
  botaoAlvo.classList.add('apertado');
  setTimeout(() => botaoAlvo.classList.remove('apertado'), 130);
});
botaoAlvo.addEventListener('contextmenu', e => e.preventDefault());
const hudSemAlvo = atualizarHUD;
atualizarHUD = () => { hudSemAlvo(); if (botaoAlvo.hidden !== !classe) botaoAlvo.hidden = !classe; };

// toque curto em cima do inimigo (arrastar continua sendo andar)
const toques = new Map();
tela.addEventListener('pointerdown', e => { if (!e.button) toques.set(e.pointerId, { x: e.clientX, y: e.clientY, em: performance.now() }); });
addEventListener('pointercancel', e => toques.delete(e.pointerId));
addEventListener('pointerup', e => {
  const t = toques.get(e.pointerId);
  toques.delete(e.pointerId);
  if (!t || !classe || caido || performance.now() - t.em > 300 || Math.hypot(e.clientX - t.x, e.clientY - t.y) > 10) return;
  const x = heroi.x - tela.width / 2 + t.x * tela.width / innerWidth, y = heroi.y - tela.height / 2 + t.y * tela.height / innerHeight;
  let melhor = null, menor = Infinity;
  for (const { chave, o } of inimigos()) {
    const [raio, sobe] = o.tipo === 'forjador' ? [95, 60] : o.chefe ? [55, 25] : [36, 8];      // o corpo fica acima dos pés
    const d = Math.hypot(o.x - x, o.y - sobe - y) / raio;
    if (d < 1 && d < menor) { menor = d; melhor = chave; }
  }
  if (melhor) escolherAlvo(melhor === alvoEscolhido() ? null : melhor);
});

// ---------- marcas ----------
const DOURADO = '#ffd35a', BRANCO = '#e8e0d0';
const peDoAlvo = o => !o.classe && IMAGENS[o.tipo || 'cinzento'] ? (o.chefe ? IMAGENS[o.tipo || 'chefe'].height * 2 - 4 : IMAGENS[o.tipo || 'cinzento'].height * 1.5) : 20;
const larguraDoAlvo = o => o.tipo === 'forjador' ? 74 : o.chefe ? 42 : o.classe ? 24 : 30;
function anelDoAlvo(o, cor) {                   // quatro cantos no chão, em volta dos pés
  const x = Math.round(o.x - heroi.x + tela.width / 2), y = Math.round(o.y - heroi.y + tela.height / 2 + peDoAlvo(o));
  const l = larguraDoAlvo(o) + (cor === DOURADO ? Math.round(Math.sin(performance.now() / 160) * 1.5) : 0), a = Math.round(l * 0.38), t = Math.round(l * 0.45);
  for (const [c, m] of [['#0b0609', 1], [cor, 0]]) for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const cx = x + sx * l, cy = y + sy * a;
    caixa(c, (sx < 0 ? cx : cx - t) - m, cy - 1 - m, t + m * 2, 3 + m * 2);
    caixa(c, cx - 1 - m, (sy < 0 ? cy : cy - 7) - m, 3 + m * 2, 7 + m * 2);
  }
}
function marcados() {
  const e = alvoEscolhido(), a = alvos.atacando !== e && alvos.atacando;
  return [[alvoDaChave(a), BRANCO], [alvoDaChave(e), DOURADO]].filter(([o]) => o);
}
const chefesSemAlvo = desenharChefes;           // o anel fica no chão, embaixo de todos
desenharChefes = (camX, camY) => {
  if (classe) for (const [o, cor] of marcados()) anelDoAlvo(o, cor);
  chefesSemAlvo(camX, camY);
};
const monstrosSemAlvo = desenharMonstros;
desenharMonstros = () => {
  monstrosSemAlvo();
  if (!classe || !el('telaMorte').hidden) return;
  ctx.save();
  ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.font = 'bold 13px serif'; ctx.strokeStyle = '#0b0609';
  for (const [o, cor] of marcados()) {
    const x = Math.round(o.x - heroi.x + tela.width / 2), y = Math.round(o.y - heroi.y + tela.height / 2), tipo = o.tipo || 'cinzento';
    let topo = y - (o.classe ? (o.titulo ? 84 : 68) : o.chefe ? (ALTO_CHEFE[tipo] || ALTURA_CHEFE) + 17 - peDoAlvo(o) : (ALTO_BARRA[tipo] || 20) + 4);
    if (!o.classe) {
      const nome = `${NOMES_MONSTRO[tipo] || 'Inimigo'} ${Math.ceil(o.vida)}/${Math.ceil(o.max)}`;
      ctx.fillStyle = cor;
      ctx.strokeText(nome, x, topo - 3); ctx.fillText(nome, x, topo - 3);
      topo -= 16;
    }
    if (cor !== DOURADO) continue;
    const s = topo - 13 + Math.round(Math.sin(performance.now() / 160) * 2);                   // seta sobre a cabeça
    for (let i = 0; i < 5; i++) caixa('#0b0609', x - 11 + i * 2, s + i * 2 - 2, 22 - i * 4, 6);
    for (let i = 0; i < 4; i++) caixa(DOURADO, x - 8 + i * 2, s + i * 2, 16 - i * 4, 2);
  }
  ctx.restore();
};
