// portal, mercador e moedas
// ---------- viagem entre os mapas ----------
let mapa = 0;
// ---------- portal e loja ----------
let ermoAberto = false, cidadelaAberta = false;
let portalAberto = false, ultimaViagem = 0, moedas = [];
const loja = document.getElementById('loja');
const abrirLoja = document.getElementById('abrirLoja');
const enviarServidor = dados => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(dados)); };
const portalLiberado = () => portalAberto && status.nivel >= 3;
const ermoLiberado = () => ermoAberto && status.nivel >= 8;
const cidadelaLiberada = () => cidadelaAberta && status.nivel >= 15;
// quem atende na base (mesmos lugares do servidor, src/mapa.js)
const MERCADOR = { dx: -90, nome: 'Mercador' }, FERREIRO = { dx: 90, nome: 'Ferreiro' };
function portaisDaBase() {          // azul = próximo mapa, amarelo = mapa anterior, cinza = fechado
  const lista = [];
  if (mapa > 0) lista.push({ dx: -80, destino: mapa - 1, aberto: true, cor: '255, 211, 90', nome: ['Campo', 'Criptas', 'Ermo Gelado'][mapa - 1] });
  const falta = (...itens) => itens.filter(Boolean).join(' e ');
  const proximo = mapa === 0 ? { destino: 1, nome: 'Criptas', aberto: portalLiberado(),
      falta: `Falta: ${falta(status.nivel < 3 && 'nível 3', !portalAberto && '10 Cinzentos e o chefe (missões)')}` }
    : mapa === 1 ? { destino: 2, nome: 'Ermo Gelado', aberto: ermoLiberado(),
      falta: `Falta: ${falta(status.nivel < 8 && 'nível 8', !ermoAberto && '8 Esqueletos e 8 Espectros (missões)')}` }
    : mapa === 2 ? { destino: 3, nome: 'Cidadela', aberto: cidadelaLiberada(),
      falta: `Falta: ${falta(status.nivel < 15 && 'nível 15', !cidadelaAberta && '8 Lobos e 6 Golems (missões)')}` }
    : { destino: null, nome: 'Em breve', aberto: false, falta: 'O próximo mapa ainda não existe' };
  lista.push({ ...proximo, dx: mapa ? 80 : 0, cor: proximo.aberto ? '111, 211, 255' : '130, 120, 130' });
  return lista;
}
const pertoDe = (dy, raio, dx = 0) => {
  const b = BASES[nacao];
  return !!(online && classe && b && Math.hypot(heroi.x - (b.x + dx), heroi.y - (b.y + dy)) < raio);
};
let atendente = MERCADOR;
function atualizarLoja() {
  const { ouro = 0, pocoes = 0, arma = 0, armadura = 0 } = status;
  document.getElementById('saldo').textContent = `${atendente.nome} | Seu ouro: ${ouro}`;
  loja.querySelectorAll('button[data-item], button[data-forjar]').forEach(b =>     // cada um vende o seu
    b.hidden = (b.dataset.item === 'pocao') !== (atendente === MERCADOR));
  const ofertas = {
    pocao: ['Poção', pocoes < 5 ? 25 : null],
    arma: [`Afiar arma (+${arma + 1})`, arma < 10 ? 80 * (arma + 1) : null],
    armadura: [`Armadura (+${armadura + 1})`, armadura < 5 ? 100 * (armadura + 1) : null]
  };
  loja.querySelectorAll('button[data-item]').forEach(b => {
    const [nome, preco] = ofertas[b.dataset.item];
    const texto = preco === null ? `${nome.split(' (')[0]}: no máximo` : `${nome}: ${preco} ouro`;
    if (b.textContent !== texto) b.textContent = texto;
    b.disabled = preco === null || ouro < preco;
  });
}
loja.querySelectorAll('button[data-item]').forEach(b => b.onclick = () => enviarServidor({ comprar: b.dataset.item }));
document.getElementById('fecharLoja').onclick = () => loja.hidden = true;
abrirLoja.onclick = () => { loja.hidden = !loja.hidden; atualizarLoja(); };
setInterval(() => {
  const perto = [MERCADOR, FERREIRO].find(n => pertoDe(80, 60, n.dx));
  abrirLoja.hidden = !perto;
  if (!perto) loja.hidden = true;
  else {
    if (perto !== atendente) loja.hidden = true;
    atendente = perto;
    if (abrirLoja.textContent !== perto.nome) abrirLoja.textContent = perto.nome;
    atualizarLoja();
  }
  if (!online || !classe || masmorra || Date.now() - ultimaViagem <= 2000) return;
  const portal = portaisDaBase().find(p => pertoDe(-80, 28, p.dx));      // entrou num portal
  if (!portal) return;
  ultimaViagem = Date.now();
  if (portal.aberto) enviarServidor({ viajar: portal.destino });
  else aviso = { texto: `Portal fechado. ${portal.falta}`, tempo: 4 };
}, 100);

