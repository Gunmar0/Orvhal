// tudo que é guardado no banco de dados (Neon)
const { Pool } = require('pg');
const { NIVEL_MAX, hoje, missoesNovas } = require('./regras');
const inventario = require('./inventario');
const conquistas = require('./conquistas');
const jornada = () => require('./jornada');       // só na hora de usar: ela também usa este arquivo
const { HISTORIA, NOVA_HISTORIA } = require('../public/historia');

// a senha vem do Render (Environment), nunca do código
const banco = process.env.DATABASE_URL ? new Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 10000, query_timeout: 20000 }) : null;
if (banco) banco.on('error', e => console.error('Banco:', e.message));

// prepara tabelas e dados na partida. Se o banco não responder, tenta de novo até conseguir.
// opcional = ninguém precisa disso para entrar no jogo
const preparos = [];
function preparar(nome, tarefa, opcional = false) {
  if (!banco) return Promise.resolve();
  const p = (async () => {
    for (let vez = 1; ; vez++) {
      try { return await tarefa(); } catch (e) {
        if (vez === 1 || vez % 10 === 0) console.error(`${nome} (tentativa ${vez}):`, e.message);
        await new Promise(ok => setTimeout(ok, Math.min(vez, 5) * 1000));
      }
    }
  })();
  const item = { nome, opcional, feito: false };
  preparos.push(item);
  return item.fim = p.then(r => { item.feito = true; return r; });
}
const faltaPreparar = () => preparos.filter(p => !p.feito).map(p => p.nome);
// quem entra espera um pouco; se o banco ainda não voltou, a tela do jogo tenta de novo sozinha
async function esperarPreparo(ms = 8000) {
  const falta = preparos.filter(p => !p.feito && !p.opcional);
  if (!falta.length) return;
  let relogio;
  const limite = new Promise((ok, erro) => { relogio = setTimeout(() => erro(new Error('banco ainda não está pronto')), ms); });
  try { await Promise.race([Promise.all(falta.map(p => p.fim)), limite]); } finally { clearTimeout(relogio); }
}

const pronto = preparar('Fichas', () => banco.query(`CREATE TABLE IF NOT EXISTS fichas (
  telegram_id BIGINT, classe TEXT, nivel INT, xp INT, arma INT, pocoes INT,
  PRIMARY KEY (telegram_id, classe))`)
  .then(() => banco.query('ALTER TABLE fichas ADD COLUMN IF NOT EXISTS ouro INT NOT NULL DEFAULT 0'))
  .then(() => banco.query('ALTER TABLE fichas ADD COLUMN IF NOT EXISTS armadura INT NOT NULL DEFAULT 0'))
  .then(() => banco.query('ALTER TABLE fichas ADD COLUMN IF NOT EXISTS fragmentos INT NOT NULL DEFAULT 0'))
  .then(() => banco.query('ALTER TABLE fichas ADD COLUMN IF NOT EXISTS arma_rara INT NOT NULL DEFAULT 0'))
  .then(() => banco.query('ALTER TABLE fichas ADD COLUMN IF NOT EXISTS armadura_rara INT NOT NULL DEFAULT 0'))
  .then(() => banco.query('ALTER TABLE fichas ADD COLUMN IF NOT EXISTS mochila TEXT'))
  .then(() => banco.query('ALTER TABLE fichas ADD COLUMN IF NOT EXISTS materiais TEXT')));
const prontoNacao = preparar('Nações', () => pronto.then(() => banco.query('CREATE TABLE IF NOT EXISTS nacoes (telegram_id BIGINT PRIMARY KEY, nacao TEXT)')));
async function carregarNacao(telegramId) {
  if (!banco || !telegramId) return null;
  await prontoNacao;
  const r = await banco.query('SELECT nacao FROM nacoes WHERE telegram_id = $1', [telegramId]);
  return r.rows[0] ? r.rows[0].nacao : null;
}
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

const tabelaMissoes = preparar('Missões', () => pronto.then(() => banco.query('CREATE TABLE IF NOT EXISTS missoes (telegram_id BIGINT PRIMARY KEY, progresso TEXT)')));
async function carregarMissoes(telegramId) {
  if (!banco || !telegramId) return missoesNovas();
  await tabelaMissoes;
  const r = await banco.query('SELECT progresso FROM missoes WHERE telegram_id = $1', [telegramId]);
  const m = r.rows[0] && JSON.parse(r.rows[0].progresso);
  return m && m.dia === hoje() ? { ...missoesNovas(), ...m } : missoesNovas();
}

