// tudo que é guardado no banco de dados (Neon)
const { Pool } = require('pg');
const { NIVEL_MAX, hoje, missoesNovas } = require('./regras');
const inventario = require('./inventario');
const { HISTORIA, NOVA_HISTORIA } = require('../public/historia');

// a senha vem do Render (Environment), nunca do código
const banco = process.env.DATABASE_URL ? new Pool({ connectionString: process.env.DATABASE_URL }) : null;
if (banco) banco.on('error', e => console.error('Banco:', e.message));

const pronto = banco ? banco.query(`CREATE TABLE IF NOT EXISTS fichas (
  telegram_id BIGINT, classe TEXT, nivel INT, xp INT, arma INT, pocoes INT,
  PRIMARY KEY (telegram_id, classe))`)
  .then(() => banco.query('ALTER TABLE fichas ADD COLUMN IF NOT EXISTS ouro INT NOT NULL DEFAULT 0'))
  .then(() => banco.query('ALTER TABLE fichas ADD COLUMN IF NOT EXISTS armadura INT NOT NULL DEFAULT 0'))
  .then(() => banco.query('ALTER TABLE fichas ADD COLUMN IF NOT EXISTS fragmentos INT NOT NULL DEFAULT 0'))
  .then(() => banco.query('ALTER TABLE fichas ADD COLUMN IF NOT EXISTS arma_rara INT NOT NULL DEFAULT 0'))
  .then(() => banco.query('ALTER TABLE fichas ADD COLUMN IF NOT EXISTS armadura_rara INT NOT NULL DEFAULT 0'))
  .then(() => banco.query('ALTER TABLE fichas ADD COLUMN IF NOT EXISTS mochila TEXT'))
  .then(() => banco.query('ALTER TABLE fichas ADD COLUMN IF NOT EXISTS materiais TEXT')) : Promise.resolve();
const prontoNacao = banco ? pronto.then(() => banco.query('CREATE TABLE IF NOT EXISTS nacoes (telegram_id BIGINT PRIMARY KEY, nacao TEXT)')) : Promise.resolve();
prontoNacao.catch(e => console.error('Tabela de nações:', e.message));
async function carregarNacao(telegramId) {
  if (!banco || !telegramId) return null;
  await prontoNacao;
  const r = await banco.query('SELECT nacao FROM nacoes WHERE telegram_id = $1', [telegramId]);
  return r.rows[0] ? r.rows[0].nacao : null;
}
pronto.catch(e => console.error('Não consegui abrir o banco:', e.message));
const nova = () => ({ nivel: 1, xp: 0, arma: 0, pocoes: 0, ouro: 0, armadura: 0, fragmentos: 0, arma_rara: 0, armadura_rara: 0 });

