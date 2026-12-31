// CONQUISTAS — usadas pelo servidor e pela tela. Mude nomes, metas e títulos aqui e vale para os dois.
// Não mude a "chave" de uma conquista que já existe: é ela que fica guardada na conta do jogador.
// conta = o que é contado (src/conquistas.js). Os títulos são só enfeite: não mudam a força de ninguém.
(function (global) {
  const CONQUISTAS = [
    { chave: 'abates1', grupo: 'Caça', conta: 'abates', meta: 100, nome: 'Primeiras cinzas', texto: 'Derrote 100 monstros', titulo: 'Sopro de Cinza' },
    { chave: 'abates2', grupo: 'Caça', conta: 'abates', meta: 1000, nome: 'Mil silêncios', texto: 'Derrote 1.000 monstros', titulo: 'Fúria das Cinzas' },
    { chave: 'abates3', grupo: 'Caça', conta: 'abates', meta: 10000, nome: 'A noite recua', texto: 'Derrote 10.000 monstros', titulo: 'Flagelo da Noite' },
    { chave: 'chefes1', grupo: 'Caça', conta: 'chefes', meta: 10, nome: 'Coroas no chão', texto: 'Derrote 10 chefes de mapa', titulo: 'Quebra-Coroas' },
    { chave: 'chefes2', grupo: 'Caça', conta: 'chefes', meta: 100, nome: 'Cem tronos vazios', texto: 'Derrote 100 chefes de mapa', titulo: 'Algoz dos Tronos' },
    { chave: 'todoschefes', grupo: 'Caça', conta: 'chefesDiferentes', meta: 10, nome: 'Os dez elos', texto: 'Derrote o chefe de cada um dos 10 mapas', titulo: 'Sombra dos Dez Mapas' },
    { chave: 'nivel1', grupo: 'Jornada', conta: 'nivel', meta: 10, nome: 'Fagulha', texto: 'Chegue ao nível 10', titulo: 'Fagulha Viva' },
    { chave: 'nivel2', grupo: 'Jornada', conta: 'nivel', meta: 25, nome: 'Chama firme', texto: 'Chegue ao nível 25', titulo: 'Chama Firme' },
    { chave: 'nivel3', grupo: 'Jornada', conta: 'nivel', meta: 50, nome: 'O nome que fica', texto: 'Chegue ao nível 50', titulo: 'Lenda de Orvhal' },
    { chave: 'historia1', grupo: 'Jornada', conta: 'capitulos', meta: 5, nome: 'Meia corrente', texto: 'Conclua 5 capítulos da história', titulo: 'Guarda-Elos' },
    { chave: 'historia2', grupo: 'Jornada', conta: 'capitulos', meta: 10, nome: 'O sol respira', texto: 'Conclua a história de Orvhal', titulo: 'Voz do Sol' },
    { chave: 'missoes1', grupo: 'Jornada', conta: 'missoes', meta: 50, nome: 'Palavra cumprida', texto: 'Cumpra 50 missões diárias', titulo: 'Mão Firme' },
    { chave: 'missoes2', grupo: 'Jornada', conta: 'missoes', meta: 300, nome: 'Todo santo dia', texto: 'Cumpra 300 missões diárias', titulo: 'Vigília Eterna' },
    { chave: 'rivais1', grupo: 'Nações', conta: 'rivais', meta: 10, nome: 'Sangue rival', texto: 'Derrube 10 rivais', titulo: 'Lâmina Rival' },
    { chave: 'rivais2', grupo: 'Nações', conta: 'rivais', meta: 100, nome: 'O medo tem nome', texto: 'Derrube 100 rivais', titulo: 'Terror das Fronteiras' },
    { chave: 'guerras1', grupo: 'Nações', conta: 'guerras', meta: 5, nome: 'Noites de vitória', texto: 'Vença 5 guerras das 21h', titulo: 'Estandarte da Vitória' },
    { chave: 'chamas1', grupo: 'Nações', conta: 'chamas', meta: 5, nome: 'Fogo nas mãos', texto: 'Leve a Chama à sua base 5 vezes', titulo: 'Guarda da Chama' },
    { chave: 'mundial1', grupo: 'Nações', conta: 'mundiais', meta: 1, nome: 'O elo mais forte', texto: 'Ajude a derrotar o Forjador da Corrente', titulo: 'Quebra-Correntes' },
    { chave: 'mundial2', grupo: 'Nações', conta: 'mundiais', meta: 10, nome: 'Bigorna partida', texto: 'Ajude a derrotar o Forjador 10 vezes', titulo: 'Ruína do Forjador' },
    { chave: 'masmorras1', grupo: 'Tesouros', conta: 'masmorras', meta: 10, nome: 'Luz no fundo', texto: 'Vença 10 masmorras', titulo: 'Olhos do Abismo' },
    { chave: 'masmorras2', grupo: 'Tesouros', conta: 'masmorras', meta: 100, nome: 'Casa no escuro', texto: 'Vença 100 masmorras', titulo: 'Coração do Abismo' },
    { chave: 'forja1', grupo: 'Tesouros', conta: 'forjas', meta: 10, nome: 'Calor da bigorna', texto: 'Forje 10 vezes no Ferreiro', titulo: 'Braço da Forja' },
    { chave: 'lendario', grupo: 'Tesouros', conta: 'lendarios', meta: 1, nome: 'Peso de lenda', texto: 'Tenha um item lendário', titulo: 'Relíquia Viva' },
    { chave: 'conjunto', grupo: 'Tesouros', conta: 'conjunto', meta: 4, nome: 'Quatro de um só', texto: 'Junte as 4 peças de um conjunto na mesma classe', titulo: 'Herança Antiga' },
    { chave: 'aprendiz', grupo: 'Jornada', conta: 'aprendiz', meta: 1, nome: 'Primeiros passos', texto: 'Complete os primeiros passos', titulo: 'Faísca Nova' },
    { chave: 'cronicas1', grupo: 'Jornada', conta: 'cronicas', meta: 1, nome: 'Quem escuta', texto: 'Complete uma crônica da semana', titulo: 'Ouvido de Orvhal' },
    { chave: 'cronicas2', grupo: 'Jornada', conta: 'cronicas', meta: 8, nome: 'Oito histórias', texto: 'Complete 8 crônicas da semana', titulo: 'Memória de Orvhal' },
    { chave: 'convites1', grupo: 'Nações', conta: 'convites', meta: 3, nome: 'Mais gente na fogueira', texto: 'Traga 3 amigos que cheguem ao nível 5', titulo: 'Voz que Chama' }
  ];
  const conquistaDe = chave => CONQUISTAS.find(c => c.chave === chave);
  const tituloDe = chave => conquistaDe(chave)?.titulo || '';
  const dados = { CONQUISTAS, conquistaDe, tituloDe };
  if (typeof module !== 'undefined') module.exports = dados;
  else global.DADOS_CONQUISTAS = dados;
})(this);
