// cópia de segurança: automática uma vez por dia (na conversa do dono com o bot) e restauração a partir do arquivo
const banco = require('./banco');
const ajustes = require('./ajustes');
const telegram = require('./telegram');
const { hoje, NIVEL_MAX } = require('./regras');
const { jogadores } = require('./estado');

const PROGRESSO = ['nomes', 'nacoes', 'fichas', 'missoes', 'liberados', 'diarias', 'historias', 'conquistas', 'jornadas', 'padrinhos', 'convites', 'pontos_nacoes', 'chefe_mundial', 'chefe_dano', 'ajustes'];
const MODERACAO = ['bloqueios', 'denuncias', 'silenciados', 'banidos', 'moderadores'];     // na restauração, só preenche o que estiver vazio
const AVISO = 'Guarde o arquivo só com você: ele tem os números do Telegram dos jogadores. Não envie ao GitHub.';

async function montar() {                      // se uma tabela falhar, não há cópia pela metade
  for (const j of jogadores.values()) await banco.salvar(j);
  await require('./pontos').guardar();
  const copia = { feitoEm: new Date().toISOString() };
  for (const t of [...PROGRESSO, ...MODERACAO])
    copia[t] = await banco.consultar(`SELECT * FROM ${t}`).then(r => r.rows, e => { if (e.code === '42P01') return []; throw e; });     // 42P01: a tabela ainda não existe
  return { copia, texto: JSON.stringify(copia, null, 1) };
}
async function enviar(enviarArquivo, nome) {
  const { copia, texto } = await montar();
  return enviarArquivo(`${nome}-${hoje()}.json`, texto).then(ok => ok ? copia : null);
}

// ---------- automática ----------
const tabela = banco.preparar('Backup automático', () => banco.consultar('CREATE TABLE IF NOT EXISTS backups_enviados (dia TEXT PRIMARY KEY, quando TIMESTAMPTZ NOT NULL DEFAULT now())'), true);
let fazendo = false;
async function conferir() {                    // uma vez por dia, na primeira vez em que o servidor estiver acordado
  if (fazendo || !banco.ativo || !telegram.ativo || !telegram.dono || !ajustes.valores.backupAuto) return;
  fazendo = true;
  const dia = hoje();
  let meu = false;
  try {
    await tabela;
    meu = (await banco.consultar('INSERT INTO backups_enviados (dia) VALUES ($1) ON CONFLICT DO NOTHING RETURNING dia', [dia])).rows.length > 0;
    if (meu && !await enviar((n, c) => telegram.enviarArquivo(telegram.dono, n, c, `💾 Backup automático de hoje. ${AVISO}`), 'backup-automatico')) throw new Error('arquivo não enviado');
  } catch (e) {
    console.error('Backup automático:', e.message);
    if (meu) await banco.consultar('DELETE FROM backups_enviados WHERE dia = $1', [dia]).catch(() => {});      // tenta de novo na próxima conferência
  } finally { fazendo = false; }
}
setTimeout(() => { conferir(); setInterval(conferir, 5 * 60000).unref(); }, Number(process.env.ESPERA_BACKUP) || 2 * 60000).unref();
async function ultimo() {
  if (!banco.ativo) return null;
  await tabela;
  return (await banco.consultar('SELECT quando FROM backups_enviados ORDER BY quando DESC LIMIT 1')).rows[0]?.quando || null;
}

// ---------- restauração ----------
function ler(texto) {                          // devolve a cópia conferida, ou explica o problema
  let c;
  try { c = JSON.parse(texto); } catch (e) { throw new Error('Esse arquivo não é um backup do jogo (não consegui ler).'); }
  if (!c || typeof c !== 'object' || !Date.parse(c.feitoEm) || !Array.isArray(c.fichas) || !Array.isArray(c.nomes) || !Array.isArray(c.nacoes)) throw new Error('Esse arquivo não é um backup do jogo.');
  if (!c.fichas.length) throw new Error('Esse backup não tem nenhum jogador com progresso.');
  for (const t of [...PROGRESSO, ...MODERACAO]) if (c[t] !== undefined && !(Array.isArray(c[t]) && c[t].every(l => l && typeof l === 'object'))) throw new Error(`A parte "${t}" do backup está com defeito.`);
  if (!c.fichas.every(f => /^\d{1,15}$/.test(String(f.telegram_id)) && ['guerreiro', 'mago'].includes(f.classe) && f.nivel >= 1 && f.nivel <= NIVEL_MAX)) throw new Error('As fichas do backup estão com defeito.');
  return c;
}
const gente = c => new Set(c.fichas.map(f => String(f.telegram_id))).size;

// tudo em uma operação só: ou volta tudo, ou nada muda
const aplicar = copia => banco.trocarTudo(async pedir => {
  for (const t of [...PROGRESSO, ...MODERACAO]) {
    if (!copia[t]) continue;                   // backup antigo, de antes de essa parte existir: não mexe
    if (PROGRESSO.includes(t)) await pedir(`DELETE FROM ${t}`);
    else if ((await pedir(`SELECT 1 FROM ${t} LIMIT 1`)).rows.length) continue;
    if (!copia[t].length) continue;
    const existem = (await pedir('SELECT column_name AS c FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = $1', [t])).rows.map(l => l.c);
    const colunas = existem.filter(c => Object.hasOwn(copia[t][0], c)).join(', ');
    for (let i = 0; i < copia[t].length; i += 1000)
      await pedir(`INSERT INTO ${t} (${colunas}) SELECT ${colunas} FROM json_populate_recordset(NULL::${t}, $1::json)`, [JSON.stringify(copia[t].slice(i, i + 1000))]);
  }
});

module.exports = { AVISO, enviar, conferir, ultimo, ler, gente, aplicar };
