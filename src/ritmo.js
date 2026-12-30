// ritmo do jogo: quantas horas de caça até o nível 50 (/ritmo). Até o nível 10 nada muda; depois, cada nível pede mais XP
const { NIVEL_MAX, xpPara: xpBase } = require('./regras');
const banco = require('./banco');
const ajustes = require('./ajustes');
const MINIMO = 7, INICIAL = 60, CALMO = 10;
// estimativa para o guerreiro, só com ataques comuns: 7 h na tabela de public/mapas.js e mais 147,7 h para cada 1 de aumento por nível
const extra = horas => Math.max(0, horas - MINIMO) / 147.7;
const vezes = n => 1 + Math.max(0, n - CALMO) * extra(ajustes.valores.horasNivelMax || MINIMO);
const xpPara = n => Math.round(xpBase(n) * vezes(n));

// muda o ritmo e ajusta o XP já juntado, para a barra de cada jogador ficar na mesma porcentagem. Tudo ou nada.
async function mudar(horas, consultar = banco.consultar) {
  if (banco.ativo) await consultar(`WITH barra AS (
      UPDATE fichas SET xp = floor(xp * (1 + (nivel - ${CALMO}) * $1::float8) / (1 + (nivel - ${CALMO}) * $2::float8)) WHERE nivel > ${CALMO} AND nivel < ${NIVEL_MAX})
    INSERT INTO ajustes VALUES ('horasNivelMax', $3) ON CONFLICT (chave) DO UPDATE SET valor = $3`,
  [extra(horas), extra(ajustes.valores.horasNivelMax || MINIMO), horas]);
  ajustes.valores.horasNivelMax = horas;
}
const conferir = async () => { if (!ajustes.valores.horasNivelMax) await mudar(INICIAL); };      // primeira vez, ou backup de antes do ritmo

if (banco.ativo) banco.preparar('Ritmo', async () => { await Promise.all([ajustes.tabela, banco.pronto]); await conferir(); });
else ajustes.valores.horasNivelMax = INICIAL;

module.exports = { MINIMO, xpBase, xpPara, mudar, conferir };
