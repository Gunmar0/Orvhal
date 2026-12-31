// JORNADA — primeiros passos (tutorial jogado), crônicas da semana e convite de amigos.
// Usado pelo servidor e pela tela. Mude textos, metas e prêmios aqui e vale para os dois.
(function (global) {
  // ---------- primeiros passos: um de cada vez, na ordem ----------
  // alvo = para onde a seta aponta | premio = o que o passo dá
  const PASSOS = [
    { chave: 'falar', titulo: 'Fale com Mirta', dica: 'Ela está na sua base, com um ! na cabeça. Chegue perto, toque em Falar e aceite a missão.', alvo: 'personagem', premio: { xp: 20, ouro: 20 } },
    { chave: 'cacar', titulo: 'Derrote 3 Cinzentos', dica: 'Saia do piso calçado. Chegue perto de um e segure o botão de ataque (no PC, Espaço).', alvo: 'monstro', meta: 3, premio: { xp: 30, ouro: 30 } },
    { chave: 'habilidade', titulo: 'Use sua habilidade', dica: 'Ela abre no nível 2. Perto de um inimigo, toque no primeiro botão ao lado do Menu (no PC, tecla 1).', alvo: 'monstro', premio: { xp: 40, ouro: 40 } },
    { chave: 'comprar', titulo: 'Compre uma poção', dica: 'O Mercador fica embaixo, à esquerda, na sua base. Cada poção custa 25 de ouro.', alvo: 'mercador', premio: { xp: 40, ouro: 40 } },
    { chave: 'beber', titulo: 'Beba uma poção', dica: 'Quando estiver com a vida baixa, toque em Poção (no PC, tecla 5). Ela cura 40% da vida.', alvo: 'monstro', premio: { xp: 40, ouro: 60 } },
    { chave: 'melhorar', titulo: 'Melhore seu equipamento', dica: 'O Ferreiro fica embaixo, à direita, na base. Afie a arma (80 de ouro) ou reforce a armadura (100).', alvo: 'ferreiro', premio: { xp: 60, ouro: 60 } },
    { chave: 'diaria', titulo: 'Pegue o presente de hoje', dica: 'Toque em Menu e depois em Diária. Quem volta todo dia ganha prêmios cada vez melhores.', alvo: null, premio: { xp: 100, ouro: 150, fragmentos: 5 } }
  ];
  const VETERANO = 5;            // quem já passou deste nível, ou já concluiu um capítulo da história, não vê os primeiros passos

  // ---------- crônicas: uma por semana, em ordem; depois da última, volta à primeira ----------
  const PRIMEIRA_SEMANA = '2026-12-28';      // segunda-feira da crônica 1
  const NIVEL_CRONICA = 3;
  const ABRE = [0, 2, 4];                    // dias depois da segunda: parte 1 na segunda, 2 na quarta, 3 na sexta
  // vale = quanto cada coisa soma para a meta (os nomes são os das contagens de src/conquistas.js)
  const VALE = {
    abates: 'monstro', chefes: 'chefe de mapa', masmorras: 'masmorra vencida', missoes: 'missão diária', materiais: 'material recolhido', forjas: 'forja no Ferreiro'
  };
  const GRANDE = { abates: 1, chefes: 15, masmorras: 30 };      // última parte: cada um joga do seu jeito
  const CRONICAS = [
    { titulo: 'A carta que não queimou', npc: 'mirta', nome: 'Mirta, a carvoeira', partes: [
      { texto: 'Hoje, no meio da cinza que caiu de noite, achei um pedaço de papel. Papel, viajante! Tudo que cai do céu aqui já chega queimado, menos isto.\n\nSó dá para ler: "a quem ainda estiver acordado". O resto deve estar por aí, grudado nos monstros. Eles carregam tudo que brilha um pouco.',
        meta: 40, vale: { abates: 1 }, fim: 'Juntei os pedaços em cima da mesa. É a letra de Elói, o carteiro. Ele saiu com a sacola cheia no dia em que o sol parou, e nunca mais voltou.' },
      { texto: 'Elói escreveu que parou no caminho para ajudar "gente grande demais para pedir ajuda". Só pode estar falando dos chefes.\n\nUm deles ficou com o lacre da carta. Sem o lacre, não sabemos para quem ela era.',
        meta: 2, vale: { chefes: 1 }, fim: 'Aqui está o lacre. Uma chaminé com três riscos. Viajante... essa é a marca da minha casa.' },
      { texto: 'A carta era para minha avó. Elói vinha avisar que tinha visto a corrente ser forjada e que alguém precisava contar às pessoas. Falta a última folha.\n\nProcure onde quiser: no mapa, nos chefes, nas masmorras. Eu espero acordada.',
        meta: 60, vale: GRANDE, fim: '"Se esta carta chegar tarde, leia mesmo assim. Notícia velha ainda ilumina." Foi assim que ele terminou.\n\nPreguei a folha na porta. Quem passar vai saber que Elói entregou a última carta. Demorou trinta anos, mas entregou.' }] },
    { titulo: 'O sino debaixo da terra', npc: 'osvin', nome: 'Osvin, o coveiro', partes: [
      { texto: 'Você também ouviu? Um sino, bem baixo, toda vez que a guerra termina. Só que Orvhal não tem sino há trinta anos. O rei mandou derreter todos para fazer a corrente.\n\nOs mortos andam na direção do som. Abra caminho para eu escutar melhor.',
        meta: 45, vale: { abates: 1 }, fim: 'Agora ouvi direito. São três batidas e uma pausa. É o toque de enterro. Alguém está pedindo para ser enterrado.' },
      { texto: 'Não posso fazer um enterro de mãos vazias. Preciso de coisas deste mundo para forrar a cova: osso, pó, casca, o que os monstros deixarem cair.\n\nQualquer material serve. Os mortos não reparam.',
        meta: 15, vale: { materiais: 1 }, fim: 'Ficou uma cova bonita. Fundo macio, terra solta. Agora só falta descobrir para quem.' },
      { texto: 'O som vem de baixo de tudo, onde os fortes se escondem. Vá até lá e faça barulho. Quando a coisa que segura o sino cair, ele vai tocar uma vez sem ninguém bater.',
        meta: 60, vale: GRANDE, fim: 'Tocou. Você ouviu? Uma batida só, limpa.\n\nEra o próprio sino que queria descanso: o último que o rei não derreteu. Enterrei com flores. Desde então os meus mortos dormem até mais tarde.' }] },
    { titulo: 'A loba branca', npc: 'yrsa', nome: 'Yrsa, a caçadora', partes: [
      { texto: 'Tem uma loba branca seguindo os viajantes. Não ataca. Só olha. Minha mãe dizia que ela aparece quando alguém está prestes a se perder.\n\nEla anda por onde há luta. Lute, e olhe para trás de vez em quando.',
        meta: 45, vale: { abates: 1 }, fim: 'Vi as pegadas dela ao lado das suas. Ela escolheu você. Não sei se é sorte.' },
      { texto: 'Loba nenhuma confia em quem só aparece uma vez. Meu povo ganhava a confiança dela cumprindo a palavra: um favor por dia, sem falhar.\n\nCumpra missões. Ela está contando.',
        meta: 4, vale: { missoes: 1 }, fim: 'Hoje ela dormiu perto da minha fogueira. Tem uma coleira debaixo do pelo. Coleira de criança, feita de lã trançada.' },
      { texto: 'A coleira é da minha irmã, que sumiu na primeira nevasca. A loba quer nos levar até algum lugar, mas há coisa grande no caminho.\n\nLimpe a trilha. Eu vou logo atrás de você.',
        meta: 65, vale: GRANDE, fim: 'Ela nos levou a uma cabana inteira debaixo da neve. Vazia, com a mesa posta e um bilhete: "fui para onde é quente, a loba sabe o caminho".\n\nMinha irmã não se perdeu, viajante. Ela foi embora viva. Trinta anos eu olhei para a neve errada.' }] },
    { titulo: 'O vigia que não dormiu', npc: 'bram', nome: 'Bram, o guarda sem rei', partes: [
      { texto: 'Na minha guarda havia um rapaz chamado Teo. Fazia o turno da noite. Quando o dia ficou eterno, ninguém avisou que o turno dele tinha acabado.\n\nEle ainda está de vigia em algum lugar, e os monstros se juntam em volta de quem não dorme. Espalhe-os.',
        meta: 50, vale: { abates: 1 }, fim: 'Achei uma marca de lança na parede: um risco por turno. São mais de dez mil riscos.' },
      { texto: 'Teo só obedece a quem traz o equipamento em ordem. Era exigente, o rapaz. Passe no Ferreiro, cumpra seus deveres, recolha o que for útil.\n\nQuero que ele veja um soldado de verdade chegando.',
        meta: 12, vale: { forjas: 6, missoes: 3, materiais: 1 }, fim: 'Assim, sim. Eu quase bati continência.' },
      { texto: 'Ele está atrás dos mais fortes, segurando um portão que já nem existe. Vá rendê-lo. Diga exatamente isto: "seu turno acabou".',
        meta: 65, vale: GRANDE, fim: 'Ele perguntou se tinha se saído bem. Eu disse que nunca houve vigia melhor. Então ele encostou a lança, sentou e dormiu.\n\nFoi o melhor boa-noite que já dei a alguém.' }] },
    { titulo: 'A sopa de Nhá Lodo', npc: 'lodo', nome: 'Nhá Lodo, a curandeira', partes: [
      { texto: 'Criança, vou fazer a sopa que se fazia no último dia do inverno. Faz trinta anos que ninguém sabe quando o inverno termina, então vai ser agora, porque eu quero.\n\nPreciso de tempero. Tudo que um monstro larga serve, se ferver bastante.',
        meta: 15, vale: { materiais: 1 }, fim: 'Hmm. Cheira a chão molhado e a teimosia. Está no ponto.' },
      { texto: 'Agora falta fome. Sopa sem fome é só água quente. Vá gastar esses braços por aí e volte com o estômago roncando.',
        meta: 60, vale: { abates: 1 }, fim: 'Escutei seu estômago daqui. Ótimo. Mas ainda não sirvo: tem gente faltando na mesa.' },
      { texto: 'No meu tempo, cada casa trazia um convidado difícil. Vá até os grandes, os que comem sozinhos, e diga que a sopa está pronta. Eles não vão aceitar com educação.',
        meta: 65, vale: GRANDE, fim: 'Não veio nenhum deles, claro. Mas vieram três da Brasa e dois das Cinzas, seguindo o cheiro, e ninguém brigou até o fim do prato.\n\nO inverno acabou hoje, viu? Eu decidi.' }] },
    { titulo: 'O mapa do que ainda não caiu', npc: 'noa', nome: 'Noa, a cartógrafa do céu', partes: [
      { texto: 'Estou refazendo o mapa de Orvhal inteiro e descobri uma coisa: tem um lugar que aparece em todos os mapas antigos, sempre com outro nome. Ninguém escreveu o que havia lá.\n\nPreciso de medidas. Ande, lute e conte os passos por mim.',
        meta: 50, vale: { abates: 1 }, fim: 'As medidas batem! O lugar existe. E ele muda de posição, meio palmo por ano.' },
      { texto: 'Um lugar que anda deixa rastro. As pessoas o viram e deixaram recados sem saber. Cumpra os pedidos do dia: cada um deles passa perto de um pedaço do rastro.',
        meta: 4, vale: { missoes: 1 }, fim: 'Liguei os pontos. O rastro forma uma linha, e a linha forma... um degrau. Depois outro.' },
      { texto: 'É uma escada, viajante. Enorme, deitada no reino inteiro. Os guardiões estão sentados nos degraus. Levante alguns para eu conferir.',
        meta: 70, vale: GRANDE, fim: 'A escada não sobe até o sol. Ela desce dele. Alguém, muito antes do rei, veio de lá para cá a pé.\n\nDesenhei tudo e guardei uma cópia para você. No fim da folha escrevi: "não sabemos quem, mas gostou daqui e ficou".' }] },
    { titulo: 'A mentira do espelho', npc: 'tarek', nome: 'Tarek, o vidreiro', partes: [
      { texto: 'Fiz um espelho com a areia do deserto, e ele está com defeito. Quando olho nele, eu estou lá, mas atrás de mim é noite, com estrelas. Lembra das estrelas?\n\nTraga material de monstro. Quero polir com coisa viva e ver se passa.',
        meta: 18, vale: { materiais: 1 }, fim: 'Não passou. Ficou mais nítido. Agora vejo uma vila, com janelas acesas.' },
      { texto: 'Reconheci a vila. É a minha, na noite antes de a areia virar vidro. O espelho não mente: ele está atrasado trinta anos.\n\nAs Miragens querem entrar nele. Afaste tudo que tiver garra enquanto eu olho mais um pouco.',
        meta: 60, vale: { abates: 1 }, fim: 'Vi meu pai fechar a oficina. Ele olhou direto para mim e acenou. Atrasado trinta anos, e mesmo assim acenou.' },
      { texto: 'O espelho está rachando, porque os grandes sentem o cheiro da noite e vêm atrás dela. Segure-os longe. Só preciso de tempo para uma última coisa.',
        meta: 70, vale: GRANDE, fim: 'Quebrou. Mas deu tempo: escrevi "eu fiquei bem" ao contrário, para ele ler do outro lado.\n\nHoje achei um caco. Tem uma frase riscada por dentro, com a letra dele: "eu sei".' }] },
    { titulo: 'A canção que faltava', npc: 'ivara', nome: 'Ivara, a guardiã das raízes', partes: [
      { texto: 'As raízes estão cantando. Só que param sempre no mesmo lugar, como quem esqueceu a letra. Isso me tira o sono.\n\nQuando você luta, o chão treme e elas avançam uma nota. Faça o chão tremer.',
        meta: 60, vale: { abates: 1 }, fim: 'Três notas novas! É uma canção de ninar. A que se cantava ao anoitecer, quando havia anoitecer.' },
      { texto: 'Toda canção precisa de quem a repita. Cumpra pedidos, passe na forja, fale com as pessoas. Cada martelada e cada promessa cumprida é uma batida a mais no compasso.',
        meta: 12, vale: { missoes: 3, forjas: 6, materiais: 1 }, fim: 'Já consigo cantarolar quase tudo. Dorn mandou dizer que as minas também estão ouvindo.' },
      { texto: 'Falta o último verso, e ele está guardado com quem nunca dorme: os chefes e as coisas do fundo. Ninguém nunca cantou para eles. Vá, e cante alto.',
        meta: 70, vale: GRANDE, fim: '"Dorme, que a luz também descansa." É assim que termina. Trinta anos sem noite, e a floresta guardou a canção para quando precisássemos dela.\n\nCantei para a semente ontem. Juro que ela se mexeu.' }] }
  ];

  // ---------- convite ----------
  const CONVITE = { bot: 'CinzasDeOrvhalBot', nivel: 5, maximo: 10,       // nível que o amigo precisa alcançar; amigos premiados por conta
    amigo: { ouro: 200, fragmentos: 5 }, voce: { ouro: 300, fragmentos: 10 } };

  // ---------- prêmio das crônicas: acompanha o nível de quem joga ----------
  function premioCronica(nivel, final, { MAPAS, TIPOS }, xpDoNivel) {
    const mapa = MAPAS.filter(m => m.nivel <= nivel).pop(), n = mapa.monstros.length;
    const media = o => mapa.monstros.reduce((s, t) => s + TIPOS[t][o], 0) / n;
    return { xp: Math.round(Math.min(media('xp') * (final ? 25 : 12), xpDoNivel * (final ? 0.6 : 0.3)) / 5) * 5,      // no começo, nunca mais que uma parte do nível
      ouro: Math.round(media('ouro') * (final ? 25 : 10) / 5) * 5, fragmentos: final ? 12 : 4 };
  }
  const textoPremio = p => [p.xp && `+${p.xp} XP`, p.ouro && `+${p.ouro} ouro`, p.fragmentos && `+${p.fragmentos} fragmentos`].filter(Boolean).join(', ');
  function pedido({ meta, vale }) {          // "Derrote 40 monstros", ou a lista do que soma pontos
    const tipos = Object.keys(vale), um = tipos.length === 1 && vale[tipos[0]] === 1;
    if (um) return { abates: `Derrote ${meta} monstros`, chefes: `Derrote ${meta} chefes de mapa`, masmorras: `Vença ${meta} masmorras`, missoes: `Cumpra ${meta} missões diárias`, materiais: `Recolha ${meta} materiais de monstros`, forjas: `Forje ${meta} vezes` }[tipos[0]];
    return `Junte ${meta} pontos: ${tipos.map(t => `${VALE[t]} vale ${vale[t]}`).join(', ')}`;
  }
  const dados = { PASSOS, VETERANO, PRIMEIRA_SEMANA, NIVEL_CRONICA, ABRE, VALE, CRONICAS, CONVITE, premioCronica, textoPremio, pedido };
  if (typeof module !== 'undefined') module.exports = dados;
  else global.DADOS_JORNADA = dados;
})(this);
