// chefe semanal (Menu → Chefe semanal): o desenho do Forjador, o placar da luta, a seta e a janela com o último resultado
// ---------- desenho: ferreiro de ferro negro com a fornalha no peito, martelo e a corrente partida ----------
Object.assign(TONS, { negro: ['#1d171a', '#3a2f38', '#57495a', '#85737f'], fornalha: ['#a3342a', '#e8641f', '#ff9a2f', '#ffe28a'] });
TAMANHO_DESENHO.forjador = 0.66;
CHEFES_ANIMADOS.push('forjador');
IMAGENS.forjador = telaPequena(18, 17, () => {});      // só a altura é usada: quem desenha é a função abaixo
DESENHO_MONSTRO.forjador = (p, q) => {
  const { d, s, pe, a } = passoDe(q), i = [0, -3, -3, 6, 4][a], b = -s + [0, 0, -2, 4, 2][a];
  const elos = pontos => pontos.forEach(([x, y], n) => n % 2 ? p.bola('ferro', x, y, 1.3, 1.9) : p.bola('ferrugem', x, y, 2.1, 1.4));
  const perna = (x, k, sobe) => { p.membro('negro', [[x, -15 + b], [x + k * 2 + 1, -8 - sobe], [x + k * 4, -4 - sobe]], 4.2); p.bola('negro', x + k * 4 + 1, -2 - sobe, 5.6, 2.5); p.ponto('#ff7a2f', x + k * 4 - 1, -8 - sobe, 3, 1); };
  // braço de trás, com a corrente pendurada
  const tras = a ? [null, [-17, -20], [-18, -18], [-10, -14], [-13, -15]][a] : [-17 + d * 3, -15 + b];
  p.membro('negro', [[-11 + i, -35 + b], [-18 + i * 0.5, -26 + b], tras], 3.8); p.bola('couro', tras[0], tras[1], 4.2, 3.8);
  elos([0, 1, 2, 3, 4].map(n => [tras[0] - d * n * 0.5, tras[1] + 4 + n * 2.6]).filter(([, y]) => y < -1));
  perna(6, -d, pe < 0 ? 3 : 0); perna(-6, d, pe > 0 ? 3 : 0);
  // tronco largo, avental e a fornalha acesa no peito
  p.bola('negro', i * 0.5, -27 + b, 14.5, 12.5);
  p.poligono('couro', [[-10 + i * 0.3, -21 + b], [11 + i * 0.3, -21 + b], [10, -8 + b], [5, -5 + b], [-4, -5 + b], [-9, -8 + b]]);
  p.membro('ouro', [[-11 + i * 0.3, -20 + b], [12 + i * 0.3, -20 + b]], 1.1); p.ponto('#ffd35a', 0, -21 + b, 3, 3);
  p.bola('fornalha', i * 0.5 + 1, -29 + b, 6, 5);
  for (const x of [-3, 0, 3]) p.ponto(PRETO, i * 0.5 + 1 + x, -34 + b, 1, 10);
  for (const [x, y] of [[-9, -31], [-8, -30], [-9, -29], [10, -30], [9, -29], [10, -28]]) p.ponto((x + q) % 2 ? '#ff7a2f' : '#ffd35a', x + i * 0.5, y + b);
  elos([0, 1, 2, 3, 4, 5, 6].map(n => [-12 + n * 3.6 + i * 0.7, -38 + Math.sin(n / 6 * Math.PI) * 5 + b]));     // corrente no ombro
  for (const l of [-1, 1]) p.bola('negro', l * 13 + i, -37 + b, 5.4, 4.4);
  // cabeça: elmo de solda com fresta em brasa
  const hx = i + 1, hy = -45 + b;
  p.poligono('negro', [[hx - 8, hy + 7], [hx - 9, hy - 2], [hx - 6, hy - 8], [hx + 5, hy - 8], [hx + 9, hy - 2], [hx + 8, hy + 7], [hx + 3, hy + 9], [hx - 3, hy + 9]]);
  p.membro('ferrugem', [[hx, hy - 9], [hx, hy - 3]], 1.2);
  p.ponto(PRETO, hx - 7, hy - 2, 15, 4); p.ponto('#ff7a2f', hx - 6, hy - 1, 13, 2); p.ponto('#ffe28a', hx - 4, hy - 1, 3, 1); p.ponto('#ffe28a', hx + 3, hy - 1, 3, 1);
  for (const x of [-4, -1, 2, 5]) p.ponto(PRETO, hx + x, hy + 4, 1, 3);
  if (a === 2 || a === 3) for (const [x, y] of [[-3, -13], [1, -15], [4, -12]]) p.ponto('#ff7a2f', hx + x, hy + y, 2, 3);
  // braço do martelo: [cotovelo, mão, cabeça do martelo]
  const [c, m, t] = [[[20, -27 + b], [19 + d, -18 + b], [23 + d, -42 + b]], [[17, -43], [12, -50], [-8, -58]], [[18, -45], [15, -54], [-1, -62]], [[21, -26], [24, -15], [34, -6]], [[20, -24], [22, -13], [33, -5]]][a];
  if (a === 3) p.rastro('#ff7a2f', 8, -26, 16, 38, -1.5, 0.6);
  const n = Math.hypot(t[0] - m[0], t[1] - m[1]), ux = (t[0] - m[0]) / n, uy = (t[1] - m[1]) / n;
  p.membro('couro', [[m[0] - ux * 4, m[1] - uy * 4], t], 1.4);
  p.poligono('ferro', [[t[0] - uy * 8 - ux * 4.5, t[1] + ux * 8 - uy * 4.5], [t[0] - uy * 8 + ux * 4.5, t[1] + ux * 8 + uy * 4.5], [t[0] + uy * 8 + ux * 4.5, t[1] - ux * 8 + uy * 4.5], [t[0] + uy * 8 - ux * 4.5, t[1] - ux * 8 - uy * 4.5]]);
  p.membro('fornalha', [[t[0] - uy * 6, t[1] + ux * 6], [t[0] + uy * 6, t[1] - ux * 6]], 1, false);
  p.membro('negro', [[12 + i, -35 + b], c, m], 3.8); p.bola('couro', m[0], m[1], 4.2, 3.8);
  if (a === 3) for (const [x, y] of [[42, -3], [45, -9], [38, -1], [28, -1], [22, -2], [44, -16]]) p.ponto(x % 2 ? '#ffd35a' : '#ff7a2f', x, y, 2, 2);
  if (a === 4) for (const [x, y] of [[43, -10], [46, -17], [37, -5], [26, -8]]) p.ponto('#ff7a2faa', x, y, 2, 2);
};

