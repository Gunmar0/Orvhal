// ajustes que o dono muda pelo bot, sem publicar de novo (ficam guardados no banco)
const banco = require('./banco');
const valores = { chanceConjunto: 2,           // % de cair peça de conjunto ao vencer uma masmorra
  chanceMaterial: 40,                          // % de um monstro comum deixar cair o seu material
  tempoChefe: 5,                               // minutos para o Chefe do Campo voltar
  forcaCampo: 100,                             // força extra dos monstros do Campo, em % (0 = todos fracos; src/monstros.js)
  premioCampo: 200,                            // XP e ouro dos Cinzentos longe das bases, em % do normal
  diaMundial: 6, horaMundial: 21 * 60 + 30,    // chefe semanal: dia (0 = domingo, 6 = sábado) e minutos desde a meia-noite
  vidaMundial: 100,                            // % da vida do chefe semanal
  golpesNovos: 1,                              // 1 = o chefe semanal usa correntes, bigorna e elos vivos (0 = só os golpes antigos)
  zonaMundial: 680,                            // tamanho da zona do chefe semanal em volta da Chama
  bonusNacao: 5,                               // % a mais de XP e ouro para a nação campeã da semana
  esperaTroca: 8,                              // segundos sem levar dano para poder trocar de classe (0 = troca sempre)
  alcanceEspada: 85,                           // até onde o golpe comum do Guerreiro acerta (antes 60; o do Mago é 160)
  protecao: 10,                                // até este nível os rivais não atacam (0 desliga)
  horasNivelMax: 0,                            // horas até o nível 50 (0 = ainda não escolhido, src/ritmo.js)
  backupAuto: 1,                               // 1 = manda um backup por dia para o dono
  cronica: 0,                                  // crônica da semana escolhida à mão (0 = segue a ordem)
  cronicaLivre: 0,                             // 1 = as 3 partes já abertas, sem esperar quarta e sexta
  avisoCronica: 0,                             // 1 = o bot avisa todos na segunda-feira sobre a crônica nova
  visitantes: 0 };                             // 1 = deixa entrar pelo navegador, sem conta do Telegram
const PADRAO = { ...valores };
const tabela = banco.preparar('Ajustes', () => banco.consultar('CREATE TABLE IF NOT EXISTS ajustes (chave TEXT PRIMARY KEY, valor REAL)')
  .then(recarregar), true);
async function recarregar() {
  const r = await banco.consultar('SELECT chave, valor FROM ajustes');
  Object.assign(valores, PADRAO);
  for (const l of r.rows) valores[l.chave] = Number(l.valor);
}
async function guardar(chave, valor) {
  await tabela;
  await banco.consultar('INSERT INTO ajustes VALUES ($1, $2) ON CONFLICT (chave) DO UPDATE SET valor = $2', [chave, valor]);
  valores[chave] = valor;
}
module.exports = { tabela, valores, guardar, recarregar };
