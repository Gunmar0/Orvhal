// tudo que é guardado no banco de dados (Neon)
const { Pool } = require('pg');
const { hoje, missoesNovas } = require('./regras');

// a senha vem do Render (Environment), nunca do código
const banco = process.env.DATABASE_URL ? new Pool({ connectionString: process.env.DATABASE_URL }) : null;
if (banco) banco.on('error', e => console.error('Banco:', e.message));

const pronto = banco ? banco.query(`CREATE TABLE IF NOT EXISTS fichas (
  telegram_id BIGINT, classe TEXT, nivel INT, xp INT, arma INT, pocoes INT,
  PRIMARY KEY (telegram_id, classe))`)
  .then(() => banco.query('ALTER TABLE fichas ADD COLUMN IF NOT EXISTS ouro INT NOT NULL DEFAULT 0'))
  .then(() => banco.query('ALTER TABLE fichas ADD COLUMN IF NOT EXISTS armadura INT NOT NULL DEFAULT 0')) : Promise.resolve();
const prontoNacao = banco ? pronto.then(() => banco.query('CREATE TABLE IF NOT EXISTS nacoes (telegram_id BIGINT PRIMARY KEY, nacao TEXT)')) : Promise.resolve();
prontoNacao.catch(e => console.error('Tabela de nações:', e.message));
async function carregarNacao(telegramId) {
  if (!banco || !telegramId) return null;
  await prontoNacao;
  const r = await banco.query('SELECT nacao FROM nacoes WHERE telegram_id = $1', [telegramId]);
  return r.rows[0] ? r.rows[0].nacao : null;
}
pronto.catch(e => console.error('Não consegui abrir o banco:', e.message));
const nova = () => ({ nivel: 1, xp: 0, arma: 0, pocoes: 0, ouro: 0, armadura: 0 });

async function carregar(telegramId) {
  const fichas = { guerreiro: nova(), mago: nova() };
  if (!banco || !telegramId) return fichas;
  await pronto;
  const r = await banco.query('SELECT classe, nivel, xp, arma, pocoes, ouro, armadura FROM fichas WHERE telegram_id = $1', [telegramId]);
  for (const { classe, ...f } of r.rows) fichas[classe] = f;
  return fichas;
}

const tabelaMissoes = banco ? pronto.then(() => banco.query('CREATE TABLE IF NOT EXISTS missoes (telegram_id BIGINT PRIMARY KEY, progresso TEXT)')) : Promise.resolve();
tabelaMissoes.catch(e => console.error('Tabela de missões:', e.message));
async function carregarMissoes(telegramId) {
  if (!banco || !telegramId) return missoesNovas();
  await tabelaMissoes;
  const r = await banco.query('SELECT progresso FROM missoes WHERE telegram_id = $1', [telegramId]);
  const m = r.rows[0] && JSON.parse(r.rows[0].progresso);
  return m && m.dia === hoje() ? { ...missoesNovas(), ...m } : missoesNovas();
}

const tabelaPortais = banco ? pronto.then(() => banco.query('CREATE TABLE IF NOT EXISTS portais (telegram_id BIGINT PRIMARY KEY)')) : Promise.resolve();
tabelaPortais.catch(e => console.error('Tabela de portais:', e.message));
async function carregarPortal(telegramId) {
  if (!banco || !telegramId) return false;
  await tabelaPortais;
  const r = await banco.query('SELECT 1 FROM portais WHERE telegram_id = $1', [telegramId]);
  return r.rows.length > 0;
}

async function salvar(j) {
  if (!banco || !j.telegramId) return;
  if (j.portalMudou) {
    j.portalMudou = false;
    try {
      await banco.query('INSERT INTO portais VALUES ($1) ON CONFLICT (telegram_id) DO NOTHING', [j.telegramId]);
    } catch (e) {
      j.portalMudou = true;
      console.error('Erro ao salvar portal:', e.message);
    }
  }
  if (j.missoesMudou) {
    j.missoesMudou = false;
    try {
      await banco.query('INSERT INTO missoes VALUES ($1, $2) ON CONFLICT (telegram_id) DO UPDATE SET progresso = $2',
        [j.telegramId, JSON.stringify(j.missoes)]);
    } catch (e) {
      j.missoesMudou = true;
      console.error('Erro ao salvar missões:', e.message);
    }
  }
  for (const classe of [...j.mudou]) {
    j.mudou.delete(classe);
    const f = j.fichas[classe];
    try {
      await banco.query(`INSERT INTO fichas (telegram_id, classe, nivel, xp, arma, pocoes, ouro, armadura)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT (telegram_id, classe) DO UPDATE SET nivel = $3, xp = $4, arma = $5, pocoes = $6, ouro = $7, armadura = $8`,
        [j.telegramId, classe, f.nivel, f.xp, f.arma, f.pocoes, f.ouro, f.armadura]);
    } catch (e) {
      j.mudou.add(classe);        // tenta de novo depois
      console.error('Erro ao salvar:', e.message);
    }
  }
}

async function escolherNacao(telegramId, nacao) {   // vale a primeira escolha
  await banco.query('INSERT INTO nacoes VALUES ($1, $2) ON CONFLICT (telegram_id) DO NOTHING', [telegramId, nacao]);
  return carregarNacao(telegramId);
}

module.exports = { ativo: !!banco, carregar, carregarNacao, carregarMissoes, carregarPortal, escolherNacao, salvar };