// ---------- placar da luta ----------
let mundial = null;                             // vem do servidor; null = nada acontecendo
const NACAO = { brasa: 'Brasa', pacto: 'Cinzas' };
const placarMundial = el('mundialPlacar'), vidaMundial = el('mundialVida'), textoMundial = el('mundialTexto');
const porcento = n => `${String(n).replace('.', ',')}%`;
function mostrarMundial() {
  let linhas = '';
  if (mundial && classe && !masmorra) {
    if (mundial.fase === 'aviso') linhas = `Forjador em\n${tempo(mundial.resta)}`;
    else if (mundial.fase === 'ativa') {
      linhas = `${mundial.teste ? 'Teste' : 'Forjador'} ${tempo(mundial.resta)}\nBrasa ${mundial.brasa}%\nCinzas ${mundial.pacto}%`;
      if (mapa) linhas += '\nEle está\nno Campo!';
    } else linhas = `${mundial.venceu ? 'Forjador\nderrotado!' : 'O Forjador\nescapou'}\nBrasa ${mundial.brasa}%\nCinzas ${mundial.pacto}%`;
  }
  placarMundial.hidden = !linhas;
  texto2(textoMundial, linhas);
  vidaMundial.hidden = !mundial || mundial.fase !== 'ativa';
  if (!vidaMundial.hidden) vidaMundial.style.setProperty('--vida', `${mundial.vida}%`);
  document.body.classList.toggle('em-mundial', !!linhas);
}

