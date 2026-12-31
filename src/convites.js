// convite de amigos: cada conta tem um link do bot; quando o amigo chega ao nível combinado, os dois ganham (public/jornada.js)
const crypto = require('crypto');
const { CONVITE } = require('../public/jornada');
const { jogadores, enviar } = require('./estado');
const conquistas = require('./conquistas');
const banco = require('./banco');
const sql = banco.consultar;

// convites.estado: 0 = o amigo abriu o bot pelo link | 1 = chegou ao nível, falta pagar quem convidou | 2 = pago
const tabela = banco.preparar('Convites', async () => {
  await sql('CREATE TABLE IF NOT EXISTS padrinhos (telegram_id BIGINT PRIMARY KEY, codigo TEXT UNIQUE NOT NULL)');
  await sql('CREATE TABLE IF NOT EXISTS convites (convidado BIGINT PRIMARY KEY, padrinho BIGINT NOT NULL, estado INT NOT NULL DEFAULT 0, quando TIMESTAMPTZ NOT NULL DEFAULT now())');
}, true);

// o código é sorteado: o número do Telegram nunca aparece no link
async function link(id) {
  await tabela;
  await sql('INSERT INTO padrinhos VALUES ($1, $2) ON CONFLICT DO NOTHING', [id, crypto.randomBytes(5).toString('hex')]);
  const r = await sql('SELECT codigo FROM padrinhos WHERE telegram_id = $1', [id]);
  return `https://t.me/${CONVITE.bot}?start=c_${r.rows[0].codigo}`;
}
// alguém abriu o bot por um link. Só vale para quem nunca entrou no jogo. Devolve o nome de quem convidou, ou null
async function registrar(id, codigo) {
  if (!banco.ativo) return null;
  await tabela;
  const r = await sql(`INSERT INTO convites (convidado, padrinho) SELECT $1::bigint, p.telegram_id FROM padrinhos p
    WHERE p.codigo = $2 AND p.telegram_id <> $1::bigint AND NOT EXISTS (SELECT 1 FROM nomes WHERE telegram_id = $1::bigint)
    ON CONFLICT DO NOTHING RETURNING padrinho`, [id, codigo]);
  if (!r.rows.length) return null;
  return (await sql('SELECT nome FROM nomes WHERE telegram_id = $1', [r.rows[0].padrinho])).rows[0]?.nome || 'Um herói';
}
async function numeros(id) {
  await tabela;
  const r = await sql('SELECT COUNT(*)::int AS vieram, COUNT(*) FILTER (WHERE estado > 0)::int AS chegaram FROM convites WHERE padrinho = $1', [id]);
  return r.rows[0];
}
async function mostrar(ws, j) {
  if (!banco.ativo || !j.telegramId) return enviar(ws, { amigos: { semConta: true } });
  if (Date.now() - (j.pediuConvite || 0) < 1000) return;
  j.pediuConvite = Date.now();
  try { enviar(ws, { amigos: { link: await link(j.telegramId), ...await numeros(j.telegramId) } }); }
  catch (e) { console.error('Convite:', e.message); enviar(ws, { amigos: { erro: true } }); }
}

// ao entrar: esta conta veio por convite? Há prêmio de amigo esperando? (não atrapalha a entrada se falhar)
function carregar(j) {
  if (!banco.ativo || !j.telegramId) return;
  tabela.then(() => sql(`SELECT EXISTS (SELECT 1 FROM convites WHERE convidado = $1 AND estado = 0) AS veio, EXISTS (SELECT 1 FROM convites WHERE padrinho = $1 AND estado = 1) AS premio`, [j.telegramId]))
    .then(r => { j.convidado = r.rows[0].veio; j.premioConvite = r.rows[0].premio; })
    .catch(e => console.error('Convites:', e.message));
}
function pagar(ws, j, { ouro, fragmentos }, vezes, texto) {
  const classe = j.classe || 'guerreiro', f = j.fichas[classe];
  f.ouro += ouro * vezes;
  f.fragmentos += fragmentos * vezes;
  j.mudou.add(classe);
  banco.salvar(j);
  enviar(ws, { recado: `🤝 ${texto}: +${ouro * vezes} ouro, +${fragmentos * vezes} fragmentos` });
}
const aindaAqui = (ws, j) => jogadores.get(ws) === j;

async function pagarAmigo(ws, j) {             // quem foi convidado chegou ao nível
  const r = await sql('UPDATE convites SET estado = 1 WHERE convidado = $1 AND estado = 0 RETURNING padrinho', [j.telegramId]);
  if (!r.rows.length) return;
  if (!aindaAqui(ws, j)) return void await sql('UPDATE convites SET estado = 0 WHERE convidado = $1 AND estado = 1', [j.telegramId]);
  pagar(ws, j, CONVITE.amigo, 1, `Nível ${CONVITE.nivel}! Prêmio do convite`);
  for (const o of jogadores.values()) if (String(o.telegramId) === String(r.rows[0].padrinho)) o.premioConvite = true;
}
async function pagarPadrinho(ws, j) {
  const r = await sql('UPDATE convites SET estado = 2 WHERE padrinho = $1 AND estado = 1 RETURNING convidado', [j.telegramId]);
  const novos = r.rows.map(l => l.convidado);
  if (!novos.length) return;
  if (!aindaAqui(ws, j)) return void await sql('UPDATE convites SET estado = 1 WHERE convidado = ANY($1::bigint[])', [novos]);
  const pagos = (await sql('SELECT COUNT(*)::int AS n FROM convites WHERE padrinho = $1 AND estado = 2', [j.telegramId])).rows[0].n;
  const vezes = Math.max(0, Math.min(novos.length, CONVITE.maximo - (pagos - novos.length)));       // só os primeiros valem prêmio
  conquistas.contar(j, 'convites', novos.length);
  if (vezes) pagar(ws, j, CONVITE.voce, vezes, novos.length > 1 ? `${novos.length} amigos chegaram ao nível ${CONVITE.nivel}` : `Seu amigo chegou ao nível ${CONVITE.nivel}`);
}
let espera = 0;
function conferir(dt) {
  if ((espera -= dt) > 0) return;
  espera = 2;
  for (const [ws, j] of jogadores) {
    if (!j.ficha || j.vendoConvite) continue;
    const amigo = j.convidado && j.ficha.nivel >= CONVITE.nivel;
    if (!amigo && !j.premioConvite) continue;
    const qual = amigo ? 'convidado' : 'premioConvite';
    j.vendoConvite = true;
    j[qual] = false;
    (amigo ? pagarAmigo : pagarPadrinho)(ws, j)
      .catch(e => { j[qual] = true; console.error('Convite:', e.message); })
      .finally(() => { j.vendoConvite = false; });
  }
}
async function placar() {                      // para o /convites do dono
  await tabela;
  return (await sql(`SELECT COALESCE(n.nome, '?') AS nome, COUNT(*)::int AS vieram, COUNT(*) FILTER (WHERE c.estado > 0)::int AS chegaram
    FROM convites c LEFT JOIN nomes n ON n.telegram_id = c.padrinho GROUP BY c.padrinho, n.nome ORDER BY chegaram DESC, vieram DESC LIMIT 20`)).rows;
}
module.exports = { tabela, mostrar, registrar, carregar, conferir, numeros, placar };
