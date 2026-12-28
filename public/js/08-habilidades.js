// habilidades
// ---------- habilidades ----------
const HABILIDADES = {
  guerreiro: [{ nome: '🌀\nGiro', nivel: 2 }, { nome: '🛡️\nEscudo', nivel: 5 }, { nome: '💥\nTremor', nivel: 8 }, { nome: '😡\nFúria', nivel: 12 }],
  mago: [{ nome: '🔥\nFogo', nivel: 2 }, { nome: '✨\nCura', nivel: 5 }, { nome: '❄️\nGelo', nivel: 8 }, { nome: '☄️\nMeteoro', nivel: 12 }]
};
const recargas = {};          // quando cada habilidade volta a ficar pronta
let efeitos = [];
const botoesHabilidade = [...document.querySelectorAll('.habilidade')];
function usarHabilidade(n) {
  const h = classe && HABILIDADES[classe][n];
  if (!h) { aviso = { texto: 'Habilidade em breve', tempo: 2 }; return; }
  if (status.nivel < h.nivel) { aviso = { texto: `Libera no nível ${h.nivel}`, tempo: 2 }; return; }
  if (classe === 'mago' && n === 1 && status.vida >= 100 && !(typeof grupo === 'object' && grupo)) { aviso = { texto: 'Sua vida está cheia', tempo: 2 }; return; }
  if (ws && ws.readyState === 1) ws.send(JSON.stringify({ habilidade: n }));
}
botoesHabilidade.forEach((b, n) => b.onclick = () => usarHabilidade(n));
addEventListener('keydown', e => {          // no PC: teclas 1 a 4
  if (e.target.tagName !== 'INPUT' && !e.repeat && ['1', '2', '3', '4'].includes(e.key)) usarHabilidade(Number(e.key) - 1);
});
function atualizarHabilidades() {
  botoesHabilidade.forEach((b, n) => {
    const h = classe && HABILIDADES[classe][n];
    let rotulo = '🔒', pronta = false;
    if (h && status.nivel < h.nivel) rotulo = `🔒\nNv ${h.nivel}`;
    else if (h) {
      const falta = Math.ceil(((recargas[classe + n] || 0) - performance.now()) / 1000);
      pronta = falta <= 0;
      rotulo = pronta ? h.nome : `${falta}s`;
    }
    if (b.textContent !== rotulo) b.textContent = rotulo;
    b.classList.toggle('pronta', pronta);
  });
}
function desenharEfeitos(camX, camY) {
  const agora = performance.now();
  efeitos = efeitos.filter(e => agora - e.inicio < 600);
  for (const e of efeitos) {
    const f = (agora - e.inicio) / 600, x = e.x - camX, y = e.y - camY;
    ctx.save();
    ctx.globalAlpha = 1 - f;
    ctx.lineWidth = 5;
    if (e.tipo === 'giro') {                     // lâminas girando
      for (let i = 0; i < 4; i++) {
        const a = f * 9 + i * Math.PI / 2;
        sprite('arma', x + Math.cos(a) * 70, y + Math.sin(a) * 70);
      }
      ctx.strokeStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(x, y, 40 + f * 60, 0, 7); ctx.stroke();
    } else if (e.tipo === 'fogo') {              // bola voa e explode
      const voo = Math.min(1, f * 2.5);
      const bx = e.x0 + (e.x - e.x0) * voo - camX, by = e.y0 + (e.y - e.y0) * voo - camY;
      ctx.fillStyle = '#ff7a2f';
      ctx.beginPath(); ctx.arc(bx, by, voo < 1 ? 11 : 20 + f * 70, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd35a';
      ctx.beginPath(); ctx.arc(bx, by, voo < 1 ? 5 : 10 + f * 35, 0, 7); ctx.fill();
    } else if (e.tipo === 'escudo') {
      ctx.strokeStyle = '#6fd3ff';
      ctx.beginPath(); ctx.arc(x, y - 6, 34, 0, 7); ctx.stroke();
    } else if (e.tipo === 'tremor') {            // ondas no chão
      ctx.strokeStyle = '#c9975a';
      for (const r of [f * 110, f * 70]) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); }
    } else if (e.tipo === 'gelo') {              // estacas brotam do chão em volta
      const raio = 30 + Math.min(1, f * 2) * 100;
      ctx.globalAlpha = Math.min(1, (1 - f) * 2);
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6, px = Math.round(x + Math.cos(a) * raio), py = Math.round(y + 14 + Math.sin(a) * raio * 0.75);
        const alto = i % 2 ? 24 : 36;
        for (const [cor, meia, h] of [['#24567a', 9, alto + 3], ['#8fd8ff', 6, alto], ['#e8fbff', 2, alto - 6]]) {
          ctx.fillStyle = cor;
          ctx.beginPath(); ctx.moveTo(px - meia, py); ctx.lineTo(px, py - h); ctx.lineTo(px + meia, py); ctx.fill();
        }
      }
    } else if (e.tipo === 'furia') {             // aura vermelha
      ctx.strokeStyle = '#ff4a3a';
      ctx.beginPath(); ctx.arc(x, y - 6, 22 + f * 24, 0, 7); ctx.stroke();
    } else if (e.tipo === 'meteoro') {           // cai do céu e explode
      const queda = Math.min(1, f * 2), my = y - (1 - queda) * 220;
      ctx.fillStyle = '#ff5a2f';
      ctx.beginPath(); ctx.arc(x, my, queda < 1 ? 20 : 30 + f * 100, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd35a';
      ctx.beginPath(); ctx.arc(x, my, queda < 1 ? 9 : 15 + f * 55, 0, 7); ctx.fill();
    } else {                                     // cura: cruzes subindo
      for (let i = -1; i <= 1; i++) {
        const cx = x + i * 18, cy = y - f * 45 - Math.abs(i) * 8;
        caixa('#7be07b', cx - 2, cy - 7, 4, 14);
        caixa('#7be07b', cx - 7, cy - 2, 14, 4);
      }
    }
    ctx.restore();
  }
}