function lerMateriais(texto) {
  try { return JSON.parse(texto) || {}; } catch (e) { return {}; }
}
async function carregar(telegramId) {
  const fichas = { guerreiro: inventario.preparar(nova()), mago: inventario.preparar(nova()) };
  if (!banco || !telegramId) return fichas;
  await pronto;
  const r = await banco.query('SELECT classe, nivel, xp, arma, pocoes, ouro, armadura, fragmentos, arma_rara, armadura_rara, mochila, materiais FROM fichas WHERE telegram_id = $1', [telegramId]);
  for (const { classe, mochila, materiais, ...f } of r.rows) fichas[classe] = inventario.preparar({ ...f, nivel: Math.min(f.nivel, NIVEL_MAX), materiais: lerMateriais(materiais) }, mochila);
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

// portais liberados: uma linha por mapa. Na primeira vez, copia as três tabelas antigas.
const tabelaLiberados = banco ? pronto.then(async () => {
  for (const t of ['portais', 'ermos', 'cidadelas']) await banco.query(`CREATE TABLE IF NOT EXISTS ${t} (telegram_id BIGINT PRIMARY KEY)`);
  await banco.query('CREATE TABLE IF NOT EXISTS liberados (telegram_id BIGINT, mapa INT, PRIMARY KEY (telegram_id, mapa))');
  await banco.query('CREATE TABLE IF NOT EXISTS migracoes (nome TEXT PRIMARY KEY)');
  await banco.query(`WITH primeira AS (INSERT INTO migracoes VALUES ('liberados') ON CONFLICT DO NOTHING RETURNING nome)
    INSERT INTO liberados SELECT antigos.telegram_id, antigos.mapa FROM (
      SELECT telegram_id, 1 AS mapa FROM portais UNION ALL SELECT telegram_id, 2 FROM ermos UNION ALL SELECT telegram_id, 3 FROM cidadelas) antigos
    WHERE EXISTS (SELECT 1 FROM primeira) ON CONFLICT DO NOTHING`);
}) : Promise.resolve();
tabelaLiberados.catch(e => console.error('Tabela de portais:', e.message));
async function carregarLiberados(telegramId) {
  if (!banco || !telegramId) return new Set();
  await tabelaLiberados;
  const r = await banco.query('SELECT mapa FROM liberados WHERE telegram_id = $1', [telegramId]);
  return new Set(r.rows.map(l => l.mapa));
}

const tabelaDiarias = banco ? pronto.then(() => banco.query('CREATE TABLE IF NOT EXISTS diarias (telegram_id BIGINT PRIMARY KEY, dia TEXT, seguidos INT)')) : Promise.resolve();
tabelaDiarias.catch(e => console.error('Tabela de recompensas:', e.message));
async function carregarDiaria(telegramId) {
  if (!banco || !telegramId) return null;
  await tabelaDiarias;
  return (await banco.query('SELECT dia, seguidos FROM diarias WHERE telegram_id = $1', [telegramId])).rows[0] || { dia: '', seguidos: 0 };
}
const salvarDiaria = (telegramId, d) => acompanhar(gravarDiaria(telegramId, d));
async function gravarDiaria(telegramId, { dia, seguidos }) {
  await banco.query('INSERT INTO diarias VALUES ($1, $2, $3) ON CONFLICT (telegram_id) DO UPDATE SET dia = $2, seguidos = $3', [telegramId, dia, seguidos]);
}

// história: um capítulo por mapa, guardado por conta (vale para as duas classes)
const tabelaHistorias = banco ? pronto.then(() => banco.query('CREATE TABLE IF NOT EXISTS historias (telegram_id BIGINT PRIMARY KEY, cap INT NOT NULL, etapa INT NOT NULL, feito INT NOT NULL)')) : Promise.resolve();
tabelaHistorias.catch(e => console.error('Tabela da história:', e.message));
async function carregarHistoria(telegramId) {
  if (!banco || !telegramId) return NOVA_HISTORIA();
  await tabelaHistorias;
  const h = (await banco.query('SELECT cap, etapa, feito FROM historias WHERE telegram_id = $1', [telegramId])).rows[0];
  return h && h.cap >= 0 && h.cap <= HISTORIA.length ? h : NOVA_HISTORIA();
}
async function salvarHistoria(telegramId, { cap, etapa, feito }) {
  await tabelaHistorias;
  await banco.query('INSERT INTO historias VALUES ($1, $2, $3, $4) ON CONFLICT (telegram_id) DO UPDATE SET cap = $2, etapa = $3, feito = $4', [telegramId, cap, etapa, feito]);
}

// ranking das nações e chefe semanal (src/pontos.js e src/mundial.js)
const tabelaPontos = banco ? pronto.then(() => banco.query('CREATE TABLE IF NOT EXISTS pontos_nacoes (semana TEXT, nacao TEXT, origem TEXT, pontos DOUBLE PRECISION NOT NULL, PRIMARY KEY (semana, nacao, origem))')) : Promise.resolve();
tabelaPontos.catch(e => console.error('Tabela de pontos:', e.message));
const tabelaMundial = banco ? pronto.then(async () => {
  await banco.query('CREATE TABLE IF NOT EXISTS chefe_mundial (id TEXT PRIMARY KEY, estado TEXT NOT NULL, fim BIGINT NOT NULL, vida DOUBLE PRECISION, max DOUBLE PRECISION, resultado TEXT)');
  await banco.query('CREATE TABLE IF NOT EXISTS chefe_dano (id TEXT, telegram_id BIGINT, nome TEXT, nacao TEXT, dano DOUBLE PRECISION, premio TEXT, pago BOOLEAN NOT NULL DEFAULT false, PRIMARY KEY (id, telegram_id))');
}) : Promise.resolve();
tabelaMundial.catch(e => console.error('Tabela do chefe semanal:', e.message));

// o reset geral precisa esperar os salvamentos já começados, senão eles regravam dados antigos
const emAndamento = new Set();
let geracao = 0;                                     // aumenta a cada reset
function acompanhar(promessa) {
  emAndamento.add(promessa);
  return promessa.finally(() => emAndamento.delete(promessa));
}
const salvar = j => acompanhar(gravar(j));
async function zerarTudo() {
  geracao++;
  await Promise.allSettled([...emAndamento]);
  if (!banco) return;
  await Promise.all([pronto, prontoNacao, tabelaMissoes, tabelaLiberados, tabelaDiarias, tabelaHistorias, tabelaPontos, tabelaMundial]);
  // um comando só: ou apaga tudo, ou não apaga nada
  const tabelas = ['fichas', 'nacoes', 'missoes', 'liberados', 'diarias', 'historias', 'portais', 'ermos', 'cidadelas', 'pontos_nacoes', 'chefe_mundial', 'chefe_dano'];
  await banco.query(`WITH ${tabelas.map(t => `apaga_${t} AS (DELETE FROM ${t})`).join(', ')} SELECT 1`);
  for (const chave of Object.keys(guardado)) delete guardado[chave];      // ranking
}

async function gravar(j) {
  if (!banco || !j.telegramId) return;
  if (j.abertosMudou) {
    j.abertosMudou = false;
    try {
      await tabelaLiberados;
      for (const mapa of j.abertos)
        await banco.query('INSERT INTO liberados VALUES ($1, $2) ON CONFLICT DO NOTHING', [j.telegramId, mapa]);
    } catch (e) {
      j.abertosMudou = true;
      console.error('Erro ao salvar portais:', e.message);
    }
  }
  if (j.historiaMudou) {
    j.historiaMudou = false;
    try {
      await salvarHistoria(j.telegramId, j.historia);
    } catch (e) {
      j.historiaMudou = true;
      console.error('Erro ao salvar história:', e.message);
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
      await banco.query(`INSERT INTO fichas (telegram_id, classe, nivel, xp, arma, pocoes, ouro, armadura, fragmentos, arma_rara, armadura_rara, mochila, materiais)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        ON CONFLICT (telegram_id, classe) DO UPDATE SET nivel = $3, xp = $4, arma = $5, pocoes = $6, ouro = $7, armadura = $8,
          fragmentos = $9, arma_rara = $10, armadura_rara = $11, mochila = $12, materiais = $13`,
        [j.telegramId, classe, f.nivel, f.xp, f.arma, f.pocoes, f.ouro, f.armadura, f.fragmentos, f.arma_rara, f.armadura_rara, JSON.stringify(f.mochila), JSON.stringify(f.materiais || {})]);
    } catch (e) {
      j.mudou.add(classe);        // tenta de novo depois
      console.error('Erro ao salvar:', e.message);
    }
  }
}

const tabelaNomes = banco ? prontoNacao.then(() => banco.query('CREATE TABLE IF NOT EXISTS nomes (telegram_id BIGINT PRIMARY KEY, nome TEXT)')) : Promise.resolve();
tabelaNomes.catch(e => console.error('Tabela de nomes:', e.message));
async function salvarNome(telegramId, nome) {       // usado só para mostrar no ranking
  if (!banco || !telegramId) return;
  await tabelaNomes;
  await banco.query('INSERT INTO nomes VALUES ($1, $2) ON CONFLICT (telegram_id) DO UPDATE SET nome = $2', [telegramId, nome]);
}

// os 10 melhores (cada jogador aparece uma vez, com a classe mais forte)
const guardado = {};                                // evita consultar o banco a cada toque
async function ranking(nacao) {                     // nacao null = todas
  if (!banco) return [];
  const chave = nacao || 'todos';
  if (guardado[chave] && Date.now() - guardado[chave].quando < 30000) return guardado[chave].linhas;
  await tabelaNomes;
  const r = await banco.query(`SELECT * FROM (
      SELECT DISTINCT ON (f.telegram_id) f.telegram_id, f.classe, f.nivel, f.xp, n.nacao, COALESCE(m.nome, 'Viajante') AS nome
      FROM fichas f JOIN nacoes n ON n.telegram_id = f.telegram_id LEFT JOIN nomes m ON m.telegram_id = f.telegram_id
      WHERE $1::text IS NULL OR n.nacao = $1
      ORDER BY f.telegram_id, f.nivel DESC, f.xp DESC
    ) melhores ORDER BY nivel DESC, xp DESC LIMIT 10`, [nacao]);
  guardado[chave] = { quando: Date.now(), linhas: r.rows };
  return r.rows;
}

async function escolherNacao(telegramId, nacao) {   // vale a primeira escolha
  await banco.query('INSERT INTO nacoes VALUES ($1, $2) ON CONFLICT (telegram_id) DO NOTHING', [telegramId, nacao]);
  return carregarNacao(telegramId);
}

module.exports = { tabelaPontos, tabelaMundial, acompanhar, ativo: !!banco, carregar, carregarNacao, carregarMissoes, carregarLiberados, carregarDiaria, salvarDiaria, carregarHistoria, salvarHistoria: (id, h) => acompanhar(salvarHistoria(id, h)), escolherNacao, salvar, consultar: (texto, valores) => banco.query(texto, valores), salvarNome, ranking, zerarTudo, geracao: () => geracao };
