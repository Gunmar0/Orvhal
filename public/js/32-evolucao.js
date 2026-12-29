// habilidades evoluídas: estrela no botão, aviso ao evoluir e efeitos maiores
let nivelVisto = 0;
const habilidadesSemEvolucao = atualizarHabilidades;
atualizarHabilidades = () => {
  habilidadesSemEvolucao();
  const lista = classe && DADOS.EVOLUCOES[classe];
  botoesHabilidade.forEach((b, n) => {
    const e = lista && lista[n];
    b.classList.toggle('evoluida', !!e && status.nivel >= e.nivel);
    b.title = e && status.nivel >= e.nivel ? `${e.nome}: ${e.texto}` : '';
  });
  // avisa só quando o nível sobe durante o jogo (ao entrar, o nível salta de uma vez)
  if (lista && status.nivel === nivelVisto + 1) {
    const novas = lista.filter(e => e.nivel === status.nivel);
    if (novas.length) aviso = { texto: novas.map(e => `★ ${e.nome}: ${e.texto}`).join('\n'), tempo: 8 };
  }
  nivelVisto = lista ? status.nivel : 0;
};

const efeitosSemEvolucao = desenharEfeitos;
desenharEfeitos = (camX, camY) => {
  efeitosSemEvolucao(camX, camY);
  const agora = performance.now();
  for (const e of efeitos) {
    if (!e.evo || agora - e.inicio >= 600) continue;
    const f = (agora - e.inicio) / 600, x = e.x - camX, y = e.y - camY;
    const anel = (raio, cor, larg, cy = y) => { ctx.strokeStyle = cor; ctx.lineWidth = larg; ctx.beginPath(); ctx.arc(x, cy, raio, 0, 7); ctx.stroke(); };
    const lascas = (quantas, raio, cores, alto) => {
      for (let i = 0; i < quantas; i++) {
        const a = i * 2 * Math.PI / quantas + f * 2;
        caixa(cores[i % cores.length], Math.round(x + Math.cos(a) * raio) - 3, Math.round(y + Math.sin(a) * raio) - alto, 6, alto);
      }
    };
    ctx.save();
    ctx.globalAlpha = 1 - f;
    if (e.tipo === 'giro') { anel(70 + f * 70, '#ff7a2f', 7); lascas(10, 80 + f * 55, ['#ffd35a', '#ffffff'], 14); }
    else if (e.tipo === 'fogo') { if (f > 0.4) { anel(140 * f, '#ff7a2f', 8); lascas(14, 140 * f, ['#ffd35a', '#ff7a2f'], 16); } }
    else if (e.tipo === 'escudo') { anel(42, '#ffd35a', 4, y - 6); anel(48 + f * 20, '#6fd3ff', 3, y - 6); }
    else if (e.tipo === 'tremor') { anel(f * 160, '#ffd35a', 6); lascas(16, f * 150, ['#c9975a', '#85737f'], 20); }
    else if (e.tipo === 'gelo') { anel(60 + Math.min(1, f * 2) * 130, '#e8fbff', 5); lascas(20, 60 + Math.min(1, f * 2) * 130, ['#8fd8ff', '#ffffff'], 22); }
    else if (e.tipo === 'furia') { anel(34 + f * 40, '#ffd35a', 5, y - 6); lascas(8, 30 + f * 20, ['#ff4a3a'], 18); }
    else if (e.tipo === 'meteoro') { if (f > 0.5) { anel(180 * f, '#ffd35a', 9); lascas(20, 180 * f, ['#ff5a2f', '#ffd35a'], 24); } }
    else if (e.tipo === 'cura') { anel(24 + f * 40, '#d8ff8a', 5, y - 6); }
    ctx.restore();
  }
};