// ---------- chão da luta, minimapa e seta ----------
const lutaAqui = () => mundial && mundial.fase === 'ativa' && !mapa && !masmorra && classe;
const TREGUA = 420;                             // igual a ARENA.tregua, em src/mapa.js
const arvoresSemMundial = desenharArvores;
desenharArvores = (camX, camY) => {
  arvoresSemMundial(camX, camY);
  if (!lutaAqui()) return;
  ctx.save();                                   // dentro deste círculo as nações não lutam entre si
  ctx.strokeStyle = 'rgba(255, 211, 90, .35)'; ctx.lineWidth = 3; ctx.setLineDash([6, 14]);
  ctx.beginPath(); ctx.arc(CHAMA.x - camX, CHAMA.y - camY, TREGUA, 0, 7); ctx.stroke();
  const x = mundial.x - camX, y = mundial.y - camY + 28, pulso = 1 + Math.sin(performance.now() / 300) * 0.06;
  for (const [r, cor] of [[74, 'rgba(255, 122, 47, .13)'], [52, 'rgba(255, 154, 47, .18)'], [32, 'rgba(255, 226, 138, .2)']]) {
    ctx.fillStyle = cor; ctx.beginPath(); ctx.ellipse(x, y, r * pulso, r * 0.42 * pulso, 0, 0, 7); ctx.fill();      // brilho da fornalha no chão
  }
  ctx.restore();
};
const minimapaSemMundial = desenharMinimapa;
desenharMinimapa = () => {
  minimapaSemMundial();
  const mini = el('minimapa');
  if (mini.hidden || !lutaAqui()) return;
  const c = mini.getContext('2d'), k = 96 / (TAMANHO * BLOCO), x = mundial.x * k, y = mundial.y * k, t = performance.now() % 800 < 400 ? 6 : 4;
  c.fillStyle = '#000'; c.fillRect(x - t - 1, y - t - 1, t * 2 + 2, t * 2 + 2);
  c.fillStyle = '#ff3b2f'; c.fillRect(x - t + 1, y - t + 1, t * 2 - 2, t * 2 - 2);
};
const monstrosSemMundial = desenharMonstros;
desenharMonstros = () => {
  monstrosSemMundial();
  if (!lutaAqui()) return;
  const dx = mundial.x - heroi.x, dy = mundial.y - heroi.y, longe = Math.hypot(dx, dy);
  ctx.save();
  if (longe < 700) {                            // nome sobre a barra de vida
    const x = Math.round(tela.width / 2 + dx), y = Math.round(tela.height / 2 + dy) + 30 - ALTURA_CHEFE - 18;
    ctx.font = 'bold 13px serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = '#0b0609';
    ctx.strokeText('Forjador da Corrente', x, y); ctx.fillStyle = '#ffb35a'; ctx.fillText('Forjador da Corrente', x, y);
  }
  if (longe > 300) {                            // seta que mostra o caminho
    const a = Math.atan2(dy, dx);
    ctx.translate(tela.width / 2 + Math.cos(a) * 90, tela.height / 2 + Math.sin(a) * 90);
    ctx.rotate(a);
    ctx.fillStyle = '#ff3b2f'; ctx.strokeStyle = '#0b0609'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -11); ctx.lineTo(-8, 11); ctx.closePath(); ctx.stroke(); ctx.fill();
  }
  ctx.restore();
};

