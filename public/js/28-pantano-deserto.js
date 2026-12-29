// Pântano dos Afogados e Deserto de Vidro: monstros, cenário e ataques dos chefes
Object.assign(CORES, { G: '#8fbf5a', L: '#3f6b4a', V: '#d6f7f0', T: '#4fa7a8' });
for (const [nome, metade] of Object.entries({
  afogado: ['.....kkk', '....kLLL', '...kLLGG', '...kGkkG', '...kGkzG', '...kLGGG', '....kkGk', '..kkaLLL', '.kGkaaLa', '.kGkaLaa', '.kk.kaaL', '....kaaa', '....kLkk', '...kLLk.', '...kkkk.'],
  sapo: ['........', '..kkk...', '.kyykk..', '.kykyk..', '.kyyykkk', '..kkGGGG', '.kGGGGGG', 'kGGLGGGG', 'kGLLGkkk', 'kGGGkyyy', 'kkGGGkkk', 'kLkGGGaa', 'kLLkkGaa', 'kGGk.kkk', 'kkkk....'],
  hidra: ['kk.....kk', 'kGk...kGG', 'kyGk..kyG', 'kGGk..kGG', '.kwk...kw', '.kGLk..kG', '..kGLk.kL', '..kGLLkkL', '...kGLLLL', '..kGGGGGG', '.kGGaaaGG', 'kLGaaaaaa', 'kLGGaaaaa', 'kLLGGGGGG', '.kLLkkkGG', '.kkkk.kkk'],
  escorpiao: ['......kk', '.....kVV', '......kT', '......kT', 'kk....kT', 'kTk..kTT', 'kVTk.kTV', '.kTk.kkk', '..kTkTTT', '...kTTVT', '.kkkTVVT', 'k..kTTTT', '.kkkkTTV', 'k..kkkTT', '..k...kk'],
  miragem: ['.......k', '......kV', '.....kVV', '....kVTV', '....kTkk', '....kTkw', '.....kTT', '...kkVTV', '..kVTVVT', '.kVk.kVT', '.kk..kTV', '.....kTk', '....kTk.', '.....k..', '...k....'],
  colosso: ['.......kk', 'k.....kVV', 'kk....kVT', 'kVk..kkkk', 'kTVkkTTTT', '.kTTkTkyk', '..kkTTkkT', '.kTTkkTTT', 'kTVTTkVVT', 'kTTTkTVVV', 'kVkkkTTVV', 'kTk..kTTT', 'kkk..kkkk', '....kTTk.', '....kTVTk', '....kkkkk']
})) IMAGENS[nome] = desenharLinhas(espelhado(metade));

IMAGENS.toco = telaPequena(16, 14, r => {       // tronco apodrecido
  r('#152019', 1, 11, 15, 2);
  r.bloco(4, 4, 8, 8, 'b'); r('m', 5, 5, 2, 6); r.bloco(3, 11, 3, 2, 'b'); r.bloco(10, 11, 3, 2, 'b');
  r.bloco(4, 2, 8, 3, 'm'); r('b', 6, 3, 4, 1); r('G', 3, 7, 2, 3); r('G', 10, 3, 3, 1);
});
IMAGENS.junco = telaPequena(10, 7, r => { r('#152019', 1, 6, 8, 1); for (const x of [2, 5, 7]) { r('L', x, 1, 1, 5); r('b', x, 0, 1, 2); } r('G', 3, 3, 1, 3); });
IMAGENS.salgueiro = telaPequena(26, 32, r => {
  r('#152019', 5, 29, 17, 2);
  r.bloco(11, 14, 4, 16, 'b'); r('m', 12, 15, 1, 14);
  r.bola('k', 13, 10, 10); r.bola('L', 13, 10, 9); r.bola('a', 11, 8, 5);
  for (const [x, alto] of [[4, 11], [7, 15], [18, 14], [21, 10], [10, 8], [16, 9]]) { r('L', x, 11, 2, alto); r('a', x, 11, 1, alto - 3); }
});
IMAGENS.cristal = telaPequena(16, 16, r => {    // estilhaços de vidro
  r('#4c3f2c', 1, 13, 15, 2);
  for (const [x, topo, larg] of [[3, 6, 3], [7, 2, 4], [11, 8, 3]]) { r.bloco(x, topo, larg, 14 - topo, 'T'); r('V', x, topo + 1, 1, 11 - topo); r('w', x + 1, topo, 1, 2); }
});
IMAGENS.cacos = telaPequena(10, 7, r => { r('#5d4d35', 1, 5, 8, 1); r('V', 2, 3, 2, 2); r('T', 5, 4, 3, 1); r('w', 7, 2, 1, 1); });
IMAGENS.cacto_vidro = telaPequena(26, 32, r => {
  r('#4c3f2c', 5, 29, 17, 2);
  r.bloco(11, 6, 5, 24, 'T'); r.bloco(5, 12, 4, 9, 'T'); r.bloco(8, 18, 4, 3, 'T'); r.bloco(18, 9, 4, 9, 'T'); r.bloco(15, 15, 4, 3, 'T');
  r('V', 12, 7, 1, 21); r('V', 6, 13, 1, 6); r('V', 19, 10, 1, 6); r('w', 12, 8, 1, 3); r('w', 6, 13, 1, 2);
});

