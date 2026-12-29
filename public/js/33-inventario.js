// janelas Equipamentos (o que está em uso) e Mochila (o que está guardado), forja e desmonte no Ferreiro
let mochila = [], materiais = {};
const NOME_PECA = { arma: 'Arma', armadura: 'Armadura', elmo: 'Elmo', amuleto: 'Amuleto' };
const janelaDesmontar = el('janelaDesmontar');
janelaDesmontar.classList.add('janela');
cabecalho(janelaDesmontar, 'armadura', 'Desmontar', () => janelaDesmontar.hidden = true);
JANELAS.push(janelaDesmontar);
soUma.observe(janelaDesmontar, { attributes: true, attributeFilter: ['hidden'] });

const nomeDoItem = i => DADOS.nomeItem(classe, i.peca, i.grau, i.conj);
const COR_CONJUNTO = '#7be07b';
function botaoItem(titulo, detalhe, grau, aoTocar, conj) {
  const b = document.createElement('button'), t = document.createElement('b'), d = document.createElement('small');
  b.className = 'item';
  t.textContent = titulo;
  d.textContent = detalhe;
  t.style.color = conj ? COR_CONJUNTO : CORES_RARAS[grau];
  b.append(t, d);
  if (aoTocar) b.onclick = aoTocar; else b.disabled = true;
  return b;
}
function titulo(texto) { const h = document.createElement('h4'); h.textContent = texto; return h; }
const ordenados = () => mochila.filter(i => !i.eq).sort((a, b) => b.grau - a.grau || DADOS.PECAS.indexOf(a.peca) - DADOS.PECAS.indexOf(b.peca));

function desenharItens() {
  const lista = el('listaItens'), chave = `${classe}|${JSON.stringify(mochila)}`;
  if (lista.dataset.chave === chave) return;
  lista.dataset.chave = chave;
  lista.textContent = '';
  lista.append(titulo('Em uso'));
  for (const peca of DADOS.PECAS) {
    const item = mochila.find(i => i.eq && i.peca === peca);
    lista.append(item
      ? botaoItem(nomeDoItem(item), DADOS.TEXTO_BONUS[peca][item.grau], item.grau, () => enviarServidor({ desequipar: peca }), item.conj)
      : botaoItem(`${NOME_PECA[peca]}: vazio`, 'nenhum bônus', 0));
  }
  lista.append(titulo('Conjuntos'));
  for (const [chave, c] of Object.entries(DADOS.CONJUNTOS)) {
    const usadas = mochila.filter(i => i.eq && i.conj === chave).length, tem = new Set(mochila.filter(i => i.conj === chave).map(i => i.peca)).size;
    const linha = document.createElement('div');
    linha.className = 'conjunto';
    linha.textContent = `Conjunto ${c.nome}: ${tem}/4 peças, ${usadas} equipadas\n${usadas >= 2 ? '✔' : '•'} 2 peças: ${c.texto[0]}\n${usadas >= 4 ? '✔' : '•'} 4 peças: ${c.texto[1]}`;
    if (usadas >= 2) linha.style.color = COR_CONJUNTO;
    lista.append(linha);
  }
}

function desenharMochila() {
  const lista = el('listaMochila'), chave = `${classe}|${JSON.stringify(mochila)}|${status.fragmentos}|${status.pocoes}|${JSON.stringify(materiais)}`;
  if (lista.dataset.chave === chave) return;
  lista.dataset.chave = chave;
  lista.textContent = '';
  const guardados = ordenados();
  lista.append(titulo(`Itens guardados ${guardados.length}/${DADOS.MOCHILA}`));
  if (!guardados.length) lista.append(botaoItem('Nenhum item guardado', 'o que você não estiver usando aparece aqui', 0));
  for (const item of guardados)
    lista.append(botaoItem(nomeDoItem(item), `${DADOS.TEXTO_BONUS[item.peca][item.grau]} · equipar`, item.grau, () => enviarServidor({ equipar: item.id }), item.conj));
  lista.append(titulo('Materiais de monstros'));
  if (!pilhas().length) lista.append(botaoItem('Nenhum material ainda', 'derrote monstros para juntar', 0));
  for (const [tipo, n] of pilhas())
    lista.append(botaoItem(`${DADOS.MATERIAIS[tipo]} × ${n}`, `material ${DADOS.FAIXAS[DADOS.faixaDe(tipo)].nome} · forja`, 0));
  lista.append(titulo('Recursos'));
  lista.append(botaoItem(`Fragmentos: ${status.fragmentos || 0}`, 'usados na forja do Ferreiro', 0));
  lista.append(botaoItem(`Poções: ${status.pocoes || 0}`, 'usadas pelo botão Poção', 0));
}
const janelaMochila = el('janelaMochila');
cabecalho(janelaMochila, 'mochila', 'Mochila', () => janelaMochila.hidden = true);
JANELAS.push(janelaMochila);
soUma.observe(janelaMochila, { attributes: true, attributeFilter: ['hidden'] });
comIcone(el('abrirMochila'), 'mochila');
el('abrirMochila').onclick = () => { desenharMochila(); janelaMochila.hidden = false; };