// ---------- aviso dos ataques dele: vermelho mais claro que o dos outros chefes ----------
const avisosSemMundial = desenharAvisosDeChefe;
desenharAvisosDeChefe = (camX, camY) => {
  const ele = monstros.find(m => m.tipo === 'forjador');
  if (!ele) return avisosSemMundial(camX, camY);
  const { perigos, mira } = ele;
  ele.perigos = ele.mira = null;            // os outros chefes continuam com o desenho de sempre
  avisosSemMundial(camX, camY);
  Object.assign(ele, { perigos, mira });
  const t = performance.now(), circulo = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke(); };
  ctx.save();
  ctx.lineWidth = 3;
  for (const p of perigos || []) {
    const x = p.x - camX, y = p.y - camY;
    ctx.strokeStyle = 'rgba(255, 150, 140, .85)';
    ctx.fillStyle = `rgba(255, 120, 110, ${0.1 + 0.04 * Math.sin(t / 110)})`;
    if (!p.empurra) { circulo(x, y, p.raio); continue; }
    ctx.strokeStyle = 'rgba(255, 215, 150, .9)';               // empurrão: ondas que se abrem, saindo do altar
    ctx.fillStyle = 'rgba(255, 200, 140, .07)';
    circulo(x, y, p.raio);
    ctx.fillStyle = 'transparent';
    for (let i = 0; i < 3; i++) circulo(x, y, p.raio * ((t / 700 + i / 3) % 1));
  }
  if (mira) {
    const x = mira.x - camX, y = mira.y - camY;
    ctx.strokeStyle = 'rgba(255, 150, 140, .9)'; ctx.fillStyle = 'transparent';
    ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(ele.x - camX, ele.y - camY); ctx.lineTo(x, y); ctx.stroke(); ctx.setLineDash([]);
    circulo(x, y, 17);
  }
  ctx.restore();
};
const efeitosSemMundial = desenharEfeitos;
desenharEfeitos = (camX, camY) => {                            // a onda do empurrão
  const agora = performance.now(), ondas = efeitos.filter(e => e.tipo === 'empurrao' && agora - e.inicio < 600);
  efeitos = efeitos.filter(e => e.tipo !== 'empurrao');
  efeitosSemMundial(camX, camY);
  efeitos.push(...ondas);
  for (const e of ondas) {
    const f = (agora - e.inicio) / 600;
    ctx.save();
    ctx.globalAlpha = 1 - f;
    for (const [cor, larg, atraso] of [['#ffe28a', 14, 0], ['#ff9a5a', 8, 0.12], ['#ffffff', 3, 0.24]]) {
      ctx.strokeStyle = cor; ctx.lineWidth = larg;
      ctx.beginPath(); ctx.arc(e.x - camX, e.y - camY, e.raio * 1.3 * Math.max(0, f - atraso), 0, 7); ctx.stroke();
    }
    ctx.restore();
  }
};

// ---------- janela do Menu ----------
const janelaMundial = el('janelaMundial');
cabecalho(janelaMundial, 'martelo', 'Chefe semanal', () => janelaMundial.hidden = true);
JANELAS.push(janelaMundial);
soUma.observe(janelaMundial, { attributes: true, attributeFilter: ['hidden'] });
comIcone(el('abrirMundial'), 'martelo');
el('abrirMundial').onclick = () => {
  janelaMundial.hidden = false;
  if (ws && ws.readyState === 1) ws.send(JSON.stringify({ mundial: true }));
};
function retratoDoForjador() {
  const g = el('retratoMundial').getContext('2d');
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, 176, 120);
  g.drawImage(quadroMonstro('forjador', 0), 10, 18, 60, 50, 28, 0, 144, 120);
}
retratoDoForjador();
function novo(tag, texto, classeCss) {          // textContent: nomes nunca viram código
  const e = document.createElement(tag);
  e.textContent = texto;
  if (classeCss) e.className = classeCss;
  return e;
}
function barraDasNacoes(brasa, pacto) {         // uma barra dividida entre as duas cores
  const barra = novo('div', '', 'disputa'), soma = brasa + pacto;
  barra.style.setProperty('--brasa', `${soma ? brasa / soma * 100 : 50}%`);
  barra.append(novo('b', `Brasa ${brasa}`), novo('b', `${pacto} Cinzas`));
  return barra;
}
function mostrarInfoMundial(i) {
  el('quandoMundial').textContent = `Toda semana: ${i.dia}, às ${i.hora}`;
  const lugar = el('ultimoMundial'), u = i.ultimo;
  lugar.textContent = '';
  if (!u) return lugar.append(novo('p', 'Ele ainda não apareceu. Prepare suas poções!'));
  lugar.append(novo('h4', u.venceu ? 'Última luta: derrotado!' : `Última luta: escapou com ${u.resto}% da vida`));
  lugar.append(barraDasNacoes(u.brasa, u.pacto));
  const lista = document.createElement('ol');
  for (const t of u.top) lista.append(novo('li', `${t.nome}: ${porcento(t.parte)}`, t.nacao));
  lugar.append(lista);
}

