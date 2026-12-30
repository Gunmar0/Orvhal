// moderação do chat: filtro de palavras, bloqueios, denúncias e silenciamento
const banco = require('./banco');

// ---------- filtro ----------
// para proibir mais palavras, é só acrescentar nesta lista (sem acentos)
const PROIBIDAS = ('porra caralho crlh krl merda bosta puta puto putaria fdp pqp vsf tnc vtnc foder foda fodase fudido fuder ' +
  'cu cuzao cuzona buceta bct xoxota piroca rola punheta viado viadinho bicha boiola sapatao traveco ' +
  'arrombado corno cornudo otario babaca escroto desgracado vagabundo vagabunda piranha retardado mongol macaco crioulo').split(' ');
const TROCAS = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' };
const simples = p => p.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[013457@$]/g, c => TROCAS[c]).replace(/(.)\1+/g, '$1');          // "p0rraaa" vira "pora"
const lista = new Set(PROIBIDAS.flatMap(p => [simples(p), simples(p) + 's']));

function filtrar(texto) {                  // só palavras inteiras: "computador" passa
  return texto
    .replace(/(https?:\/\/|www\.|t\.me\/)\S*|\S+\.(com|net|org|br|io|me|ly)\b\S*|@\w{4,}/gi, '[link]')
    .replace(/[\p{L}\p{M}\p{N}@$]+/gu, p => lista.has(simples(p)) ? '*'.repeat(p.length) : p);
}

// ---------- o que fica guardado ----------
const silencios = new Map();               // número do Telegram -> até quando
const pronto = banco.preparar('Moderação', () => banco.consultar('CREATE TABLE IF NOT EXISTS bloqueios (telegram_id BIGINT, bloqueado BIGINT, PRIMARY KEY (telegram_id, bloqueado))')
  .then(() => banco.consultar('CREATE TABLE IF NOT EXISTS denuncias (quando TIMESTAMPTZ DEFAULT now(), denunciante BIGINT, denunciado BIGINT, nome TEXT, texto TEXT)'))
  .then(() => banco.consultar('CREATE TABLE IF NOT EXISTS silenciados (telegram_id BIGINT PRIMARY KEY, ate BIGINT)'))
  .then(recarregar));
async function recarregar() {
  const r = await banco.consultar('SELECT telegram_id, ate FROM silenciados');
  silencios.clear();
  r.rows.forEach(l => silencios.set(String(l.telegram_id), Number(l.ate)));
}

const minutosSilenciado = id => Math.max(0, Math.ceil(((silencios.get(String(id)) || 0) - Date.now()) / 60000));

async function silenciar(id, horas) {      // horas = 0 libera
  const ate = horas ? Date.now() + horas * 3600000 : 0;
  silencios.set(String(id), ate);
  if (!banco.ativo) return;
  await pronto;
  await banco.consultar('INSERT INTO silenciados VALUES ($1, $2) ON CONFLICT (telegram_id) DO UPDATE SET ate = $2', [id, ate]);
}

async function carregarBloqueios(id) {
  if (!banco.ativo || !id) return new Set();
  await pronto;
  const r = await banco.consultar('SELECT bloqueado FROM bloqueios WHERE telegram_id = $1', [id]);
  return new Set(r.rows.map(l => String(l.bloqueado)));
}
async function bloquear(id, outro) {
  if (!banco.ativo || !id) return;
  await pronto;
  await banco.consultar('INSERT INTO bloqueios VALUES ($1, $2) ON CONFLICT DO NOTHING', [id, outro]);
}
async function desbloquearTodos(id) {
  if (!banco.ativo || !id) return;
  await pronto;
  await banco.consultar('DELETE FROM bloqueios WHERE telegram_id = $1', [id]);
}

const recentes = new Map();                // quem denunciou cada um na última hora
async function denunciar(denunciante, fala) {
  const alvo = String(fala.autor), agora = Date.now();
  const quem = recentes.get(alvo) || new Map();
  recentes.set(alvo, quem);
  quem.set(String(denunciante), agora);
  for (const [d, quando] of quem) if (agora - quando > 3600000) quem.delete(d);
  if (banco.ativo) {
    await pronto;
    await banco.consultar('INSERT INTO denuncias (denunciante, denunciado, nome, texto) VALUES ($1, $2, $3, $4)',
      [denunciante, fala.autor, fala.nome, fala.original]);
  }
  // 3 jogadores diferentes em 1 hora: silêncio automático de 1 hora
  const automatico = quem.size >= 3 && !minutosSilenciado(alvo);
  if (automatico) await silenciar(alvo, 1);
  return automatico;
}

module.exports = { recarregar, filtrar, minutosSilenciado, silenciar, carregarBloqueios, bloquear, desbloquearTodos, denunciar };
