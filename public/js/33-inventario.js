// janelas Equipamentos (o que está em uso) e Mochila (o que está guardado), forja e desmonte no Ferreiro
let mochila = [];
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
  const lista = el('listaMochila'), chave = `${classe}|${JSON.stringify(mochila)}|${status.fragmentos}|${status.pocoes}`;
  if (lista.dataset.chave === chave) return;
  lista.dataset.chave = chave;
  lista.textContent = '';
  const guardados = ordenados();
  lista.append(titulo(`Itens guardados ${guardados.length}/${DADOS.MOCHILA}`));
  if (!guardados.length) lista.append(botaoItem('Nenhum item guardado', 'o que você não estiver usando aparece aqui', 0));
  for (const item of guardados)
    lista.append(botaoItem(nomeDoItem(item), `${DADOS.TEXTO_BONUS[item.peca][item.grau]} · equipar`, item.grau, () => enviarServidor({ equipar: item.id }), item.conj));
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

// forja: cada espaço tem um botão, só no Ferreiro
const botoesForja = [...loja.querySelectorAll('button[data-forjar]')];
botoesForja.forEach(b => b.onclick = () => enviarServidor({ forjar: b.dataset.forjar }));
const lojaSemForja = atualizarLoja;
atualizarLoja = () => {
  lojaSemForja();
  el('abrirDesmontar').hidden = atendente === MERCADOR;
  for (const b of botoesForja) {
    const peca = b.dataset.forjar, grau = status[peca + '_rara'] || 0, custo = DADOS.FORJA[grau];
    const conj = mochila.find(i => i.eq && i.peca === peca)?.conj;
    const texto = custo ? `⚒️ ${conj ? `Melhorar ${DADOS.nomeItem(classe, peca, grau, conj)}` : DADOS.nomeItem(classe, peca, grau + 1)}\n${custo.fragmentos} fragmentos + ${custo.ouro} ouro` : `${DADOS.nomeItem(classe, peca, 3, conj)}: no máximo`;
    if (b.textContent !== texto) b.textContent = texto;
    b.disabled = !custo || (status.ouro || 0) < custo.ouro || (status.fragmentos || 0) < custo.fragmentos;
  }
};

const receberSemMochila = receber;
receber = m => {
  receberSemMochila(m);
  if (classe && m.eu && m.eu.classe === classe) {
    const { elmo_rara, amuleto_rara } = m.eu;
    Object.assign(status, { elmo_rara, amuleto_rara });
    if (m.eu.mochila) mochila = m.eu.mochila;
  }
};
setInterval(() => {
  if (!janelaMochila.hidden) desenharMochila();
  if (!janelaDesmontar.hidden) {
    if (atendente !== FERREIRO || !pertoDe(80, 90, FERREIRO.dx)) janelaDesmontar.hidden = true;
    else desenharDesmontar();
  }
}, 300);
