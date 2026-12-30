// mensagem do bot pouco antes da guerra e do chefe semanal, para quem já abriu o jogo
const banco = require('./banco');
const telegram = require('./telegram');

const TEXTO = '🔥 A guerra começa às 21h! Venha disputar a Chama de Orvhal pela sua nação.';

const tabelas = banco.ativo ? banco.consultar('CREATE TABLE IF NOT EXISTS avisos_enviados (dia TEXT PRIMARY KEY)') : Promise.resolve();
tabelas.catch(e => console.error('Tabelas de aviso:', e.message));

const enviarPara = (id, texto = TEXTO) => telegram.bot('sendMessage', { chat_id: id, text: texto,
  reply_markup: { inline_keyboard: [[{ text: '⚔️ Jogar', web_app: { url: telegram.site } }]] } });

const tentados = new Set();
const avisarGuerra = dia => avisar(dia, TEXTO);
async function avisar(dia, texto) {         // uma única vez para cada "dia", mesmo se o servidor reiniciar
  if (tentados.has(dia) || !telegram.ativo || !banco.ativo) return;
  tentados.add(dia);
  try {
    await tabelas;
    const novo = await banco.consultar('INSERT INTO avisos_enviados VALUES ($1) ON CONFLICT (dia) DO NOTHING RETURNING dia', [dia]);
    if (!novo.rows.length) return;
    await banco.consultar('CREATE TABLE IF NOT EXISTS banidos (telegram_id BIGINT PRIMARY KEY)');
    const r = await banco.consultar('SELECT telegram_id FROM nomes WHERE telegram_id NOT IN (SELECT telegram_id FROM banidos)');
    for (const { telegram_id } of r.rows) {
      await enviarPara(telegram_id, texto);
      await new Promise(ok => setTimeout(ok, 60));     // o Telegram limita mensagens por segundo
    }
    console.log(`Aviso (${dia}) enviado para ${r.rows.length} jogadores`);
  } catch (e) {
    console.error('Aviso:', e.message);
  }
}

module.exports = { avisar, avisarGuerra, enviarPara };
