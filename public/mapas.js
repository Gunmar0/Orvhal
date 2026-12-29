// DADOS DO JOGO — usado pelo servidor e pela tela. Mude aqui e vale para os dois.
// Para criar um mapa novo: acrescente um item em MAPAS, os monstros em TIPOS, as missões em
// MISSOES e o desenho dos monstros em public/js (como o 27-cidadela.js).
(function (global) {
  const MAPAS = [        // a ordem da lista é a ordem dos portais
    { chave: 'campo', nome: 'Campo', nivel: 1, missoes: [], monstros: ['cinzento'], chefe: 'chefe', forca: 1, bau: 60,
      chao: ['#302529', '#2b2226'], mini: '#2b2226', pedra: 'pedra', chaoSolto: 'tufo', arvore: 'arvore', enfeites: [0, 1, 2],
      legenda: 'Chegue perto dos Cinzentos para atacar' },
    { chave: 'criptas', nome: 'Criptas', nomeLongo: 'Criptas de Vhar', nivel: 3, missoes: ['cinzentos', 'chefe'], monstros: ['esqueleto', 'espectro'], chefe: 'rei', forca: 1, bau: 120,
      chao: ['#1c2a2c', '#213134'], mini: '#1c2a2c', pedra: 'lapide', chaoSolto: 'ossos', arvore: 'arvore_seca', enfeites: [0, 2],
      legenda: 'Criptas de Vhar: cuidado' },
    { chave: 'gelo', nome: 'Ermo Gelado', nivel: 8, missoes: ['esqueletos', 'espectros'], monstros: ['lobo', 'golem'], chefe: 'tita', forca: 1.25, bau: 250,
      chao: ['#54657e', '#4f607a'], mini: '#54657e', pedra: 'gelo_pedra', chaoSolto: 'neve', arvore: 'pinheiro', enfeites: [],
      legenda: 'Ermo Gelado: perigo' },
    { chave: 'cidadela', nome: 'Cidadela', nomeLongo: 'Cidadela do Sol Morto', nivel: 15, missoes: ['lobos', 'golems'], monstros: ['cavaleiro', 'sombra'], chefe: 'solmorto', forca: 1.5, bau: 400,
      chao: ['#3a211f', '#331c1d'], mini: '#3a1f1c', pedra: 'ruina', chaoSolto: 'brasas', arvore: 'arvore_seca', enfeites: [0, 2],
      legenda: 'Cidadela do Sol Morto' },
    { chave: 'pantano', nome: 'Pântano', nomeLongo: 'Pântano dos Afogados', nivel: 20, missoes: ['cavaleiros', 'sombras'], monstros: ['afogado', 'sapo'], chefe: 'hidra', forca: 1.8, bau: 600,
      chao: ['#22302a', '#1f2c27'], mini: '#26362c', pedra: 'toco', chaoSolto: 'junco', arvore: 'salgueiro', enfeites: [1],
      legenda: 'Pântano dos Afogados' },
    { chave: 'deserto', nome: 'Deserto', nomeLongo: 'Deserto de Vidro', nivel: 25, missoes: ['afogados', 'sapos'], monstros: ['escorpiao', 'miragem'], chefe: 'colosso', forca: 2.1, bau: 900,
      chao: ['#7d6a4b', '#776446'], mini: '#7d6a4b', pedra: 'cristal', chaoSolto: 'cacos', arvore: 'cacto_vidro', enfeites: [],
      legenda: 'Deserto de Vidro' },
    { chave: 'floresta', nome: 'Floresta', nomeLongo: 'Floresta Sangrenta', nivel: 30, missoes: ['escorpioes', 'miragens'], monstros: ['aranha', 'espinheiro'], chefe: 'anciao', forca: 2.4, bau: 1300,
      chao: ['#2e1a20', '#2a171d'], mini: '#3a1a22', pedra: 'cogumelo', chaoSolto: 'espinhos', arvore: 'arvore_rubra', enfeites: [1],
      legenda: 'Floresta Sangrenta' },
    { chave: 'minas', nome: 'Minas', nomeLongo: 'Minas Abissais', nivel: 35, missoes: ['aranhas', 'espinheiros'], monstros: ['mineiro', 'verme'], chefe: 'devorador', forca: 2.7, bau: 1800,
      chao: ['#22212a', '#1e1d25'], mini: '#22212a', pedra: 'minerio', chaoSolto: 'trilho', arvore: 'estalagmite', enfeites: [],
      legenda: 'Minas Abissais' },
    { chave: 'ilhas', nome: 'Ilhas', nomeLongo: 'Ilhas do Céu Partido', nivel: 40, missoes: ['mineiros', 'vermes'], monstros: ['harpia', 'sentinela'], chefe: 'tormenta', forca: 3, bau: 2400,
      chao: ['#5d6a96', '#56628c'], mini: '#5d6a96', pedra: 'rocha_ceu', chaoSolto: 'nuvem', arvore: 'obelisco', enfeites: [0],
      legenda: 'Ilhas do Céu Partido' },
    { chave: 'coracao', nome: 'Coração', nomeLongo: 'O Coração do Sol', nivel: 45, missoes: ['harpias', 'sentinelas'], monstros: ['guardiao', 'arauto'], chefe: 'eclipse', forca: 3.3, bau: 3500,
      chao: ['#5a3212', '#522c10'], mini: '#6a3a12', pedra: 'brasa_viva', chaoSolto: 'fagulhas', arvore: 'pilar_solar', enfeites: [],
      legenda: 'O Coração do Sol' }
  ];          // no máximo 10 mapas: os números de 10 em diante são as masmorras

  // força (dano) de cada mapa multiplica o dano abaixo
  const TIPOS = {
    cinzento:  { vida: 40,   dano: 7,  vel: 70,  xp: 25,   ouro: 5,    missao: 'cinzentos' },
    chefe:     { vida: 400,  dano: 18, vel: 70,  xp: 200,  ouro: 100,  missao: 'chefe' },
    esqueleto: { vida: 80,   dano: 12, vel: 60,  xp: 45,   ouro: 10,   missao: 'esqueletos' },
    espectro:  { vida: 60,   dano: 10, vel: 95,  xp: 45,   ouro: 12,   missao: 'espectros' },
    rei:       { vida: 900,  dano: 28, vel: 70,  xp: 400,  ouro: 250,  missao: 'chefe' },
    lobo:      { vida: 130,  dano: 18, vel: 105, xp: 80,   ouro: 18,   missao: 'lobos' },
    golem:     { vida: 220,  dano: 24, vel: 45,  xp: 95,   ouro: 24,   missao: 'golems' },
    tita:      { vida: 2000, dano: 34, vel: 65,  xp: 800,  ouro: 450,  missao: 'chefe' },
    cavaleiro: { vida: 450,  dano: 34, vel: 60,  xp: 200,  ouro: 35,   missao: 'cavaleiros' },
    sombra:    { vida: 300,  dano: 30, vel: 100, xp: 180,  ouro: 40,   missao: 'sombras' },
    solmorto:  { vida: 6000, dano: 40, vel: 65,  xp: 3000, ouro: 1200, missao: 'chefe' },
    afogado:   { vida: 650,   dano: 32, vel: 55,  xp: 380,  ouro: 55,   missao: 'afogados' },
    sapo:      { vida: 480,   dano: 28, vel: 95,  xp: 340,  ouro: 60,   missao: 'sapos' },
    hidra:     { vida: 10000, dano: 44, vel: 60,  xp: 6000, ouro: 2000, missao: 'chefe' },
    escorpiao: { vida: 850,   dano: 34, vel: 100, xp: 550,  ouro: 80,   missao: 'escorpioes' },
    miragem:   { vida: 700,   dano: 30, vel: 80,  xp: 500,  ouro: 90,   missao: 'miragens' },
    colosso:   { vida: 16000, dano: 48, vel: 50,  xp: 11000, ouro: 3200, missao: 'chefe' },
    aranha:     { vida: 1100,  dano: 32, vel: 110, xp: 700,   ouro: 120,  missao: 'aranhas' },
    espinheiro: { vida: 1500,  dano: 36, vel: 45,  xp: 800,   ouro: 130,  missao: 'espinheiros' },
    anciao:     { vida: 24000, dano: 50, vel: 55,  xp: 18000, ouro: 4500, missao: 'chefe' },
    mineiro:    { vida: 2000,  dano: 37, vel: 65,  xp: 1050,  ouro: 170,  missao: 'mineiros' },
    verme:      { vida: 1600,  dano: 33, vel: 90,  xp: 950,   ouro: 185,  missao: 'vermes' },
    devorador:  { vida: 35000, dano: 52, vel: 55,  xp: 28000, ouro: 6500, missao: 'chefe' },
    harpia:     { vida: 2300,  dano: 34, vel: 115, xp: 1350,  ouro: 230,  missao: 'harpias' },
    sentinela:  { vida: 2800,  dano: 38, vel: 55,  xp: 1450,  ouro: 250,  missao: 'sentinelas' },
    tormenta:   { vida: 50000, dano: 54, vel: 60,  xp: 42000, ouro: 9000, missao: 'chefe' },
    guardiao:   { vida: 3800,  dano: 40, vel: 60,  xp: 1900,  ouro: 320,  missao: 'guardioes' },
    arauto:     { vida: 3200,  dano: 36, vel: 100, xp: 1750,  ouro: 340,  missao: 'arautos' },
    eclipse:    { vida: 90000, dano: 58, vel: 65,  xp: 70000, ouro: 20000, missao: 'chefe' }
  };

  // alvo: como a missão aparece no aviso de portal fechado
  const MISSOES = {
    cinzentos:  { meta: 10, xp: 100, texto: 'Derrote Cinzentos', alvo: 'Cinzentos' },
    chefe:      { meta: 1,  xp: 150, texto: 'Ajude a vencer um chefe' },
    rival:      { meta: 1,  xp: 100, texto: 'Derrube um rival' },
    esqueletos: { meta: 8,  xp: 150, texto: 'Derrote Esqueletos (Criptas)', alvo: 'Esqueletos' },
    espectros:  { meta: 8,  xp: 150, texto: 'Derrote Espectros (Criptas)', alvo: 'Espectros' },
    lobos:      { meta: 8,  xp: 250, texto: 'Derrote Lobos (Ermo)', alvo: 'Lobos' },
    golems:     { meta: 6,  xp: 250, texto: 'Derrote Golems (Ermo)', alvo: 'Golems' },
    cavaleiros: { meta: 8,  xp: 600, texto: 'Derrote Cavaleiros (Cidadela)', alvo: 'Cavaleiros' },
    sombras:    { meta: 8,  xp: 600, texto: 'Derrote Sombras (Cidadela)', alvo: 'Sombras' },
    afogados:   { meta: 8,  xp: 1000, texto: 'Derrote Afogados (Pântano)', alvo: 'Afogados' },
    sapos:      { meta: 8,  xp: 1000, texto: 'Derrote Sapos (Pântano)', alvo: 'Sapos' },
    escorpioes: { meta: 8,  xp: 1500, texto: 'Derrote Escorpiões (Deserto)', alvo: 'Escorpiões' },
    miragens:   { meta: 8,  xp: 1500, texto: 'Derrote Miragens (Deserto)', alvo: 'Miragens' },
    aranhas:     { meta: 8, xp: 2200, texto: 'Derrote Aranhas (Floresta)', alvo: 'Aranhas' },
    espinheiros: { meta: 8, xp: 2200, texto: 'Derrote Espinheiros (Floresta)', alvo: 'Espinheiros' },
    mineiros:    { meta: 8, xp: 3000, texto: 'Derrote Mineiros (Minas)', alvo: 'Mineiros' },
    vermes:      { meta: 8, xp: 3000, texto: 'Derrote Vermes (Minas)', alvo: 'Vermes' },
    harpias:    { meta: 8, xp: 4000, texto: 'Derrote Harpias (Ilhas)', alvo: 'Harpias' },
    sentinelas: { meta: 8, xp: 4000, texto: 'Derrote Sentinelas (Ilhas)', alvo: 'Sentinelas' },
    guardioes:  { meta: 8, xp: 5000, texto: 'Derrote Guardiões (Coração)', alvo: 'Guardiões' },
    arautos:    { meta: 8, xp: 5000, texto: 'Derrote Arautos (Coração)', alvo: 'Arautos' }
  };

  // ---------- nível, vida e equipamentos ----------
  const NIVEL_MAX = 50;
  const xpPara = n => 100 * n + 40 * n * n;                    // XP para passar do nível n
  const vidaMaxima = n => 100 + 6 * (n - 1);                   // nível 1: 100 | nível 50: 394
  const limiteArma = n => Math.min(25, Math.max(10, Math.floor(n / 2)));       // +10 até +25
  const limiteArmadura = n => Math.min(15, Math.max(5, Math.floor(n / 3)));    // +5 até +15
  const protecao = a => a <= 5 ? 0.08 * a : 0.4 + 0.02 * (a - 5);              // armadura: até 60%
  const PRECOS = {       // preço do próximo nível de cada item (null = no máximo)
    pocao: f => f.pocoes < 5 ? 25 : null,
    arma: f => f.arma < limiteArma(f.nivel) ? 80 * (f.arma + 1) : null,
    armadura: f => f.armadura < limiteArmadura(f.nivel) ? 100 * (f.armadura + 1) : null
  };

  // habilidades evoluídas, na ordem dos botões: nível em que evolui, novo nome e o que muda
  const EVOLUCOES = {
    guerreiro: [
      { nivel: 20, nome: 'Giro de Aço', texto: 'alcance maior e muito mais dano' },
      { nivel: 30, nome: 'Baluarte', texto: 'bloqueia 65% por 7 s e protege o grupo perto' },
      { nivel: 30, nome: 'Terremoto', texto: 'área maior, mais dano e paralisa por 3 s' },
      { nivel: 40, nome: 'Fúria Sangrenta', texto: '+90% de dano por 10 s e recupera 30% da vida' }],
    mago: [
      { nivel: 20, nome: 'Explosão Ígnea', texto: 'explosão maior e muito mais dano' },
      { nivel: 30, nome: 'Cura Maior', texto: 'cura 70% e alcança o grupo mais longe' },
      { nivel: 30, nome: 'Nevasca Eterna', texto: 'área maior, mais dano e paralisa por 4 s' },
      { nivel: 40, nome: 'Meteoro Supremo', texto: 'cratera bem maior e dano devastador' }]
  };

  // ---------- itens ----------
  const PECAS = ['arma', 'armadura', 'elmo', 'amuleto'];
  const BONUS = {      // efeito por raridade: nenhum, raro, épico, lendário
    arma:     [1, 1.10, 1.20, 1.35],    // multiplica o dano
    armadura: [1, 0.95, 0.90, 0.82],    // multiplica o dano recebido
    elmo:     [1, 1.05, 1.10, 1.18],    // multiplica a vida máxima
    amuleto:  [1, 1.04, 1.08, 1.14]     // multiplica o dano
  };
  const TEXTO_BONUS = {
    arma: ['', '+10% de dano', '+20% de dano', '+35% de dano'],
    armadura: ['', '-5% de dano recebido', '-10% de dano recebido', '-18% de dano recebido'],
    elmo: ['', '+5% de vida', '+10% de vida', '+18% de vida'],
    amuleto: ['', '+4% de dano', '+8% de dano', '+14% de dano']
  };
  const MOCHILA = 30;                                   // lugares, sem contar o que está equipado
  const TAXA_DESMONTE = [0, 500, 1500, 4000];           // ouro cobrado pelo Ferreiro
  const FRAGMENTOS_DESMONTE = [0, 8, 20, 50];
  // cada melhoria pede fragmentos, ouro e materiais de uma faixa (qualquer material dela serve)
  const FORJA = [{ fragmentos: 25, ouro: 300, materiais: 15, faixa: 0 }, { fragmentos: 50, ouro: 800, materiais: 25, faixa: 1 }, { fragmentos: 100, ouro: 2000, materiais: 40, faixa: 2 }];
  // ---------- materiais que os monstros deixam cair (um por tipo de monstro; chefes não deixam) ----------
  const FAIXAS = [{ nome: 'comum', plural: 'comuns', preco: 2, onde: 'Campo, Criptas e Ermo Gelado' },
    { nome: 'incomum', plural: 'incomuns', preco: 5, onde: 'da Cidadela à Floresta' },
    { nome: 'precioso', plural: 'preciosos', preco: 10, onde: 'das Minas ao Coração do Sol' }];
  const MATERIAIS = {
    cinzento: 'Pó de Cinza', esqueleto: 'Osso Antigo', espectro: 'Névoa Espectral', lobo: 'Presa de Lobo', golem: 'Lasca de Golem',
    cavaleiro: 'Aço Queimado', sombra: 'Essência Sombria', afogado: 'Trapo Encharcado', sapo: 'Glândula de Sapo', escorpiao: 'Ferrão de Vidro',
    miragem: 'Areia Espelhada', aranha: 'Seda Rubra', espinheiro: 'Espinho de Sangue', mineiro: 'Minério Abissal', verme: 'Carapaça de Verme',
    harpia: 'Pena Tempestuosa', sentinela: 'Núcleo Celeste', guardiao: 'Fragmento Solar', arauto: 'Cinza do Eclipse'
  };
  const faixaDe = tipo => { const m = MAPAS.findIndex(r => r.monstros.includes(tipo)); return m < 3 ? 0 : m < 7 ? 1 : 2; };
  const totalDaFaixa = (bolsa, faixa) => Object.entries(bolsa || {}).reduce((s, [t, n]) => s + (MATERIAIS[t] && faixaDe(t) === faixa ? n : 0), 0);
  // ---------- conjuntos (caem só nas masmorras). dano e vida multiplicam para mais; sofre, para menos ----------
  const CONJUNTOS = {
    sol:     { nome: 'do Sol Morto', grau: 2, dois: { vida: 1.08 }, quatro: { dano: 1.12 },
               texto: ['+8% de vida', '+12% de dano'] },
    raiz:    { nome: 'da Raiz Rubra', grau: 3, dois: { sofre: 0.92 }, quatro: { vida: 1.15, dano: 1.08 },
               texto: ['-8% de dano recebido', '+15% de vida e +8% de dano'] },
    eclipse: { nome: 'do Eclipse', grau: 3, dois: { dano: 1.12 }, quatro: { dano: 1.12, vida: 1.12, sofre: 0.90 },
               texto: ['+12% de dano', '+12% de dano, +12% de vida e -10% de dano recebido'] }
  };
  // ---------- masmorras: o portal verde fica no centro do mapa indicado ----------
  const MASMORRAS = [
    { chave: 'orvhal', nome: 'Masmorra de Orvhal', mapa: 0, nivel: 3, conjunto: null },
    { chave: 'sol', nome: 'Cofre do Sol Morto', mapa: 3, nivel: 15, conjunto: 'sol',
      a: 'cavaleiro', b: 'sombra', chefe: 'solmorto', dano: [24, 22, 42], bau: { ouro: 400, fragmentos: 15 } },
    { chave: 'raiz', nome: 'Ninho da Raiz Rubra', mapa: 6, nivel: 30, conjunto: 'raiz',
      a: 'aranha', b: 'espinheiro', chefe: 'anciao', dano: [28, 26, 48], bau: { ouro: 1300, fragmentos: 30 } },
    { chave: 'eclipse', nome: 'Santuário do Eclipse', mapa: 9, nivel: 45, conjunto: 'eclipse',
      a: 'guardiao', b: 'arauto', chefe: 'eclipse', dano: [32, 30, 54], bau: { ouro: 3500, fragmentos: 60 } }
  ];

  const nomeItem = (classe, peca, grau, conj) => {
    const mago = classe === 'mago';
    const [item, fem] = { arma: mago ? ['Cajado', false] : ['Espada', true], armadura: mago ? ['Manto', false] : ['Couraça', true],
      elmo: mago ? ['Capuz', false] : ['Elmo', false], amuleto: ['Amuleto', false] }[peca];
    if (conj) return `${item} ${CONJUNTOS[conj].nome}`;
    return `${item} ${[fem ? 'Rara' : 'Raro', fem ? 'Épica' : 'Épico', fem ? 'Lendária' : 'Lendário'][grau - 1]}`;
  };

  const dados = { FAIXAS, MATERIAIS, faixaDe, totalDaFaixa, CONJUNTOS, MASMORRAS, PECAS, BONUS, TEXTO_BONUS, MOCHILA, TAXA_DESMONTE, FRAGMENTOS_DESMONTE, FORJA, nomeItem, EVOLUCOES, MAPAS, TIPOS, MISSOES, NIVEL_MAX, xpPara, vidaMaxima, limiteArma, limiteArmadura, protecao, PRECOS };
  if (typeof module !== 'undefined') module.exports = dados;
  else global.DADOS = dados;
})(this);