// ---------- ranking das nações (Menu → Ranking → Nações) ----------
const quadroNacoes = novo('div', '', 'nacoes');
quadroNacoes.hidden = true;
listaRanking.after(quadroNacoes);
const pedirRankingDeHerois = pedirRanking;
pedirRanking = filtro => {
  const nacoes = filtro === 'nacoes';
  listaRanking.hidden = nacoes;
  quadroNacoes.hidden = !nacoes;
  quadroNacoes.textContent = nacoes ? 'Carregando...' : '';
  pedirRankingDeHerois(filtro);
  if (nacoes) listaRanking.textContent = '';
};
const dataCurta = d => d.split('-').reverse().slice(0, 2).join('/');
function mostrarNacoes(n) {
  quadroNacoes.textContent = '';
  const { brasa, pacto } = n.pontos;
  quadroNacoes.append(novo('h4', `Semana de ${dataCurta(n.inicio)} a ${dataCurta(n.fim)}`), barraDasNacoes(brasa, pacto),
    novo('p', brasa === pacto ? 'Empate até agora' : `${brasa > pacto ? 'A Brasa está' : 'As Cinzas estão'} na frente por ${Math.abs(brasa - pacto)}`));
  const tabela = document.createElement('table');
  const nomes = { guerra: 'Guerra das 21h', mundial: 'Chefe semanal', missoes: 'Missões', ajuste: 'Ajuste' };
  for (const o of n.origens) {
    if (o.origem === 'ajuste' && !o.brasa && !o.pacto) continue;
    const linha = document.createElement('tr');
    linha.append(novo('td', o.brasa, 'brasa'), novo('td', nomes[o.origem]), novo('td', o.pacto, 'pacto'));
    tabela.append(linha);
  }
  quadroNacoes.append(tabela);
  if (n.campea && n.bonus) quadroNacoes.append(novo('p', `🏆 ${NACAO[n.campea]} venceu a semana passada: +${n.bonus}% de XP e ouro dos monstros`, 'campea'));
  if (n.anteriores.length) quadroNacoes.append(novo('h4', 'Semanas anteriores'));
  for (const a of n.anteriores) quadroNacoes.append(novo('div', `${dataCurta(a.inicio)}: ${a.brasa} × ${a.pacto} · ${a.campea ? NACAO[a.campea] : 'empate'}`, a.campea || ''));
  quadroNacoes.append(novo('small', `Como pontuar: missão diária ${n.valores.missao}, vencer a guerra ${n.valores.guerra} (empate ${n.valores.guerraEmpate}), chefe semanal ${n.valores.mundial} divididos pelo dano de cada nação.${n.bonus ? ` A campeã ganha +${n.bonus}% de XP e ouro na semana seguinte.` : ''}`));
}

const receberSemMundial = receber;
receber = m => {
  receberSemMundial(m);
  if (m.nacoes) mostrarNacoes(m.nacoes);
  if (m.infoMundial) mostrarInfoMundial(m.infoMundial);
  if (m.premioMundial) {
    const p = m.premioMundial;
    const partes = [`+${p.ouro} ouro`, `+${p.fragmentos} fragmentos`, p.xp && `+${p.xp} XP`, p.pocoes && `+${p.pocoes} ${p.pocoes === 1 ? 'poção' : 'poções'}`].filter(Boolean).join(', ');
    aviso = { texto: `⚒️ ${p.venceu ? 'Prêmio do Forjador' : 'O Forjador escapou. Prêmio menor'} (${p.lugar}º de ${p.total})\n${partes}${p.item ? `\n✨ ${p.item}${p.virou ? ' (mochila cheia: virou fragmentos)' : ''}` : ''}`, tempo: 12 };
    status.sinc = false;                        // não deixa o aviso de "pegou poção" cobrir o prêmio
  }
  if (m.mundial !== undefined) { mundial = m.mundial; mostrarMundial(); }
};
