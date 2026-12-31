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
async function enviarArquivo(chat, nome, conteudo, legenda) {
  try {
    const form = new FormData();
    form.append('chat_id', String(chat));
    if (legenda) form.append('caption', legenda);
    form.append('document', new Blob([conteudo], { type: 'application/json' }), nome);
    const r = await fetch(`${API}/bot${TOKEN}/sendDocument`, { method: 'POST', body: form });
    return (await r.json()).ok;
  } catch (e) {
    console.error('Bot: arquivo não enviado');
    return false;
  }
}
async function baixarArquivo(id) {         // arquivo que o dono mandou ao bot
  const r = await (await fetch(`${API}/bot${TOKEN}/getFile?file_id=${encodeURIComponent(id)}`)).json().catch(() => ({}));
  if (!r.ok) throw new Error('getFile');
  return (await fetch(`${API}/file/bot${TOKEN}/${r.result.file_path}`)).text();
}
function avisarAdmin(texto) {
  if (TOKEN && ADMIN) bot('sendMessage', { chat_id: ADMIN, text: texto });
}
function comandoAdmin(msg) {               // /meuid para todos; os outros (em admin.js) para você e os moderadores
  const responder = text => bot('sendMessage', { chat_id: msg.chat.id, text });
  if (/^\/meuid/.test(msg.text || '')) return responder(`Seu número do Telegram: ${msg.from.id}`), true;
  if (msg.document && ADMIN && String(msg.from.id) === String(ADMIN)) return require('./admin').receberArquivo(msg.document, { baixar: baixarArquivo, responder }), true;
  return require('./admin').executar(msg, { admin: ADMIN, responder,
    enviarMensagem: (id, text) => bot('sendMessage', { chat_id: id, text }),
    menuDe: (id, comandos) => {                  // lista de comandos na conversa do moderador (null = tirar)
      const scope = { type: 'chat', chat_id: Number(id) };
      if (!comandos) return bot('deleteMyCommands', { scope });
      return bot('setMyCommands', { scope, commands: [{ command: 'start', description: 'abrir o jogo' }, ...comandos] });
    },
    enviarArquivo: (nome, conteudo) => enviarArquivo(msg.chat.id, nome, conteudo) });
}
function receberDoBot(req, res) {
  if (req.headers['x-telegram-bot-api-secret-token'] !== SEGREDO) { res.writeHead(403); return res.end(); }
  let corpo = '';
  req.on('data', parte => { corpo += parte; if (corpo.length > 100000) req.destroy(); });
  req.on('end', async () => {
    res.writeHead(200);
    res.end();
    try {
      const msg = JSON.parse(corpo).message;
      if (!msg || msg.chat.type !== 'private' || comandoAdmin(msg)) return;
      if (!/^\/(start|jogar)/.test(msg.text || '')) return;
      const codigo = /^\/start(?:@\w+)?\s+c_([a-f0-9]{10})$/.exec(msg.text)?.[1];      // veio pelo link de um amigo (src/convites.js)
      const quem = codigo && await require('./convites').registrar(msg.from.id, codigo).catch(e => { console.error('Convite:', e.message); return null; });
      const { CONVITE, CRONICAS } = require('../public/jornada');
      bot('sendMessage', {
        chat_id: msg.chat.id,
        text: `O sol de Orvhal está morrendo, ${msg.from.first_name}.\n\n` +
          (quem ? `🤝 ${quem} chamou você para a luta. Chegue ao nível ${CONVITE.nivel} e vocês dois ganham um prêmio.\n\n` : '') +
          'Escolha uma nação, derrote os Cinzentos e descubra quem acorrentou o sol.\n\n' +
          `📜 Crônica da semana: "${CRONICAS[require('./jornada').agora().n].titulo}"`,
        reply_markup: { inline_keyboard: [[{ text: '⚔️ Jogar', web_app: { url: SITE } }]] }
      });
    } catch (e) {
      console.error('Bot: mensagem inválida');
    }
  });
}
// lista de comandos que aparece no Telegram, só na sua conversa com o bot
if (TOKEN && ADMIN) setImmediate(() => bot('setMyCommands', { scope: { type: 'chat', chat_id: Number(ADMIN) },
  commands: [{ command: 'start', description: 'abrir o jogo' }, { command: 'meuid', description: 'meu número' }, ...require('./admin').menu()] }));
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

// a pessoa veio do Telegram, mas o login não vale mais (passa de 24 h com o jogo aberto)
const vencido = initData => !!TOKEN && !!initData && !validar(initData);

module.exports = { dono: ADMIN, enviarArquivo, vencido, bot, site: SITE, ativo: !!TOKEN, receberDoBot, validar, avisarAdmin };
