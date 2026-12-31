// conquistas e títulos: janela do Menu, aviso ao completar e o título sobre o nome dos heróis
const { CONQUISTAS, conquistaDe, tituloDe } = DADOS_CONQUISTAS;      // public/conquistas.js
const COR_TITULO = '#ffd35a';
DESENHOS.medalha = ['.rr......rr.', '.rrr....rrr.', '..rrr..rrr..', '...RRrrRR...', '....yyyy....', '...yywwyy...', '..yywyyyYy..', '..yywyyyYy..', '...yyyYYy...', '....YYYY....'];
{
  const c = document.createElement('canvas'), g = c.getContext('2d'), pontos = [];
  c.width = 56; c.height = 48;
  DESENHOS.medalha.forEach((l, y) => [...l].forEach((letra, x) => { if (letra !== '.') pontos.push([x + 1, y + 1, PALETA[letra]]); }));
  g.fillStyle = '#0b0609';
  for (const [x, y] of pontos) g.fillRect(x * 4 - 4, y * 4 - 4, 12, 12);
  for (const [x, y, cor] of pontos) { g.fillStyle = cor; g.fillRect(x * 4, y * 4, 4, 4); }
  ICONES.medalha = c.toDataURL();
}

const janelaConquistas = el('janelaConquistas');
cabecalho(janelaConquistas, 'medalha', 'Conquistas', () => janelaConquistas.hidden = true);
JANELAS.push(janelaConquistas);
soUma.observe(janelaConquistas, { attributes: true, attributeFilter: ['hidden'] });
comIcone(el('abrirConquistas'), 'medalha');

let conquistas = null, meuTitulo = '';          // { feitas, titulo, contas }, vem quando a janela pede
const milhar = n => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
function desenharConquistas() {
  const lista = el('listaConquistas'), chave = JSON.stringify(conquistas);
  if (lista.dataset.chave === chave) return;
  lista.dataset.chave = chave;
  lista.textContent = '';
  const novo = (pai, tag, classeCss, conteudo) => { const e = document.createElement(tag); if (classeCss) e.className = classeCss; e.textContent = conteudo || ''; pai.append(e); return e; };
  if (!conquistas) return void novo(lista, 'div', 'atual', online ? 'Carregando...' : 'Abra o jogo online para ver as conquistas');
  const { feitas, titulo, contas } = conquistas;
  const topo = novo(lista, 'div', 'atual', `${feitas.length} de ${CONQUISTAS.length} conquistas\nSeu título: ${tituloDe(titulo) || 'nenhum'}`);
  if (titulo) novo(topo, 'button', '', 'Tirar título').onclick = () => enviarServidor({ titulo: '' });
  for (const grupoDela of [...new Set(CONQUISTAS.map(c => c.grupo))]) {
    novo(lista, 'h4', '', grupoDela);
    for (const c of CONQUISTAS.filter(c => c.grupo === grupoDela)) {
      const feita = feitas.includes(c.chave), usando = titulo === c.chave, tem = Math.min(contas[c.conta] || 0, c.meta);
      const caixa = novo(lista, 'div', `conquista${feita ? ' feita' : ''}${usando ? ' usando' : ''}`), dados = novo(caixa, 'div', 'dados');
      novo(dados, 'b', '', c.nome);
      novo(dados, 'small', '', c.texto);
      novo(dados, 'small', 'premio', `Título: ${c.titulo}`);
      if (feita) {
        const b = novo(caixa, 'button', '', usando ? 'Em uso' : 'Usar');
        b.disabled = usando;
        b.onclick = () => enviarServidor({ titulo: c.chave });
      } else {
        novo(caixa, 'span', 'conta', `${milhar(tem)}/${milhar(c.meta)}`);
        novo(novo(caixa, 'i', 'andamento'), 'i').style.width = `${tem / c.meta * 100}%`;
      }
    }
  }
}
el('abrirConquistas').onclick = () => { enviarServidor({ conquistas: true }); desenharConquistas(); janelaConquistas.hidden = false; };
setInterval(() => { if (!janelaConquistas.hidden && classe) enviarServidor({ conquistas: true }); }, 3000);

// ---------- mensagens do servidor ----------
const receberSemConquistas = receber;
receber = m => {
  receberSemConquistas(m);
  if (m.titulo !== undefined) meuTitulo = m.titulo;
  if (m.conquistas) { conquistas = m.conquistas; if (!janelaConquistas.hidden) desenharConquistas(); }
  if (m.conquista && classe) {
    const c = conquistaDe(m.conquista[0]);
    aviso = { texto: m.conquista.length > 1 ? `🏅 ${m.conquista.length} conquistas completas!\nEscolha seu título em Menu → Conquistas` : `🏅 Conquista: ${c.nome}\nTítulo liberado: ${c.titulo}`, tempo: 7 };
    SONS.vitoria();
  }
};

// ---------- título no mapa ----------
function escreverTitulo(texto, x, y) {
  ctx.strokeText(texto, x, y);
  ctx.fillText(texto, x, y);
}
const monstrosSemTitulo = desenharMonstros;     // por cima de tudo, como os nomes
desenharMonstros = () => {
  monstrosSemTitulo();
  if (!classe) return;
  const camX = heroi.x - tela.width / 2, camY = heroi.y - tela.height / 2;
  ctx.save();
  ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 3;
  ctx.font = 'italic 13px serif'; ctx.strokeStyle = '#0b0609'; ctx.fillStyle = COR_TITULO;
  for (const j of outros) if (j.titulo) escreverTitulo(j.titulo, Math.round(j.x - camX), Math.round(j.y - camY) - 70);
  if (meuTitulo && el('telaMorte').hidden) escreverTitulo(meuTitulo, Math.round(tela.width / 2), Math.round(tela.height / 2) - 46);
  ctx.restore();
};

// ---------- título no chat ----------
const nomeSemTitulo = nomeClicavel;
nomeClicavel = f => {
  const b = nomeSemTitulo(f);
  if (f.titulo) { const t = elemento('i', `${f.titulo} `, 'tituloChat'); b.prepend(t); }
  return b;
};