// portais liberados: uma linha por mapa. Na primeira vez, copia as três tabelas antigas.
const tabelaLiberados = preparar('Portais', () => pronto.then(async () => {
  for (const t of ['portais', 'ermos', 'cidadelas']) await banco.query(`CREATE TABLE IF NOT EXISTS ${t} (telegram_id BIGINT PRIMARY KEY)`);
  await banco.query('CREATE TABLE IF NOT EXISTS liberados (telegram_id BIGINT, mapa INT, PRIMARY KEY (telegram_id, mapa))');
  await banco.query('CREATE TABLE IF NOT EXISTS migracoes (nome TEXT PRIMARY KEY)');
  await banco.query(`WITH primeira AS (INSERT INTO migracoes VALUES ('liberados') ON CONFLICT DO NOTHING RETURNING nome)
    INSERT INTO liberados SELECT antigos.telegram_id, antigos.mapa FROM (
      SELECT telegram_id, 1 AS mapa FROM portais UNION ALL SELECT telegram_id, 2 FROM ermos UNION ALL SELECT telegram_id, 3 FROM cidadelas) antigos
    WHERE EXISTS (SELECT 1 FROM primeira) ON CONFLICT DO NOTHING`);
}));
async function carregarLiberados(telegramId) {
  if (!banco || !telegramId) return new Set();
  await tabelaLiberados;
  const r = await banco.query('SELECT mapa FROM liberados WHERE telegram_id = $1', [telegramId]);
  return new Set(r.rows.map(l => l.mapa));
}

const tabelaDiarias = preparar('Recompensas', () => pronto.then(() => banco.query('CREATE TABLE IF NOT EXISTS diarias (telegram_id BIGINT PRIMARY KEY, dia TEXT, seguidos INT)')));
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
const tabelaHistorias = preparar('História', () => pronto.then(() => banco.query('CREATE TABLE IF NOT EXISTS historias (telegram_id BIGINT PRIMARY KEY, cap INT NOT NULL, etapa INT NOT NULL, feito INT NOT NULL)')));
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

// conquistas e título, por conta (src/conquistas.js)
const tabelaConquistas = preparar('Conquistas', () => pronto.then(() => banco.query('CREATE TABLE IF NOT EXISTS conquistas (telegram_id BIGINT PRIMARY KEY, dados TEXT NOT NULL)')));
async function carregarConquistas(telegramId) {
  if (!banco || !telegramId) return conquistas.novas();
  await tabelaConquistas;
  return conquistas.ler((await banco.query('SELECT dados FROM conquistas WHERE telegram_id = $1', [telegramId])).rows[0]?.dados);
}
async function salvarConquistas(telegramId, dados) {
  await tabelaConquistas;
  await banco.query('INSERT INTO conquistas VALUES ($1, $2) ON CONFLICT (telegram_id) DO UPDATE SET dados = $2', [telegramId, JSON.stringify(dados)]);
}

// primeiros passos e crônicas, por conta (src/jornada.js)
const tabelaJornadas = preparar('Jornadas', () => pronto.then(() => banco.query('CREATE TABLE IF NOT EXISTS jornadas (telegram_id BIGINT PRIMARY KEY, dados TEXT NOT NULL)')));
async function carregarJornada(telegramId, veterano) {
  if (!banco || !telegramId) return jornada().ler(null, veterano);
  await tabelaJornadas;
  return jornada().ler((await banco.query('SELECT dados FROM jornadas WHERE telegram_id = $1', [telegramId])).rows[0]?.dados, veterano);
}
async function salvarJornada(telegramId, dados) {
  await tabelaJornadas;
  await banco.query('INSERT INTO jornadas VALUES ($1, $2) ON CONFLICT (telegram_id) DO UPDATE SET dados = $2', [telegramId, JSON.stringify(dados)]);
}

// ranking das nações e chefe semanal (src/pontos.js e src/mundial.js)
const tabelaPontos = preparar('Pontos das nações', () => pronto.then(() => banco.query('CREATE TABLE IF NOT EXISTS pontos_nacoes (semana TEXT, nacao TEXT, origem TEXT, pontos DOUBLE PRECISION NOT NULL, PRIMARY KEY (semana, nacao, origem))')), true);
const tabelaMundial = preparar('Chefe semanal', () => pronto.then(async () => {
  await banco.query('CREATE TABLE IF NOT EXISTS chefe_mundial (id TEXT PRIMARY KEY, estado TEXT NOT NULL, fim BIGINT NOT NULL, vida DOUBLE PRECISION, max DOUBLE PRECISION, resultado TEXT)');
  await banco.query('CREATE TABLE IF NOT EXISTS chefe_dano (id TEXT, telegram_id BIGINT, nome TEXT, nacao TEXT, dano DOUBLE PRECISION, premio TEXT, pago BOOLEAN NOT NULL DEFAULT false, PRIMARY KEY (id, telegram_id))');
}));

