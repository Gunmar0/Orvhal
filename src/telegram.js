// bot (/start) e conferência de quem é o jogador
const crypto = require('crypto');
const TOKEN = process.env.BOT_TOKEN;   // vem do Render, nunca do código

// ---------- bot do Telegram: comando /start ----------
const SITE = process.env.RENDER_EXTERNAL_URL;      // o Render preenche sozinho
const SEGREDO = TOKEN ? crypto.createHash('sha256').update('webhook' + TOKEN).digest('hex') : '';
const API = process.env.TELEGRAM_API || 'https://api.telegram.org';
async function bot(metodo, dados) {
  try {
    const r = await fetch(`${API}/bot${TOKEN}/${metodo}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados) });
    const resposta = await r.json();
    if (!resposta.ok) console.error('Bot:', metodo, resposta.description);
  } catch (e) {
    console.error('Bot:', metodo, 'sem resposta');   // sem detalhes, para não expor o token
  }
}
function receberDoBot(req, res) {
  if (req.headers['x-telegram-bot-api-secret-token'] !== SEGREDO) { res.writeHead(403); return res.end(); }
  let corpo = '';
  req.on('data', parte => { corpo += parte; if (corpo.length > 100000) req.destroy(); });
  req.on('end', () => {
    res.writeHead(200);
    res.end();
    try {
      const msg = JSON.parse(corpo).message;
      if (!msg || msg.chat.type !== 'private' || !/^\/(start|jogar)/.test(msg.text || '')) return;
      bot('sendMessage', {
        chat_id: msg.chat.id,
        text: `O sol de Orvhal está morrendo, ${msg.from.first_name}.\n\n` +
          'Escolha uma nação, derrote os Cinzentos, cumpra as missões e abra o portal das Criptas.',
        reply_markup: { inline_keyboard: [[{ text: '⚔️ Jogar', web_app: { url: SITE } }]] }
      });
    } catch (e) {
      console.error('Bot: mensagem inválida');
    }
  });
}
if (TOKEN && SITE) bot('setWebhook', { url: SITE + '/telegram', secret_token: SEGREDO, allowed_updates: ['message'] });

function validar(initData) {     // confere a assinatura enviada pelo Telegram
  if (!TOKEN || !initData) return null;
  const dados = new URLSearchParams(initData);
  const hash = dados.get('hash');
  dados.delete('hash');
  const texto = [...dados].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const chave = crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest();
  if (crypto.createHmac('sha256', chave).update(texto).digest('hex') !== hash) return null;
  if (Date.now() / 1000 - Number(dados.get('auth_date')) > 86400) return null;
  try { return JSON.parse(dados.get('user')); } catch (e) { return null; }
}

module.exports = { ativo: !!TOKEN, receberDoBot, validar };