let confirmando = null;                 // desmontar pede dois toques, para não destruir sem querer
function desenharDesmontar() {
  const lista = el('listaDesmontar'), chave = `${classe}|${JSON.stringify(mochila)}|${status.ouro}|${confirmando}`;
  if (lista.dataset.chave === chave) return;
  lista.dataset.chave = chave;
  lista.textContent = '';
  lista.append(titulo(`Seu ouro: ${status.ouro || 0}`));
  const guardados = ordenados();
  if (!guardados.length) lista.append(titulo('Nada na mochila para desmontar'));
  for (const item of guardados) {
    const taxa = DADOS.TAXA_DESMONTE[item.grau], ganho = DADOS.FRAGMENTOS_DESMONTE[item.grau];
    const certeza = confirmando === item.id, pode = (status.ouro || 0) >= taxa;
    lista.append(botaoItem(nomeDoItem(item), certeza ? 'Toque de novo para destruir' : `paga ${taxa} ouro, recebe ${ganho} fragmentos`, item.grau,
      pode ? () => {
        if (!certeza) confirmando = item.id;
        else { confirmando = null; enviarServidor({ desmontar: item.id }); }
        desenharDesmontar();
      } : null, item.conj));
  }
}
el('abrirDesmontar').onclick = () => { confirmando = null; janelaDesmontar.hidden = false; desenharDesmontar(); };
el('abrirItens').onclick = () => { desenharItens(); janelaItens.hidden = false; };

const pilhas = () => Object.entries(materiais).filter(([t]) => DADOS.MATERIAIS[t]).sort((a, b) => DADOS.faixaDe(a[0]) - DADOS.faixaDe(b[0]) || b[1] - a[1]);

// venda de materiais no Mercador (também pede dois toques)
const janelaVender = el('janelaVender');
cabecalho(janelaVender, 'moeda', 'Vender materiais', () => janelaVender.hidden = true);
JANELAS.push(janelaVender);
soUma.observe(janelaVender, { attributes: true, attributeFilter: ['hidden'] });
let vendendo = null;
function desenharVender() {
  const lista = el('listaVender'), chave = `${classe}|${JSON.stringify(materiais)}|${status.ouro}|${vendendo}`;
  if (lista.dataset.chave === chave) return;
  lista.dataset.chave = chave;
  lista.textContent = '';
  lista.append(titulo(`Seu ouro: ${status.ouro || 0}`));
  if (!pilhas().length) lista.append(titulo('Nenhum material para vender'));
  for (const [tipo, n] of pilhas()) {
    const certeza = vendendo === tipo;
    lista.append(botaoItem(`${DADOS.MATERIAIS[tipo]} × ${n}`, certeza ? 'Toque de novo para vender tudo' : `vender por ${n * DADOS.FAIXAS[DADOS.faixaDe(tipo)].preco} ouro`, 0, () => {
      if (!certeza) vendendo = tipo;
      else { vendendo = null; enviarServidor({ vender: tipo }); }
      desenharVender();
    }));
  }
}
el('abrirVender').onclick = () => { vendendo = null; janelaVender.hidden = false; desenharVender(); };

// forja: cada espaço tem um botão, só no Ferreiro
const botoesForja = [...loja.querySelectorAll('button[data-forjar]')];
botoesForja.forEach(b => b.onclick = () => enviarServidor({ forjar: b.dataset.forjar }));
const lojaSemForja = atualizarLoja;
atualizarLoja = () => {
  lojaSemForja();
  el('abrirDesmontar').hidden = atendente === MERCADOR;
  el('abrirVender').hidden = atendente !== MERCADOR;
  for (const b of botoesForja) {
    const peca = b.dataset.forjar, grau = status[peca + '_rara'] || 0, custo = DADOS.FORJA[grau];
    const conj = mochila.find(i => i.eq && i.peca === peca)?.conj;
    const tem = custo && DADOS.totalDaFaixa(materiais, custo.faixa), faixa = custo && DADOS.FAIXAS[custo.faixa];
    const texto = custo ? `⚒️ ${conj ? `Melhorar ${DADOS.nomeItem(classe, peca, grau, conj)}` : DADOS.nomeItem(classe, peca, grau + 1)}\n${custo.fragmentos} fragmentos + ${custo.ouro} ouro\n${custo.materiais} materiais ${faixa.plural} (você tem ${tem})` : `${DADOS.nomeItem(classe, peca, 3, conj)}: no máximo`;
    if (b.textContent !== texto) b.textContent = texto;
    b.disabled = !custo || (status.ouro || 0) < custo.ouro || (status.fragmentos || 0) < custo.fragmentos || tem < custo.materiais;
  }
};

const receberSemMochila = receber;
receber = m => {
  receberSemMochila(m);
  if (classe && m.eu && m.eu.classe === classe) {
    const { elmo_rara, amuleto_rara } = m.eu;
    Object.assign(status, { elmo_rara, amuleto_rara });
    if (m.eu.mochila) mochila = m.eu.mochila;
    if (m.eu.materiais) materiais = m.eu.materiais;
  }
  // o aviso do material não passa por cima de um aviso mais importante
  if (m.material && (aviso.tempo <= 0 || aviso.texto.startsWith('+1 '))) aviso = { texto: `+1 ${DADOS.MATERIAIS[m.material]}`, tempo: 1.5 };
};
setInterval(() => {
  if (!janelaMochila.hidden) desenharMochila();
  if (!janelaVender.hidden) {
    if (atendente !== MERCADOR || !pertoDe(80, 90, MERCADOR.dx)) janelaVender.hidden = true;
    else desenharVender();
  }
  if (!janelaDesmontar.hidden) {
    if (atendente !== FERREIRO || !pertoDe(80, 90, FERREIRO.dx)) janelaDesmontar.hidden = true;
    else desenharDesmontar();
  }
}, 300);
