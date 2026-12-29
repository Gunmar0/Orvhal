// portal, mercador e moedas
// ---------- viagem entre os mapas ----------
let mapa = 0;
// ---------- portal e loja ----------
let ermoAberto = false;
let portalAberto = false, ultimaViagem = 0, moedas = [];
const loja = document.getElementById('loja');
const abrirLoja = document.getElementById('abrirLoja');
const enviarServidor = dados => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(dados)); };
const portalLiberado = () => mapa > 0 || (portalAberto && status.nivel >= 3);
const ermoLiberado = () => ermoAberto && status.nivel >= 8;
const geloDx = () => nacao === 'pacto' ? -120 : 120;       // mesmo lugar do servidor (src/mapa.js)
const pertoDe = (dy, raio) => {
  const b = BASES[nacao];
  return !!(online && classe && b && Math.hypot(heroi.x - b.x, heroi.y - (b.y + dy)) < raio);
};
function atualizarLoja() {
  const { ouro = 0, pocoes = 0, arma = 0, armadura = 0 } = status;
  document.getElementById('saldo').textContent = `Mercador | Seu ouro: ${ouro}`;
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
  const noMercador = pertoDe(80, 60);
  abrirLoja.hidden = !noMercador;
  if (!noMercador) loja.hidden = true;
  else atualizarLoja();
  if (pertoDe(-80, 28) && Date.now() - ultimaViagem > 2000) {   // entrou no portal
    ultimaViagem = Date.now();
    if (portalLiberado()) enviarServidor({ viajar: mapa === 0 || mapa === 2 ? 1 : 0 });
    else {
      const falta = [status.nivel < 3 && 'nível 3', !portalAberto && '10 Cinzentos e o chefe (missões)'].filter(Boolean).join(' e ');
      aviso = { texto: `Portal fechado. Falta: ${falta}`, tempo: 4 };
    }
  }
  const b = BASES[nacao];
  if (mapa === 1 && b && online && classe &&
      Math.hypot(heroi.x - b.x - geloDx(), heroi.y - b.y) < 28 && Date.now() - ultimaViagem > 2000) {   // portal do gelo
    ultimaViagem = Date.now();
    if (ermoLiberado()) enviarServidor({ viajar: 2 });
    else {
      const falta = [status.nivel < 8 && 'nível 8', !ermoAberto && '8 Esqueletos e 8 Espectros (missões)'].filter(Boolean).join(' e ');
      aviso = { texto: `Portal do gelo fechado. Falta: ${falta}`, tempo: 4 };
    }
  }
}, 100);

function desenharBase(b, camX, camY) {        // base da nação: portal e mercador
  const x = b.x - camX, y = b.y - 80 - camY, t = performance.now() / 1000;
  const lado = b === BASES.brasa ? 'brasa' : 'pacto';
  const chama = (lado === 'brasa' ? 'fogo' : 'cinza') + (Math.floor(t * 6) % 2 + 1);
  for (const dx of [-78, 78]) {
    sprite('estandarte_' + lado, x + dx, b.y - camY - 38);
    sprite(chama, x + dx, b.y - camY + 40);
  }
  sprite('barraca', x, b.y - camY + 66);
  sprite('arco', x, y);
  const cor = portalLiberado() ? '111, 211, 255' : '130, 120, 130';
  ctx.fillStyle = `rgba(${cor}, ${0.25 + 0.1 * Math.sin(t * 3)})`;
  ctx.beginPath();
  ctx.ellipse(x, y, 22, 30, 0, 0, 7);
  ctx.fill();
  ctx.strokeStyle = `rgb(${cor})`;
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {                // arcos em espiral
    ctx.beginPath();
    ctx.ellipse(x, y, 22 - i * 6, 30 - i * 8, 0, t * (2 + i) + i, t * (2 + i) + i + 4);
    ctx.stroke();
  }
  ctx.fillStyle = `rgb(${cor})`;
  for (let i = 0; i < 6; i++) {                // faíscas subindo
    const f = (t * 0.7 + i / 6) % 1;
    ctx.fillRect(x + Math.sin(i * 2.4 + t) * 20, y + 28 - f * 60, 3, 3);
  }
  sprite('mercador', b.x - camX, b.y + 80 - camY + Math.round(Math.sin(t * 2)));
  ctx.font = '13px serif';
  ctx.fillStyle = '#ffd35a';
  ctx.fillText('Mercador', b.x - camX - 25, b.y + 80 - camY + 40);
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