function desenharBase(b, camX, camY) {        // base da nação: portais, mercador e ferreiro
  const t = performance.now() / 1000;
  const lado = b === BASES.brasa ? 'brasa' : 'pacto';
  const chama = (lado === 'brasa' ? 'fogo' : 'cinza') + (Math.floor(t * 6) % 2 + 1);
  for (const dx of [-148, 148]) {
    sprite('estandarte_' + lado, b.x + dx - camX, b.y - camY + 30);
    sprite(chama, b.x + dx - camX, b.y - camY + 130);
  }
  for (const p of portaisDaBase()) desenharPortal(b.x + p.dx - camX, b.y - 80 - camY, p, t);
  for (const [npc, desenho] of [[MERCADOR, 'mercador'], [FERREIRO, 'ferreiro']]) {
    const x = b.x + npc.dx - camX, y = b.y + 80 - camY;
    sprite(desenho, x, y + Math.round(Math.sin(t * 2 + npc.dx)));
    ctx.font = '13px serif';
    ctx.fillStyle = '#ffd35a';
    ctx.fillText(npc.nome, x - ctx.measureText(npc.nome).width / 2, y + 40);
  }
}
function desenharPortal(x, y, { cor, aberto, nome }, t) {
  ctx.fillStyle = `rgba(${cor}, ${0.25 + 0.1 * Math.sin(t * 3)})`;
  ctx.beginPath();
  ctx.ellipse(x, y, 22, 30, 0, 0, 7);
  ctx.fill();
  ctx.strokeStyle = `rgb(${cor})`;
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {                // arcos em espiral (parados se fechado)
    const giro = aberto ? t * (2 + i) + i : i * 2;
    ctx.beginPath();
    ctx.ellipse(x, y, 22 - i * 6, 30 - i * 8, 0, giro, giro + 4);
    ctx.stroke();
  }
  ctx.fillStyle = `rgb(${cor})`;
  if (aberto) for (let i = 0; i < 6; i++) {    // faíscas subindo
    const f = (t * 0.7 + i / 6) % 1;
    ctx.fillRect(x + Math.sin(i * 2.4 + t) * 20, y + 28 - f * 60, 3, 3);
  }
  ctx.font = '13px serif';
  if (!aberto) ctx.fillStyle = '#c4bac4';
  ctx.fillText(nome, x - ctx.measureText(nome).width / 2, y - 84);
}
function desenharMoedas(camX, camY) {
  const agora = performance.now();
  moedas = moedas.filter(m => agora - m.inicio < 1100);
  for (const m of moedas) {
    const f = (agora - m.inicio) / 1100;
    for (let i = -2; i <= 2; i++) {            // moedas saltando e caindo
      const x = m.x - camX + i * 22 * f, y = m.y - camY - Math.sin(Math.min(1, f * 1.4) * Math.PI) * (30 + Math.abs(i) * 6);
      sprite('moeda', x, y, 2);
    }
    ctx.fillStyle = '#ffd35a';
    ctx.font = '15px serif';
    ctx.fillText(`+${m.valor} ouro`, m.x - camX - 24, m.y - camY - 44 - f * 20);
  }
}
