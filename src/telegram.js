// bot (/start) e conferência de quem é o jogador
const crypto = require('crypto');
const moderacao = require('./moderacao');
const ADMIN = process.env.ADMIN_ID;    // seu número do Telegram, colocado no Render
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
function avisarAdmin(texto) {
  if (TOKEN && ADMIN) bot('sendMessage', { chat_id: ADMIN, text: texto });
}
function comandoAdmin(msg) {               // /meuid para todos; os outros só para você
  const [comando, numero, horas] = String(msg.text || '').trim().split(/\s+/);
  const responder = text => bot('sendMessage', { chat_id: msg.chat.id, text });
  if (comando === '/meuid') return responder(`Seu número do Telegram: ${msg.from.id}`), true;
  if (comando === '/avisos') {            // cada jogador liga ou desliga o aviso da guerra
    require('./aviso').alternar(msg.from.id)
      .then(ligado => responder(ligado ? 'Aviso da guerra ligado.' : 'Aviso da guerra desligado. Mande /avisos para ligar de novo.'))
      .catch(e => { console.error('Avisos:', e.message); responder('Não consegui salvar. Tente de novo.'); });
    return true;
  }
  if (comando === '/testaraviso') {       // manda o aviso só para você
    if (String(msg.from.id) === String(ADMIN)) require('./aviso').enviarPara(msg.chat.id);
    return true;
  }
  if (comando === '/guerra') {             // começa uma guerra de teste, só para você
    if (String(msg.from.id) !== String(ADMIN)) return true;
    const minutos = Math.min(Math.max(Number(numero) || 5, 1), 15);
    require('./guerra').testar(minutos);
    return responder(`Guerra de teste iniciada por ${minutos} min.`), true;
  }
  if (comando !== '/silenciar' && comando !== '/liberar') return false;
  if (String(msg.from.id) !== String(ADMIN)) return true;
  if (!/^\d{1,15}$/.test(numero || '')) return responder(`Use assim: ${comando} número`), true;
  const tempo = comando === '/liberar' ? 0 : Math.min(Number(horas) || 24, 8760);
  moderacao.silenciar(numero, tempo)
    .then(() => responder(tempo ? `Silenciado por ${tempo} h.` : 'Liberado.'))
    .catch(e => { console.error('Silenciar:', e.message); responder('Não consegui salvar. Tente de novo.'); });
  return true;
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
      if (!msg || msg.chat.type !== 'private' || comandoAdmin(msg)) return;
      if (!/^\/(start|jogar)/.test(msg.text || '')) return;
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

module.exports = { bot, site: SITE, ativo: !!TOKEN, receberDoBot, validar, avisarAdmin };
