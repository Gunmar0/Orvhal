// no PC: Enter abre o chat (e envia a mensagem); Esc fecha o chat ou a janela aberta
addEventListener('keydown', e => {
  if (!classe || e.isComposing) return;                 // só dentro do jogo
  if (e.key === 'Escape') {
    const abertas = [...JANELAS, janelaFala, janelaConvite].filter(j => !j.hidden);
    if (!abertas.length && el('tutorial').hidden && document.activeElement !== campo) escolherAlvo(null);     // sem janela aberta, Esc desmarca o alvo
    abertas.forEach(j => j.hidden = true);
    if (!el('tutorial').hidden) el('tutorialPular').click();
    if (document.activeElement) document.activeElement.blur();   // volta a controlar o herói
    e.preventDefault();
    return;
  }
  if (e.key !== 'Enter' || e.target.tagName === 'INPUT' || !el('tutorial').hidden) return;
  e.preventDefault();                                   // Enter não "clica" no último botão usado
  if (e.repeat) return;
  if (canal === 'privado' && !privadoCom) canal = 'global';
  if (janelaChat.hidden) botaoChat.onclick(); else desenharChat();
  for (const tecla in teclas) teclas[tecla] = false;    // o herói para enquanto você escreve
  campo.focus();
});