const moedasSemAr = desenharMoedas;
desenharMoedas = (camX, camY) => {
  moedasSemAr(camX, camY);
  const chave = (DADOS.MAPAS[mapa] || {}).chave;
  if (masmorra || (chave !== 'pantano' && chave !== 'deserto')) return;
  const t = performance.now() / 1000, l = tela.width + 40, a = tela.height + 40;
  for (let i = 0; i < 40; i++) {
    if (chave === 'pantano') {                  // vaga-lumes
      const x = (((i * 137 + Math.sin(t * 0.7 + i) * 30 - camX) % l) + l) % l - 20;
      const y = (((i * 89 + Math.cos(t * 0.9 + i * 2) * 24 - camY) % a) + a) % a - 20;
      if (Math.sin(t * 2 + i * 3) > -0.3) caixa('rgba(190, 255, 110, .7)', Math.round(x), Math.round(y), 3, 3);
    } else {                                    // areia levada pelo vento
      const x = (((i * 137 + t * (90 + i % 5 * 20) - camX) % l) + l) % l - 20;
      const y = (((i * 89 + Math.sin(t + i) * 8 - camY) % a) + a) % a - 20;
      caixa('rgba(255, 236, 190, .45)', Math.round(x), Math.round(y), 9, 2);
    }
  }
};

const efeitosSemPantano = desenharEfeitos;
desenharEfeitos = (camX, camY) => {
  const agora = performance.now();
  const meus = efeitos.filter(e => ['veneno', 'cuspe', 'cacos', 'espelho'].includes(e.tipo) && agora - e.inicio < 600);
  efeitos = efeitos.filter(e => !['veneno', 'cuspe', 'cacos', 'espelho'].includes(e.tipo));
  efeitosSemPantano(camX, camY);
  efeitos.push(...meus);
  for (const e of meus) {
    const f = (agora - e.inicio) / 600, x = e.x - camX, y = e.y - camY;
    ctx.save();
    ctx.globalAlpha = 1 - f;
    if (e.tipo === 'veneno') {                  // poça borbulhando
      ctx.fillStyle = 'rgba(120, 200, 60, .45)';
      ctx.beginPath(); ctx.arc(x, y, e.raio, 0, 7); ctx.fill();
      for (let i = 0; i < 14; i++) caixa(i % 3 ? '#8fbf5a' : '#d8ff8a', x + Math.cos(i * 2.4) * e.raio * ((i % 5) / 5), y + Math.sin(i * 2.4) * e.raio * ((i % 5) / 5) - f * 45, 7, 7);
    } else if (e.tipo === 'cacos') {            // lascas de vidro caindo
      ctx.strokeStyle = '#d6f7f0'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, e.raio * (0.4 + f * 0.6), 0, 7); ctx.stroke();
      for (let i = 0; i < 14; i++) caixa(i % 3 ? '#4fa7a8' : '#ffffff', x + Math.cos(i * 2.4) * e.raio * ((i % 5) / 5), y + Math.sin(i * 2.4) * e.raio * ((i % 5) / 5) - 70 * Math.max(0, 1 - f * 2.5), 4, 14);
    } else if (e.tipo === 'cuspe') {
      const v = Math.min(1, f * 2.7);
      ctx.fillStyle = '#8fbf5a';
      ctx.beginPath(); ctx.arc(e.x0 + (e.x - e.x0) * v - camX, e.y0 + (e.y - e.y0) * v - camY, v < 1 ? 10 : 16 + f * 30, 0, 7); ctx.fill();
    } else {                                    // feixe de sol refletido
      for (const [cor, larg] of [['#4fa7a8', 13], ['#d6f7f0', 6], ['#ffffff', 2]]) {
        ctx.strokeStyle = cor; ctx.lineWidth = larg;
        ctx.beginPath(); ctx.moveTo(e.x0 - camX, e.y0 - camY); ctx.lineTo(x, y); ctx.stroke();
      }
    }
    ctx.restore();
  }
};