// o reset geral precisa esperar os salvamentos já começados, senão eles regravam dados antigos
const emAndamento = new Set();
let geracao = 0;                                     // aumenta a cada reset
function acompanhar(promessa) {
  emAndamento.add(promessa);
  return promessa.finally(() => emAndamento.delete(promessa));
}
// uma gravação de cada vez por conta, na ordem; quem entra espera a última terminar
const filas = new Map();                             // conta -> última gravação pedida
function salvar(j) {
  if (!banco || !j.telegramId) return Promise.resolve();
  const chave = String(j.telegramId);
  const p = acompanhar((filas.get(chave) || Promise.resolve()).then(() => gravar(j)));
  filas.set(chave, p);
  return p.finally(() => { if (filas.get(chave) === p) filas.delete(chave); });
}
const esperarGravacao = telegramId => filas.get(String(telegramId)) || Promise.resolve();
async function zerarTudo() {
  geracao++;
  await Promise.allSettled([...emAndamento]);
  if (!banco) return;
  await Promise.all([pronto, prontoNacao, tabelaMissoes, tabelaLiberados, tabelaDiarias, tabelaHistorias, tabelaConquistas, tabelaJornadas, tabelaPontos, tabelaMundial, require('./convites').tabela]);
  // um comando só: ou apaga tudo, ou não apaga nada
  const tabelas = ['fichas', 'nacoes', 'missoes', 'liberados', 'diarias', 'historias', 'conquistas', 'jornadas', 'convites', 'portais', 'ermos', 'cidadelas', 'pontos_nacoes', 'chefe_mundial', 'chefe_dano'];
  await banco.query(`WITH ${tabelas.map(t => `apaga_${t} AS (DELETE FROM ${t})`).join(', ')} SELECT 1`);
  for (const chave of Object.keys(guardado)) delete guardado[chave];      // ranking
}

// troca os dados de todos de uma vez (restauração): tudo em uma transação
async function trocarTudo(tarefa) {
  geracao++;                                         // quem estava entrando precisa entrar de novo
  await Promise.allSettled([...emAndamento]);
  await Promise.all(preparos.map(p => p.fim));
  const c = await banco.connect();
  try {
    await c.query('BEGIN');
    await tarefa((texto, valores) => c.query(texto, valores));
    await c.query('COMMIT');
  } catch (e) {
    await c.query('ROLLBACK').catch(() => {});
    throw e;
  } finally { c.release(); }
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
  if (j.conquistasMudou) {
    j.conquistasMudou = false;
    try {
      await salvarConquistas(j.telegramId, j.conquistas);
    } catch (e) {
      j.conquistasMudou = true;
      console.error('Erro ao salvar conquistas:', e.message);
    }
  }
  if (j.jornadaMudou) {
    j.jornadaMudou = false;
    try {
      await salvarJornada(j.telegramId, j.jornada);
    } catch (e) {
      j.jornadaMudou = true;
      console.error('Erro ao salvar jornada:', e.message);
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

const tabelaNomes = preparar('Nomes', () => prontoNacao.then(() => banco.query('CREATE TABLE IF NOT EXISTS nomes (telegram_id BIGINT PRIMARY KEY, nome TEXT)')));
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

module.exports = { pronto, trocarTudo, preparar, faltaPreparar, esperarPreparo, esperarGravacao, tabelaPontos, tabelaMundial, tabelaConquistas, tabelaJornadas, carregarJornada, salvarJornada: (id, d) => acompanhar(salvarJornada(id, d)), carregarConquistas, salvarConquistas: (id, d) => acompanhar(salvarConquistas(id, d)), acompanhar, ativo: !!banco, carregar, carregarNacao, carregarMissoes, carregarLiberados, carregarDiaria, salvarDiaria, carregarHistoria, salvarHistoria: (id, h) => acompanhar(salvarHistoria(id, h)), escolherNacao, salvar, consultar: (texto, valores) => banco.query(texto, valores), salvarNome, ranking, zerarTudo, geracao: () => geracao };
