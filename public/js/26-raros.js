// fragmentos, itens raros e recompensa diária (os números oficiais estão em src/raros.js)
const FORJA = [{ fragmentos: 25, ouro: 300 }, { fragmentos: 50, ouro: 800 }, { fragmentos: 100, ouro: 2000 }];
const DIAS = [{ ouro: 50 }, { ouro: 50, pocoes: 1 }, { fragmentos: 5 }, { ouro: 100 }, { pocoes: 2 }, { fragmentos: 10 }, { ouro: 300, fragmentos: 20 }];
const BONUS = { arma: ['', '+10% de dano', '+20% de dano', '+35% de dano'], armadura: ['', '-5% de dano recebido', '-10% de dano recebido', '-18% de dano recebido'] };
const CORES_RARAS = ['#bfb3a6', '#6fd3ff', '#b58cff', '#ffb02f'];
const nomeRaro = (peca, grau) => {
  const fem = classe !== 'mago';
  const item = peca === 'arma' ? (fem ? 'Espada' : 'Cajado') : (fem ? 'Couraça' : 'Manto');
  return `${item} ${[fem ? 'Rara' : 'Raro', fem ? 'Épica' : 'Épico', fem ? 'Lendária' : 'Lendário'][grau - 1]}`;
};

const janelaItens = el('janelaItens'), janelaDiaria = el('janelaDiaria');
for (const [janela, icone, titulo, botao] of [[janelaItens, 'armadura', 'Itens raros', 'abrirItens'], [janelaDiaria, 'diaria', 'Recompensa diária', 'abrirDiaria']]) {
  janela.classList.add('janela');
  cabecalho(janela, icone, titulo, () => janela.hidden = true);
  JANELAS.push(janela);
  soUma.observe(janela, { attributes: true, attributeFilter: ['hidden'] });
  comIcone(el(botao), icone);
}

// fragmentos na ficha, ao lado do ouro
const fragmentosNaFicha = document.createElement('span'), numero = document.createElement('span');
fragmentosNaFicha.append(imagem('fragmento'), numero);
fichaBolsa.append(fragmentosNaFicha);

function desenharItens() {
  const lista = el('listaItens');
  const chave = `${classe}|${status.arma_rara}|${status.armadura_rara}|${status.fragmentos}`;
  if (lista.dataset.chave === chave) return;
  lista.dataset.chave = chave;
  lista.textContent = '';
  for (const peca of ['arma', 'armadura']) {
    const grau = status[peca + '_rara'] || 0, linha = document.createElement('div');
    linha.textContent = grau ? `${nomeRaro(peca, grau)}: ${BONUS[peca][grau]}` : `Sem ${peca} rara`;
    linha.style.color = CORES_RARAS[grau];
    lista.append(linha);
  }
  const total = document.createElement('div');
  total.textContent = `Fragmentos: ${status.fragmentos || 0}`;
  lista.append(total);
}
el('abrirItens').onclick = () => { desenharItens(); janelaItens.hidden = false; };

// forja no mercador
const botoesForja = [...loja.querySelectorAll('button[data-forjar]')];
botoesForja.forEach(b => b.onclick = () => enviarServidor({ forjar: b.dataset.forjar }));
const lojaSemForja = atualizarLoja;
atualizarLoja = () => {
  lojaSemForja();
  for (const b of botoesForja) {
    const peca = b.dataset.forjar, grau = status[peca + '_rara'] || 0, custo = FORJA[grau];
    const texto = custo ? `⚒️ ${nomeRaro(peca, grau + 1)}\n${custo.fragmentos} fragmentos + ${custo.ouro} ouro` : `${nomeRaro(peca, 3)}: no máximo`;
    if (b.textContent !== texto) b.textContent = texto;
    b.disabled = !custo || (status.ouro || 0) < custo.ouro || (status.fragmentos || 0) < custo.fragmentos;
  }
};

// recompensa diária
let diaria = null, diariaMostrada = false;
function desenharDiaria() {
  const caixaDias = el('dias'), chave = JSON.stringify(diaria);
  el('resgatar').disabled = !diaria || !diaria.disponivel;
  el('resgatar').textContent = !diaria ? 'Abra pelo Telegram' : diaria.disponivel ? 'Resgatar' : 'Volte amanhã';
  if (caixaDias.dataset.chave === chave) return;
  caixaDias.dataset.chave = chave;
  caixaDias.textContent = '';
  DIAS.forEach((p, i) => {
    const q = document.createElement('span'), n = i + 1;
    q.textContent = `Dia ${n}\n` + [p.ouro && `${p.ouro} ouro`, p.pocoes && `${p.pocoes} ${p.pocoes > 1 ? 'poções' : 'poção'}`, p.fragmentos && `${p.fragmentos} fragm.`].filter(Boolean).join('\n');
    if (diaria) q.className = n < diaria.dia || (n === diaria.dia && !diaria.disponivel) ? 'feito' : n === diaria.dia ? 'hoje' : '';
    caixaDias.append(q);
  });
}
el('abrirDiaria').onclick = () => { desenharDiaria(); janelaDiaria.hidden = false; };
el('resgatar').onclick = () => { enviarServidor({ diaria: true }); janelaDiaria.hidden = true; };

const receberSemRaros = receber;
receber = m => {
  receberSemRaros(m);
  if (m.diaria !== undefined) diaria = m.diaria;
  if (classe && m.eu && m.eu.classe === classe) {
    const { fragmentos, arma_rara, armadura_rara } = m.eu;
    Object.assign(status, { fragmentos, arma_rara, armadura_rara });
  }
  if (m.bau && m.bau.fragmentos) aviso.texto += `, +${m.bau.fragmentos} fragmentos`;
};
setInterval(() => {
  texto2(numero, `${status.fragmentos || 0}`);
  if (!janelaItens.hidden) desenharItens();
  if (!janelaDiaria.hidden) desenharDiaria();
  // abre sozinha uma vez, quando há prêmio e nada mais está na tela
  if (!diariaMostrada && classe && diaria && diaria.disponivel && el('tutorial').hidden && JANELAS.every(j => j.hidden)) {
    diariaMostrada = true;
    el('abrirDiaria').onclick();
  }
}, 300);
