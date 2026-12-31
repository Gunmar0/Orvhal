// comandos do dono do jogo (ADMIN_ID) e dos moderadores, na conversa privada com o bot
// Para criar um novo comando, acrescente um item na lista COMANDOS.
const banco = require('./banco');
const { jogadores, mundo, enviar, vidaMax } = require('./estado');
const moderacao = require('./moderacao');
const grupos = require('./grupo');
const guerra = require('./guerra');
const aviso = require('./aviso');
const raros = require('./raros');
const inventario = require('./inventario');
const ajustes = require('./ajustes');
const historia = require('./historia');
const conquistas = require('./conquistas');
const jornada = require('./jornada');
const convites = require('./convites');
const mundial = require('./mundial');
const pontos = require('./pontos');
const poderes = require('./poderes');
const backup = require('./backup');
const ritmo = require('./ritmo');
const { guardarBau } = require('./itens');
const { MEIO, POR_MAPA, BASES, BLOCO, TAMANHO, livre } = require('./mapa');
const { monstros, criar, refazerCampo, forcaNoCampo } = require('./monstros');
const { MAPAS, TIPOS, NIVEL_MAX, PECAS, MOCHILA, FAIXAS, MATERIAIS, faixaDe, totalDaFaixa, CONJUNTOS, nomeItem } = require('./regras');
const REGIOES = MAPAS.map(m => m.chave);
const LISTA = REGIOES.join('|');
const chefeDe = mapa => mapa * POR_MAPA + POR_MAPA - 1;

const sql = banco.consultar;
const CLASSES = ['guerreiro', 'mago'];
const NACOES = { brasa: 'Brasa', pacto: 'Cinzas', cinzas: 'Cinzas' };
const pausa = ms => new Promise(ok => setTimeout(ok, ms));

const tabela = banco.preparar('Banidos', () => sql('CREATE TABLE IF NOT EXISTS banidos (telegram_id BIGINT PRIMARY KEY)'));
async function banido(id) {
  if (!banco.ativo || !id) return false;
  await tabela;
  return (await sql('SELECT 1 FROM banidos WHERE telegram_id = $1', [id])).rows.length > 0;
}

// ---------- moderadores ----------
const DO_MODERADOR = ['ajuda', 'online', 'jogadores', 'denuncias', 'silenciar', 'liberar', 'expulsar', 'ir'];
const tabelaModeradores = banco.preparar('Moderadores', () => sql('CREATE TABLE IF NOT EXISTS moderadores (telegram_id BIGINT PRIMARY KEY)'), true);
async function moderador(id) {
  if (!banco.ativo || !id) return false;
  await tabelaModeradores;
  return (await sql('SELECT 1 FROM moderadores WHERE telegram_id = $1', [id])).rows.length > 0;
}
async function tirarModerador(id, ctx) {
  if (!await moderador(id)) return false;
  await sql('DELETE FROM moderadores WHERE telegram_id = $1', [id]);
  ctx.menuDe(id, null);
  return true;
}
// o moderador não age contra o dono nem contra outro moderador
async function proteger(j, ctx) {
  if (ctx.mod && (j.id === String(ctx.admin) || await moderador(j.id))) throw new Uso('Você não pode fazer isso com o dono do jogo nem com um moderador.');
}
const numero = (id, ctx) => ctx.mod ? '' : `${id} · `;       // moderador não vê os números do Telegram

// ---------- ajudantes ----------
const igual = t => String(t).normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR');
// troca o nick digitado (pode ter espaços) pelo número do jogador
async function trocarNick(args) {
  if (!args.length || args[0] === 'eu' || /^\d{1,15}$/.test(args[0])) return args;
  const todos = (await sql(`SELECT m.telegram_id AS id, m.nome, n.nacao, (SELECT MAX(nivel) FROM fichas f WHERE f.telegram_id = m.telegram_id) AS nivel
    FROM nomes m LEFT JOIN nacoes n ON n.telegram_id = m.telegram_id`)).rows;
  for (let n = args.length; n > 0; n--) {
    const nick = igual(args.slice(0, n).join(' ').replace(/^@/, ''));
    const achados = todos.filter(t => igual(t.nome) === nick);
    if (achados.length === 1) return [String(achados[0].id), ...args.slice(n)];
    if (achados.length > 1) throw new Uso(`Há mais de um jogador com esse nick. Use o número:\n${achados.map(t => `${t.id} · ${t.nome} · ${NACOES[t.nacao] || 'sem nação'} · nv ${t.nivel || 1}`).join('\n')}`);
  }
  const parecidos = todos.filter(t => igual(t.nome).includes(igual(args[0]))).slice(0, 8).map(t => t.nome);
  throw new Uso(`Não achei esse nick.${parecidos.length ? ` Parecidos: ${parecidos.join(', ')}.` : ' Veja em /jogadores.'}`);
}
const online = id => [...jogadores].filter(([, j]) => String(j.telegramId) === String(id));

// ---------- poderes do dono ----------
// o herói de quem mandou o comando. No terminal do PC (sem bot) não há conta: vale para quem está jogando ali
function meusHerois(ctx) {
  const eles = [...jogadores].filter(([, j]) => j.classe && (ctx.local ? !j.telegramId : String(j.telegramId) === ctx.eu));
  if (!eles.length) throw new Uso('Entre no jogo com um herói primeiro e mande o comando de novo.');
  return ctx.local ? eles.slice(0, 1) : eles;
}
function ligarOuNao(acao, ligado) {
  if (acao === undefined) return !ligado;
  if (!['ligar', 'desligar'].includes(acao)) throw new Uso('Escreva ligar ou desligar.');
  return acao === 'ligar';
}
function mudarPoder(j, novo) {
  const antes = poderes.comPoder(j);
  poderes.mudar(j, novo);
  if (!antes && poderes.comPoder(j)) j.caiu = true;      // solta a Chama: com poderes ele não disputa a guerra
}
function situacao(j) {
  const p = poderes.resumo(j);
  if (!p) return '\n\nNenhum poder ligado: você joga como todo mundo.';
  return `\n\nLigados: ${[p.deus && 'imortal', p.invisivel && 'invisível', p.dano > 1 && `dano x${p.dano}`].filter(Boolean).join(', ')}.\nEnquanto isso você não luta com rivais, não conta na guerra e não soma pontos nem prêmio no Forjador. Para desligar tudo: /poderes desligar`;
}
// tira o jogador do jogo antes de mexer nos dados, para o salvamento automático não desfazer a mudança
async function derrubar(id, motivo) {
  let caiu = false;
  for (const [ws, j] of online(id)) {
    jogadores.delete(ws);
    grupos.sair(j);
    guardarBau(ws, j);
    await banco.salvar(j);
    enviar(ws, { expulso: motivo });
    ws.close(4000);
    caiu = true;
  }
  return caiu;
}
const nota = caiu => caiu ? ' Quem estava jogando precisa reabrir o jogo.' : '';
class Uso extends Error {}                                  // comando escrito errado
function inteiro(texto, min, max) {
  const n = Number(texto);
  if (texto === undefined || !Number.isInteger(n) || n < min || n > max) throw new Uso(`O número deve ser de ${min} a ${max}.`);
  return n;
}
function classeDe(texto) {
  const c = String(texto || '').toLowerCase();
  if (!CLASSES.includes(c)) throw new Uso('A classe é guerreiro ou mago.');
  return c;
}
async function jogadorDe(texto, ctx) {                     // aceita o número ou "eu" (o nick já virou número)
  const id = texto === 'eu' ? ctx.eu : texto;
  if (!/^\d{1,15}$/.test(id || '')) throw new Uso('Informe o nick do jogador (veja em /jogadores) ou "eu".');
  const r = await sql('SELECT nome FROM nomes WHERE telegram_id = $1', [id]);
  if (!r.rows.length) throw new Uso('Não achei esse número entre os jogadores.');
  return { id, nome: r.rows[0].nome };
}
// altera um campo da ficha de uma classe (o nome da coluna vem sempre do código, nunca do que foi digitado)
async function mudarFicha(id, classe, coluna, valor) {
  const caiu = await derrubar(id, 'Sua ficha foi ajustada. Abra o jogo de novo.');
  await sql(`INSERT INTO fichas (telegram_id, classe, nivel, xp, arma, pocoes, ouro, armadura)
    VALUES ($1, $2, 1, 0, 0, 0, 0, 0) ON CONFLICT (telegram_id, classe) DO NOTHING`, [id, classe]);
  await sql(`UPDATE fichas SET ${coluna} = $3 WHERE telegram_id = $1 AND classe = $2`, [id, classe, valor]);
  return caiu;
}
const comandoItem = (coluna, nome, max) => ({ uso: `nick classe valor (0 a ${max})`, texto: `define ${nome}`,
  async fazer([quem, classe, valor], ctx) {
    const j = await jogadorDe(quem, ctx), c = classeDe(classe), n = inteiro(valor, 0, max);
    return `${j.nome} (${c}): ${nome} = ${n}.${nota(await mudarFicha(j.id, c, coluna, n))}`;
  } });

function pecaDe(texto) {
  const p = String(texto || '').toLowerCase();
  if (!PECAS.includes(p)) throw new Uso(`A peça é ${PECAS.join(', ')}.`);
  return p;
}
// altera os itens de uma classe com o jogador fora do jogo
async function mudarMochila(id, classe, mudar) {
  const caiu = await derrubar(id, 'Seus itens foram ajustados. Abra o jogo de novo.');
  const fichas = await banco.carregar(id), f = fichas[classe];
  const resultado = mudar(f);
  inventario.sincronizar(f);
  await banco.salvar({ telegramId: id, fichas, mudou: new Set([classe]) });
  return { caiu, resultado };
}

// história: muda na hora, mesmo com a pessoa jogando
const lerHistoria = async id => online(id)[0]?.[1].historia || banco.carregarHistoria(id);
async function mudarHistoria(id, nova) {
  for (const [, j] of online(id)) { j.historia = { ...nova }; j.historiaMudou = false; }
  await banco.salvarHistoria(id, nova);
  return nova;
}

// conquistas: muda na hora, mesmo com a pessoa jogando
async function lerConquistas(id) {                // no jogo, ou montado a partir do que está guardado
  const j = online(id)[0]?.[1];
  if (j) return j;
  await banco.esperarGravacao(id);
  return { fichas: await banco.carregar(id), historia: await banco.carregarHistoria(id), conquistas: await banco.carregarConquistas(id), jornada: await lerJornada(id) };
}
const numerada = (c, n) => `${n + 1}. ${c.nome} (${c.titulo})`;
async function mudarConquistas([quem, qual], ctx, mudar) {
  const j = await jogadorDe(quem, ctx);
  if (qual === undefined) throw new Uso(`Diga o número da conquista, ou "todas":\n${conquistas.CONQUISTAS.map(numerada).join('\n')}`);
  const lista = qual === 'todas' ? conquistas.CONQUISTAS : [conquistas.CONQUISTAS[inteiro(qual, 1, conquistas.CONQUISTAS.length) - 1]];
  const p = await lerConquistas(j.id), d = p.conquistas;
  for (const c of lista) mudar(d, c);
  if (!d.feitas.includes(d.titulo)) d.titulo = '';
  if (online(j.id).some(([, o]) => o === p)) { p.conquistasMudou = true; await banco.salvar(p); } else await banco.salvarConquistas(j.id, d);
  return { j, p, lista };
}

// primeiros passos e crônicas: muda na hora, mesmo com a pessoa jogando
async function lerJornada(id) {
  const j = online(id)[0]?.[1];
  if (j) return j.jornada;
  await banco.esperarGravacao(id);
  return banco.carregarJornada(id, jornada.ehVeterano(await banco.carregar(id), await banco.carregarHistoria(id)));
}
async function guardarJornada(id, d) {
  const j = online(id)[0]?.[1];
  if (j) { j.jornadaMudou = true; await banco.salvar(j); } else await banco.salvarJornada(id, d);
}
const passoDe = d => d.passo >= jornada.TOTAL ? 'primeiros passos concluídos' : `passo ${d.passo + 1} de ${jornada.TOTAL} (${jornada.PASSOS[d.passo].titulo})`;
const listaCronicas = () => jornada.CRONICAS.map((c, n) => `${n + 1}. ${c.titulo}`).join('\n');

let pedido = null, zerando = false;       // confirmação do /resetgeral
const enviarBackup = (ctx, nome) => backup.enviar(ctx.enviarArquivo, nome).catch(e => { console.error('Backup:', e.message); return null; });

// restauração: o dono manda o arquivo do backup ao bot, confere o resumo e confirma com o código
let guardada = null;                      // { copia, codigo, ate }
async function receberArquivo(arquivo, { baixar, responder }) {
  try {
    if (!banco.ativo) return responder('Sem banco de dados.');
    if (!/\.json$/i.test(arquivo.file_name || '')) return responder('Para restaurar, envie o arquivo .json que o bot mandou no backup.');
    if (arquivo.file_size > 19000000) return responder('O arquivo passa de 19 MB, e o Telegram não deixa o bot baixar.');
    const copia = backup.ler(await baixar(arquivo.file_id).catch(() => { throw new Error('Não consegui baixar o arquivo. Tente de novo.'); }));
    guardada = { copia, codigo: String(1000 + Math.floor(Math.random() * 9000)), ate: Date.now() + 10 * 60000 };
    const agora = (await sql('SELECT COUNT(DISTINCT telegram_id) AS n FROM fichas')).rows[0].n;
    const melhores = [...copia.fichas].sort((a, b) => b.nivel - a.nivel).slice(0, 3).map(f => `${copia.nomes.find(n => String(n.telegram_id) === String(f.telegram_id))?.nome || 'Viajante'} nv ${f.nivel}`);
    responder(`📦 Backup de ${new Date(copia.feitoEm).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}\n${backup.gente(copia)} jogador(es) com progresso (hoje são ${agora}). Maiores níveis: ${melhores.join(', ')}.\n\nRestaurar TROCA o progresso de todos pelo que está no arquivo. O que foi feito depois dessa data se perde. Banidos, silenciados e moderadores atuais continuam. Antes, o bot manda um backup do estado de agora.\n\nPara confirmar em até 10 minutos, envie:\n/restaurar ${guardada.codigo}`);
  } catch (e) { responder(e.message); }
}
async function esvaziar(motivo) {         // tira todos do jogo, já salvando
  for (const id of new Set([...jogadores.values()].map(j => j.telegramId))) if (id) await derrubar(String(id), motivo);
  for (const [ws] of jogadores) { jogadores.delete(ws); ws.close(4000); }      // visitantes
}

// ---------- os comandos ----------
const COMANDOS = {
  ajuda: { grupo: 'Consultar', uso: '', texto: 'mostra esta lista', fazer: async (args, ctx) => ajuda(ctx.mod) },
  jogadores: { grupo: 'Consultar', uso: '[nome]', texto: 'lista jogadores e números', async fazer(args, ctx) {
    const busca = args.join(' ');
    const r = await sql(`SELECT m.telegram_id AS id, m.nome, n.nacao, (SELECT MAX(nivel) FROM fichas f WHERE f.telegram_id = m.telegram_id) AS nivel
      FROM nomes m LEFT JOIN nacoes n ON n.telegram_id = m.telegram_id
      WHERE $1 = '' OR POSITION(LOWER($1) IN LOWER(m.nome)) > 0 ORDER BY 4 DESC NULLS LAST, 2`, [busca]);
    if (!r.rows.length) return 'Ninguém encontrado.';
    const linhas = r.rows.slice(0, 40).map(l => `${numero(l.id, ctx)}${l.nome} · ${NACOES[l.nacao] || 'sem nação'} · nv ${l.nivel || 1}${online(l.id).length ? ' · 🟢' : ''}`);
    return `${r.rows.length} jogador(es):\n${linhas.join('\n')}${r.rows.length > 40 ? '\n… use /jogadores nome para procurar' : ''}`;
  } },
  online: { grupo: 'Consultar', uso: '', texto: 'quem está jogando agora', async fazer(args, ctx) {
    const lista = [...jogadores.values()].map(j => `${numero(j.telegramId || 'visitante', ctx)}${j.nome} · ${NACOES[j.nacao] || '-'} · ${j.classe ? `${j.classe} nv ${j.ficha.nivel}` : 'no menu'}${j.mapa >= 10 ? ' · masmorra' : j.mapa ? ` · ${MAPAS[j.mapa].nome}` : ''}${j.classe && j.mapa < 10 ? ` (x ${Math.floor(j.x / BLOCO)}, y ${Math.floor(j.y / BLOCO)})` : ''}`);
    return lista.length ? `${lista.length} online:\n${lista.join('\n')}` : 'Ninguém online.';
  } },
  jogador: { grupo: 'Consultar', uso: 'nick', texto: 'mostra a ficha completa', async fazer([quem], ctx) {
    const j = await jogadorDe(quem, ctx);
    for (const [, o] of online(j.id)) await banco.salvar(o);
    const nacao = await banco.carregarNacao(j.id), abertos = await banco.carregarLiberados(j.id), fichas = await banco.carregar(j.id);
    const linhas = CLASSES.map(c => { const f = fichas[c]; return `${c}: nv ${f.nivel} (${f.xp} XP) · ouro ${f.ouro} · arma +${f.arma} · armadura +${f.armadura} · poções ${f.pocoes} · fragmentos ${f.fragmentos} · itens: ${f.mochila.length} (veja /inventario)`; });
    const mudo = moderacao.minutosSilenciado(j.id);
    return `${j.nome} · ${j.id}\n${NACOES[nacao] || 'sem nação'} · ${online(j.id).length ? 'online' : 'offline'} · portais: ${MAPAS.filter((_, i) => abertos.has(i)).map(m => m.chave).join(', ') || 'nenhum'}${mudo ? ` · silenciado ${mudo} min` : ''}${await banido(j.id) ? ' · BANIDO' : ''}\n${linhas.join('\n')}`;
  } },
  saude: { grupo: 'Consultar', uso: '', texto: 'mostra se o servidor e o banco estão bem', async fazer(args, ctx) {
    const min = Math.floor(process.uptime() / 60), inicio = Date.now();
    let estado = 'não usado neste servidor';
    if (banco.ativo) {
      let relogio;
      const limite = new Promise((ok, erro) => { relogio = setTimeout(erro, 5000, new Error('demorou')); });
      estado = await Promise.race([sql('SELECT 1'), limite]).then(() => `respondeu em ${Date.now() - inicio} ms`, () => '⚠️ não respondeu');
      clearTimeout(relogio);
    }
    const falta = banco.faltaPreparar();
    const rapidos = [...jogadores.values()].filter(j => j.apressado >= 20).sort((a, b) => b.apressado - a.apressado).slice(0, 5);
    return `Servidor ligado há ${Math.floor(min / 60)} h ${min % 60} min · ${jogadores.size} online\nBanco: ${estado}` +
      (falta.length ? `\nAinda preparando: ${falta.join(', ')}` : '') +
      (rapidos.length ? `\n\nTentaram andar rápido demais (pode ser só internet ruim):\n${rapidos.map(j => `${j.nome}: ${j.apressado} vezes`).join('\n')}` : '');
  } },
  denuncias: { grupo: 'Consultar', uso: '', texto: 'últimas 10 denúncias do chat', async fazer(args, ctx) {
    const r = await sql('SELECT denunciado, nome, texto FROM denuncias ORDER BY quando DESC LIMIT 10');
    return r.rows.length ? r.rows.map(l => `${numero(l.denunciado, ctx)}${l.nome}: ${l.texto}`).join('\n') : 'Nenhuma denúncia.';
  } },

  nacao: { grupo: 'Personagem', uso: 'nick brasa|cinzas', texto: 'troca a nação (mantém o progresso)', async fazer([quem, nacao], ctx) {
    const j = await jogadorDe(quem, ctx), n = String(nacao || '').toLowerCase();
    if (!Object.hasOwn(NACOES, n)) throw new Uso('A nação é brasa ou cinzas.');
    const caiu = await derrubar(j.id, 'Sua nação mudou. Abra o jogo de novo.');
    await sql('INSERT INTO nacoes VALUES ($1, $2) ON CONFLICT (telegram_id) DO UPDATE SET nacao = $2', [j.id, n === 'cinzas' ? 'pacto' : n]);
    return `${j.nome} agora é ${NACOES[n]}.${nota(caiu)}`;
  } },
  nivel: { grupo: 'Personagem', uso: 'nick classe nível', texto: 'define o nível (1 a 50)', async fazer([quem, classe, valor], ctx) {
    const j = await jogadorDe(quem, ctx), c = classeDe(classe), n = inteiro(valor, 1, 50);
    const caiu = await mudarFicha(j.id, c, 'nivel', n);
    await sql('UPDATE fichas SET xp = 0 WHERE telegram_id = $1 AND classe = $2', [j.id, c]);
    return `${j.nome} (${c}): nível ${n}.${nota(caiu)}`;
  } },
  ouro: { grupo: 'Personagem', uso: 'nick classe valor', texto: 'soma ouro (use -100 para tirar)', async fazer([quem, classe, valor], ctx) {
    const j = await jogadorDe(quem, ctx), c = classeDe(classe), n = inteiro(valor, -1000000, 1000000);
    const caiu = await derrubar(j.id, 'Sua ficha foi ajustada. Abra o jogo de novo.');
    const atual = (await banco.carregar(j.id))[c].ouro, novo = Math.max(0, atual + n);
    await mudarFicha(j.id, c, 'ouro', novo);
    return `${j.nome} (${c}): ouro ${atual} → ${novo}.${nota(caiu)}`;
  } },
  arma: { grupo: 'Personagem', ...comandoItem('arma', 'arma', 25) },
  armadura: { grupo: 'Personagem', ...comandoItem('armadura', 'armadura', 15) },
  pocoes: { grupo: 'Personagem', ...comandoItem('pocoes', 'poções', 5) },
  portal: { grupo: 'Personagem', uso: `nick ${REGIOES.slice(1).join('|')} abrir|fechar`, texto: 'libera ou bloqueia o portal de um mapa', async fazer([quem, regiao, acao], ctx) {
    const j = await jogadorDe(quem, ctx), mapa = REGIOES.indexOf(regiao);
    if (mapa < 1) throw new Uso(`O mapa é ${REGIOES.slice(1).join(', ')}.`);
    if (!['abrir', 'fechar'].includes(acao)) throw new Uso('Use abrir ou fechar.');
    const caiu = await derrubar(j.id, 'Sua ficha foi ajustada. Abra o jogo de novo.');
    await banco.carregarLiberados(j.id);         // garante que a tabela existe
    await sql(acao === 'abrir' ? 'INSERT INTO liberados VALUES ($1, $2) ON CONFLICT DO NOTHING' : 'DELETE FROM liberados WHERE telegram_id = $1 AND mapa = $2', [j.id, mapa]);
    return `${j.nome}: portal de ${MAPAS[mapa].nome} ${acao === 'abrir' ? 'aberto' : 'fechado'}.${nota(caiu)}`;
  } },
  fragmentos: { grupo: 'Personagem', uso: 'nick classe valor', texto: 'soma fragmentos (use -10 para tirar)', async fazer([quem, classe, valor], ctx) {
    const j = await jogadorDe(quem, ctx), c = classeDe(classe), n = inteiro(valor, -100000, 100000);
    const caiu = await derrubar(j.id, 'Sua ficha foi ajustada. Abra o jogo de novo.');
    const atual = (await banco.carregar(j.id))[c].fragmentos, novo = Math.max(0, atual + n);
    await mudarFicha(j.id, c, 'fragmentos', novo);
    return `${j.nome} (${c}): fragmentos ${atual} → ${novo}.${nota(caiu)}`;
  } },
  raro: { grupo: 'Itens', uso: 'nick classe peça 0-3', texto: 'define o item equipado (0 nenhum, 1 raro, 2 épico, 3 lendário)', async fazer([quem, classe, peca, valor], ctx) {
    const j = await jogadorDe(quem, ctx), c = classeDe(classe), p = pecaDe(peca), n = inteiro(valor, 0, 3);
    const { caiu } = await mudarMochila(j.id, c, f => {
      const item = inventario.equipado(f, p);
      if (!n) f.mochila = f.mochila.filter(i => i !== item);
      else if (item) item.grau = n;
      else inventario.adicionar(f, p, n);
    });
    return `${j.nome} (${c}): ${n ? nomeItem(c, p, n) + ' equipado' : 'sem ' + p + ' equipado'}.${nota(caiu)}`;
  } },
  inventario: { grupo: 'Itens', uso: 'nick', texto: 'mostra os itens do jogador', async fazer([quem], ctx) {
    const j = await jogadorDe(quem, ctx);
    for (const [, o] of online(j.id)) await banco.salvar(o);
    const fichas = await banco.carregar(j.id);
    return `Itens de ${j.nome}\n\n` + CLASSES.map(c => {
      const f = fichas[c];
      const linhas = f.mochila.map(i => `nº ${i.id} · ${nomeItem(c, i.peca, i.grau, i.conj)}${i.eq ? ' (equipado)' : ''}`);
      const mats = Object.entries(f.materiais).map(([t, n]) => `${MATERIAIS[t]} × ${n}`).join(', ');
      return `${c} (mochila ${inventario.guardados(f)}/${MOCHILA}):\n${linhas.join('\n') || 'nenhum item'}${mats ? `\nmateriais: ${mats}` : ''}`;
    }).join('\n\n');
  } },
  daritem: { grupo: 'Itens', uso: 'nick classe peça 1-3', texto: 'dá um item (1 raro, 2 épico, 3 lendário)', async fazer([quem, classe, peca, valor], ctx) {
    const j = await jogadorDe(quem, ctx), c = classeDe(classe), p = pecaDe(peca), n = inteiro(valor, 1, 3);
    const { caiu, resultado } = await mudarMochila(j.id, c, f => inventario.adicionar(f, p, n));
    return resultado ? `${j.nome} (${c}) recebeu ${nomeItem(c, p, n)}.${nota(caiu)}` : `A mochila de ${j.nome} está cheia.${nota(caiu)}`;
  } },
  tiraritem: { grupo: 'Itens', uso: 'nick classe número', texto: 'remove um item (o número aparece em /inventario)', async fazer([quem, classe, valor], ctx) {
    const j = await jogadorDe(quem, ctx), c = classeDe(classe), n = inteiro(valor, 1, 1000000);
    const { caiu, resultado } = await mudarMochila(j.id, c, f => {
      const item = f.mochila.find(i => i.id === n);
      if (item) f.mochila.splice(f.mochila.indexOf(item), 1);
      return item;
    });
    return resultado ? `${nomeItem(c, resultado.peca, resultado.grau, resultado.conj)} removido de ${j.nome}.${nota(caiu)}` : `Não há item nº ${n}. Veja em /inventario.${nota(caiu)}`;
  } },
  zerardiaria: { grupo: 'Personagem', uso: 'nick', texto: 'libera a recompensa diária de novo (volta ao dia 1)', async fazer([quem], ctx) {
    const j = await jogadorDe(quem, ctx);
    const caiu = await derrubar(j.id, 'Sua recompensa foi liberada. Abra o jogo de novo.');
    await banco.carregarDiaria(j.id);
    await sql('DELETE FROM diarias WHERE telegram_id = $1', [j.id]);
    return `Recompensa diária de ${j.nome} liberada.${nota(caiu)}`;
  } },
  zerarmissoes: { grupo: 'Personagem', uso: 'nick', texto: 'libera as missões de hoje de novo', async fazer([quem], ctx) {
    const j = await jogadorDe(quem, ctx);
    const caiu = await derrubar(j.id, 'Suas missões foram reiniciadas. Abra o jogo de novo.');
    await sql('DELETE FROM missoes WHERE telegram_id = $1', [j.id]);
    return `Missões de ${j.nome} zeradas.${nota(caiu)}`;
  } },
  apagar: { grupo: 'Personagem', uso: 'nick confirmar', texto: 'apaga o personagem (sem volta)', async fazer([quem, certeza], ctx) {
    const j = await jogadorDe(quem, ctx);
    if (certeza !== 'confirmar') return `Isso apaga nível, ouro, itens, nação, missões e conquistas de ${j.nome}, sem volta.\nPara confirmar: /apagar ${j.id} confirmar`;
    const caiu = await derrubar(j.id, 'Seu personagem foi reiniciado. Abra o jogo de novo.');
    await Promise.all([banco.tabelaMundial, banco.tabelaConquistas, banco.tabelaJornadas]);
    for (const t of ['jornadas', 'conquistas', 'fichas', 'missoes', 'liberados', 'diarias', 'nacoes', 'chefe_dano']) await sql(`DELETE FROM ${t} WHERE telegram_id = $1`, [j.id]);
    await tirarModerador(j.id, ctx);
    return `Personagem de ${j.nome} apagado.${nota(caiu)}`;
  } },

  silenciar: { grupo: 'Moderação', uso: 'nick [horas]', texto: 'cala no chat (padrão 24 h)', async fazer([quem, horas], ctx) {
    const j = await jogadorDe(quem, ctx), h = horas === undefined ? 24 : inteiro(horas, 1, 8760);
    await proteger(j, ctx);
    await moderacao.silenciar(j.id, h);
    return `${j.nome} silenciado por ${h} h.`;
  } },
  liberar: { grupo: 'Moderação', uso: 'nick', texto: 'tira o silêncio', async fazer([quem], ctx) {
    const j = await jogadorDe(quem, ctx);
    await moderacao.silenciar(j.id, 0);
    return `${j.nome} liberado.`;
  } },
  expulsar: { grupo: 'Moderação', uso: 'nick', texto: 'desconecta (pode voltar)', async fazer([quem], ctx) {
    const j = await jogadorDe(quem, ctx);
    await proteger(j, ctx);
    return await derrubar(j.id, 'Você foi desconectado pelo administrador.') ? `${j.nome} desconectado.` : `${j.nome} não está online.`;
  } },
  levar: { grupo: 'Personagem', uso: `nick ${LISTA}`, texto: 'leva quem está jogando para a base de uma região', async fazer([quem, regiao], ctx) {
    const j = await jogadorDe(quem, ctx), mapa = REGIOES.indexOf(regiao);
    if (mapa < 0) throw new Uso(`A região é ${REGIOES.join(', ')}.`);
    const alvos = online(j.id).filter(([, o]) => o.classe);
    if (!alvos.length) return `${j.nome} não está no jogo agora.`;
    for (const [ws, o] of alvos) {
      o.mapa = mapa;
      if (o.morto) { o.morto = null; o.vida = vidaMax(o); }
      o.caiu = true;                            // solta a Chama, se estiver com ela
      Object.assign(o, BASES[o.nacao]);
      o.ignorar = Date.now() + 500;
      enviar(ws, { levado: true });
    }
    return `${j.nome} foi levado para ${regiao}.`;
  } },
  reviver: { grupo: 'Personagem', uso: 'nick', texto: 'levanta quem está caído, no mesmo lugar', async fazer([quem], ctx) {
    const j = await jogadorDe(quem, ctx);
    if (ctx.mod && j.id !== ctx.eu) throw new Uso('Moderador só pode usar /reviver em si mesmo.');
    const caidos = online(j.id).filter(([, o]) => o.morto);
    if (!caidos.length) return `${j.nome} não está caído.`;
    for (const [, o] of caidos) {
      o.morto = null;
      o.vida = vidaMax(o);
      o.ignorar = Date.now() + 500;
    }
    return `${j.nome} foi revivido no lugar onde caiu.`;
  } },
  ir: { grupo: 'Personagem', uso: 'nick x y', texto: 'leva quem está jogando ao ponto x,y do mapa em que está', async fazer([quem, tx, ty], ctx) {
    const j = await jogadorDe(quem, ctx);
    if (ctx.mod && j.id !== ctx.eu) throw new Uso('Moderador só pode usar /ir em si mesmo.');
    if (ctx.mod && guerra.emGuerra()) throw new Uso('Durante a guerra o moderador não pode usar /ir.');
    const c = inteiro(tx, 1, TAMANHO - 2), l = inteiro(ty, 1, TAMANHO - 2);
    const alvos = online(j.id).filter(([, o]) => o.classe && o.mapa < 10);
    if (!alvos.length) return `${j.nome} não está em um mapa agora.`;
    const x = c * BLOCO + 24, y = l * BLOCO + 24;
    if (alvos.some(([, o]) => !livre(x, y, o.mapa))) throw new Uso('Há um obstáculo nesse ponto. Tente um número ao lado.');
    for (const [ws, o] of alvos) {
      if (o.morto) { o.morto = null; o.vida = vidaMax(o); }
      o.caiu = true;                            // solta a Chama, se estiver com ela
      Object.assign(o, { x, y });
      o.ignorar = Date.now() + 500;
      enviar(ws, { levado: { x, y } });
    }
    return `${j.nome} foi levado para x ${c}, y ${l}.`;
  } },
  deus: { grupo: 'Poderes do dono', uso: '[ligar|desligar]', texto: 'você não leva dano de nada', async fazer([acao], ctx) {
    const eles = meusHerois(ctx), liga = ligarOuNao(acao, poderes.imortal(eles[0][1]));
    for (const [, j] of eles) {
      mudarPoder(j, { deus: liga });
      if (!liga) continue;
      if (j.morto) { j.morto = null; j.ignorar = Date.now() + 500; }      // levanta onde caiu
      j.vida = vidaMax(j);
    }
    return `Imortal ${liga ? 'LIGADO: nada tira a sua vida.' : 'desligado.'}${situacao(eles[0][1])}`;
  } },
  invisivel: { grupo: 'Poderes do dono', uso: '[ligar|desligar]', texto: 'jogadores não veem você e monstros não atacam', async fazer([acao], ctx) {
    const eles = meusHerois(ctx), liga = ligarOuNao(acao, poderes.invisivel(eles[0][1]));
    for (const [, j] of eles) mudarPoder(j, { invisivel: liga });
    return `Invisível ${liga ? 'LIGADO: os jogadores não veem você e os monstros não atacam. Seus golpes e o que você escrever no chat ainda aparecem.' : 'desligado.'}${situacao(eles[0][1])}`;
  } },
  dano: { grupo: 'Poderes do dono', uso: '[1 a 100]', texto: 'multiplica o seu dano (sem número, liga ou desliga o x10)', async fazer([valor], ctx) {
    const eles = meusHerois(ctx), vezes = valor === undefined ? (poderes.vezes(eles[0][1]) > 1 ? 1 : 10) : inteiro(String(valor).replace(/^x/i, ''), 1, 100);
    for (const [, j] of eles) mudarPoder(j, { dano: vezes });
    return `Seu dano agora é ${vezes === 1 ? 'o normal.' : `x${vezes}.`}${situacao(eles[0][1])}`;
  } },
  poderes: { grupo: 'Poderes do dono', uso: '[desligar]', texto: 'mostra os poderes ligados, ou desliga todos', async fazer([acao], ctx) {
    const eles = meusHerois(ctx);
    if (acao !== undefined && acao !== 'desligar') throw new Uso('Para desligar tudo, escreva desligar.');
    if (acao) for (const [, j] of eles) mudarPoder(j, { deus: false, invisivel: false, dano: 1 });
    return situacao(eles[0][1]).trim();
  } },
  teleporte: { grupo: 'Poderes do dono', uso: 'jogador', texto: 'leva você até quem está jogando, em qualquer mapa', async fazer(args, ctx) {
    const eles = meusHerois(ctx), eu = eles[0][1], nick = args.join(' ').replace(/^@/, '');
    if (!nick) throw new Uso('Diga o nick de quem você quer encontrar. Veja em /online.');
    const gente = [...jogadores.values()].filter(j => j.classe && !eles.some(([, e]) => e === j));
    let achados = gente.filter(j => igual(j.nome) === igual(nick) || String(j.telegramId) === nick);
    if (!achados.length) achados = gente.filter(j => igual(j.nome).startsWith(igual(nick)));      // o começo do nick já serve
    if (!achados.length) throw new Uso(`Não achei ${nick} jogando agora. Veja em /online.`);
    if (achados.length > 1) throw new Uso(`Há mais de um: ${achados.slice(0, 8).map(j => j.telegramId ? `${j.telegramId} · ${j.nome}` : j.nome).join(', ')}. Use o nick completo ou o número.`);
    const [alvo] = achados;
    if (alvo.mapa >= 10) return `${alvo.nome} está em uma masmorra. Não dá para entrar no meio da sala do grupo.`;
    // ao lado dele; se houver obstáculo, no mesmo ponto
    const lado = [[40, 0], [-40, 0], [0, 40], [0, -40]].map(([a, b]) => ({ x: alvo.x + a, y: alvo.y + b })).find(p => livre(p.x, p.y, alvo.mapa)) || { x: alvo.x, y: alvo.y };
    for (const [ws, j] of eles) {
      if (j.mapa >= 10) guardarBau(ws, j);        // saiu da masmorra: o baú não se perde
      if (j.morto) { j.morto = null; j.vida = vidaMax(j); }
      j.caiu = true;                              // solta a Chama, se estiver com ela
      Object.assign(j, lado, { mapa: alvo.mapa });
      j.ignorar = Date.now() + 500;
      enviar(ws, { mapa: j.mapa, levado: { ...lado, texto: `Você foi até ${alvo.nome}` } });
    }
    return `Você está ao lado de ${alvo.nome} (${MAPAS[alvo.mapa].nome}).${poderes.invisivel(eu) ? '' : ' Para chegar sem ser visto, use antes /invisivel.'}`;
  } },
  moderador: { grupo: 'Moderação', uso: 'nick', texto: 'nomeia um moderador', async fazer([quem], ctx) {
    const j = await jogadorDe(quem, ctx);
    if (j.id === String(ctx.admin)) throw new Uso('Você já é o dono do jogo.');
    if (await banido(j.id)) throw new Uso('Esse jogador está banido.');
    await tabelaModeradores;
    await sql('INSERT INTO moderadores VALUES ($1) ON CONFLICT (telegram_id) DO NOTHING', [j.id]);
    ctx.menuDe(j.id, menu(true));
    ctx.enviarMensagem(j.id, `Você agora é moderador de Cinzas de Orvhal. Envie aqui /ajuda para ver seus comandos.`);
    return `${j.nome} agora é moderador.`;
  } },
  tirarmoderador: { grupo: 'Moderação', uso: 'nick', texto: 'remove um moderador', async fazer([quem], ctx) {
    const j = await jogadorDe(quem, ctx);
    return await tirarModerador(j.id, ctx) ? `${j.nome} não é mais moderador.` : `${j.nome} não é moderador.`;
  } },
  moderadores: { grupo: 'Moderação', uso: '', texto: 'lista os moderadores', async fazer() {
    await tabelaModeradores;
    const r = await sql('SELECT n.nome FROM moderadores m JOIN nomes n ON n.telegram_id = m.telegram_id ORDER BY 1');
    return r.rows.length ? `Moderadores:\n${r.rows.map(l => l.nome).join('\n')}` : 'Nenhum moderador.';
  } },
  historia: { grupo: 'História', uso: 'nick', texto: 'mostra em que capítulo da história o jogador está', async fazer([quem], ctx) {
    const j = await jogadorDe(quem, ctx);
    return `${j.nome}: ${historia.resumo(await lerHistoria(j.id))}`;
  } },
  capitulo: { grupo: 'História', uso: `nick 1 a ${historia.TOTAL + 1}`, texto: `põe o jogador no começo de um capítulo (${historia.TOTAL + 1} = história concluída)`, async fazer([quem, valor], ctx) {
    const j = await jogadorDe(quem, ctx), n = inteiro(valor, 1, historia.TOTAL + 1);
    return `${j.nome}: ${historia.resumo(await mudarHistoria(j.id, { cap: n - 1, etapa: 0, feito: 0 }))}`;
  } },
  pularetapa: { grupo: 'História', uso: 'nick', texto: 'conclui a etapa atual da história (sem dar o prêmio)', async fazer([quem], ctx) {
    const j = await jogadorDe(quem, ctx), h = await lerHistoria(j.id);
    if (h.cap >= historia.TOTAL) return `${j.nome} já concluiu a história.`;
    const nova = h.etapa < 3 ? { cap: h.cap, etapa: h.etapa + 1, feito: 0 } : { cap: h.cap + 1, etapa: 0, feito: 0 };
    return `${j.nome}: ${historia.resumo(await mudarHistoria(j.id, nova))}`;
  } },
  jornada: { grupo: 'Jornada', uso: 'nick', texto: 'mostra os primeiros passos, a crônica da semana e os convites do jogador', async fazer([quem], ctx) {
    const j = await jogadorDe(quem, ctx), d = await lerJornada(j.id), a = jornada.agora(), c = jornada.acertar({ jornada: d }, a);
    const parte = jornada.CRONICAS[a.n].partes[c.parte], n = await convites.numeros(j.id);
    return `${j.nome}: ${passoDe(d)}\nCrônica "${jornada.CRONICAS[a.n].titulo}": ${parte ? `parte ${c.parte + 1} de ${jornada.PARTES}, ${c.feito}/${parte.meta}` : 'completa'}\nConvites: ${n.vieram} abriram o link, ${n.chegaram} chegaram ao nível do prêmio`;
  } },
  passo: { grupo: 'Jornada', uso: `nick 1 a ${jornada.TOTAL + 1}`, texto: `põe o jogador em um dos primeiros passos (1 = do começo, ${jornada.TOTAL + 1} = concluídos)`, async fazer([quem, valor], ctx) {
    const j = await jogadorDe(quem, ctx), n = inteiro(valor, 1, jornada.TOTAL + 1), d = await lerJornada(j.id);
    Object.assign(d, { passo: n - 1, fez: {}, abates: 0 });
    await guardarJornada(j.id, d);
    return `${j.nome}: ${passoDe(d)}.`;
  } },
  pularparte: { grupo: 'Jornada', uso: 'nick', texto: 'conclui a parte atual da crônica do jogador, com o prêmio (precisa estar jogando)', async fazer([quem], ctx) {
    const j = await jogadorDe(quem, ctx), eles = online(j.id).filter(([, o]) => o.ficha);
    if (!eles.length) return `${j.nome} precisa estar jogando.`;
    const [ws, o] = eles[0];
    if (jornada.acertar(o).parte >= jornada.PARTES) return `${j.nome} já completou a crônica desta semana.`;
    jornada.concluirParte(ws, o);
    return `Parte ${o.jornada.cronica.parte} de ${jornada.PARTES} concluída para ${j.nome}.`;
  } },
  cronica: { grupo: 'Jornada', uso: `[1 a ${jornada.CRONICAS.length}|auto|livre|normal]`, texto: 'mostra ou escolhe a crônica da semana; "livre" abre as 3 partes já, "normal" volta a abrir na segunda, quarta e sexta', async fazer([acao]) {
    if (acao === 'livre' || acao === 'normal') await ajustes.guardar('cronicaLivre', acao === 'livre' ? 1 : 0);
    else if (acao === 'auto') await ajustes.guardar('cronica', 0);
    else if (acao !== undefined) await ajustes.guardar('cronica', inteiro(acao, 1, jornada.CRONICAS.length));
    jornada.refazer();
    const a = jornada.agora();
    return `Crônica da semana: ${a.n + 1}. ${jornada.CRONICAS[a.n].titulo} (${ajustes.valores.cronica ? 'escolhida por você; /cronica auto volta à ordem' : 'na ordem'}).\nPartes abertas: ${a.abertas} de ${jornada.PARTES}${ajustes.valores.cronicaLivre ? ' (modo livre)' : ''}.\n\n${listaCronicas()}\n\nAo trocar no meio da semana, todos começam a nova do zero.`;
  } },
  avisocronica: { grupo: 'Jornada', uso: '[ligar|desligar|testar]', texto: 'o bot avisa todos na segunda-feira, a partir do meio-dia, sobre a crônica nova', async fazer([acao], ctx) {
    const c = jornada.CRONICAS[jornada.agora().n];
    if (acao === 'testar') { await aviso.enviarPara(ctx.chat, jornada.textoAviso(c)); return null; }
    if (acao !== undefined) {
      if (!['ligar', 'desligar'].includes(acao)) throw new Uso('Use ligar, desligar ou testar.');
      await ajustes.guardar('avisoCronica', acao === 'ligar' ? 1 : 0);
    }
    return `Aviso da crônica nova: ${ajustes.valores.avisoCronica ? 'ligado (segunda-feira, a partir do meio-dia, com o servidor acordado)' : 'desligado'}.\n/avisocronica testar manda só para você.`;
  } },
  convites: { grupo: 'Jornada', uso: '', texto: 'quem mais trouxe amigos para o jogo', async fazer() {
    const linhas = await convites.placar();
    return linhas.length ? `Convites (abriram o link / chegaram ao nível do prêmio):\n${linhas.map((l, n) => `${n + 1}. ${l.nome}: ${l.vieram} / ${l.chegaram}`).join('\n')}` : 'Ninguém entrou por convite ainda.';
  } },
  conquistas: { grupo: 'Conquistas', uso: 'nick', texto: 'mostra as conquistas, a contagem e o título do jogador', async fazer([quem], ctx) {
    const j = await jogadorDe(quem, ctx), p = await lerConquistas(j.id), d = p.conquistas;
    return `${j.nome}: ${d.feitas.length} de ${conquistas.CONQUISTAS.length} conquistas · título: ${conquistas.tituloDe(d.titulo) || 'nenhum'}\n${conquistas.CONQUISTAS.map((c, n) => `${d.feitas.includes(c.chave) ? '✅' : '▫️'} ${numerada(c, n)}: ${Math.min(conquistas.quanto(p, c.conta), c.meta)}/${c.meta}`).join('\n')}`;
  } },
  darconquista: { grupo: 'Conquistas', uso: 'nick número|todas', texto: 'libera uma conquista e o título dela (sem número, mostra a lista)', async fazer(args, ctx) {
    const { j, lista } = await mudarConquistas(args, ctx, (d, c) => { if (!d.feitas.includes(c.chave)) d.feitas.push(c.chave); });
    return `${j.nome} recebeu ${lista.length > 1 ? 'todas as conquistas' : `a conquista ${lista[0].nome} (título ${lista[0].titulo})`}.`;
  } },
  tirarconquista: { grupo: 'Conquistas', uso: 'nick número|todas', texto: 'tira uma conquista e zera a contagem dela', async fazer(args, ctx) {
    const { j, p, lista } = await mudarConquistas(args, ctx, (d, c) => {
      const irmas = conquistas.CONQUISTAS.filter(o => o.conta === c.conta && o.meta >= c.meta).map(o => o.chave);      // a contagem é a mesma: as metas maiores saem junto
      d.feitas = d.feitas.filter(k => !irmas.includes(k));
      delete d.contas[c.conta];
      if (c.conta === 'chefesDiferentes') for (const k of Object.keys(d.contas)) if (k.startsWith('chefe_')) delete d.contas[k];
    });
    const voltam = lista.filter(c => conquistas.quanto(p, c.conta) >= c.meta);
    return `Conquista${lista.length > 1 ? 's' : ''} de ${j.nome}: ${lista.length > 1 ? 'todas retiradas' : `${lista[0].nome} retirada`}.${voltam.length ? ` Volta${voltam.length > 1 ? 'm' : ''} em segundos quando a pessoa jogar, porque o progresso dela já cumpre a meta: ${voltam.map(c => c.nome).join(', ')}.` : ''}`;
  } },
  recarregar: { grupo: 'Personagem', uso: 'nick', texto: 'zera a recarga das habilidades e enche a vida', async fazer([quem], ctx) {
    const j = await jogadorDe(quem, ctx), alvos = online(j.id).filter(([, o]) => o.classe);
    if (!alvos.length) return `${j.nome} não está no jogo agora.`;
    for (const [ws, o] of alvos) {
      o.recargas = {};
      o.vida = vidaMax(o);
      enviar(ws, { recarregou: true });
    }
    return `${j.nome}: habilidades prontas e vida cheia.`;
  } },
  chanceconjunto: { grupo: 'Itens', uso: '[porcentagem]', texto: 'mostra ou muda a chance de peça de conjunto', async fazer([valor]) {
    if (valor !== undefined) {
      const n = Number(valor.replace(',', '.').replace('%', ''));
      if (!(n >= 0 && n <= 100)) throw new Uso('A chance vai de 0 a 100.');
      await ajustes.guardar('chanceConjunto', n);
    }
    const n = ajustes.valores.chanceConjunto;
    return `Chance de peça de conjunto por masmorra vencida: ${n}%${n ? ` (em média 1 a cada ${Math.round(100 / n)} vitórias)` : ''}.`;
  } },
  forcacampo: { grupo: 'Eventos', uso: '[porcentagem]', texto: 'mostra ou muda a força extra dos monstros do Campo (0 a 300; o normal é 100)', async fazer([valor]) {
    if (valor !== undefined) {
      const n = inteiro(valor.replace('%', ''), 0, 300);
      if (banco.ativo) await ajustes.guardar('forcaCampo', n); else ajustes.valores.forcaCampo = n;
      refazerCampo();
    }
    const c = TIPOS.cinzento, f = forcaNoCampo(MEIO, MEIO, false), chefe = forcaNoCampo(MEIO, MEIO, true);
    return `Força extra do Campo: ${ajustes.valores.forcaCampo}%.\nCinzento perto das bases: ${c.vida} de vida e ${c.dano} de dano.\nCinzento longe das bases: ${Math.round(c.vida * f.vida)} de vida, ${Math.round(c.dano * f.dano)} de dano, ${Math.ceil(c.xp * f.premio)} de XP e ${Math.ceil(c.ouro * f.premio)} de ouro.\nChefe do Campo: ${Math.round(TIPOS.chefe.vida * chefe.vida)} de vida.${valor !== undefined ? '\nJá vale agora, menos para os monstros que estão lutando.' : ''}`;
  } },
  premiocampo: { grupo: 'Eventos', uso: '[porcentagem]', texto: 'mostra ou muda o XP e o ouro dos Cinzentos fortes do Campo (100 a 350; o normal é 200)', async fazer([valor]) {
    if (valor !== undefined) {
      const n = inteiro(valor.replace('%', ''), 100, 350);
      if (banco.ativo) await ajustes.guardar('premioCampo', n); else ajustes.valores.premioCampo = n;
      refazerCampo();
    }
    const c = TIPOS.cinzento, f = forcaNoCampo(MEIO, MEIO, false), e = TIPOS.esqueleto;
    return `Prêmio dos Cinzentos longe das bases: ${Math.ceil(c.xp * f.premio)} de XP e ${Math.ceil(c.ouro * f.premio)} de ouro (perto das bases: ${c.xp} e ${c.ouro}).\nPara comparar, o Esqueleto das Criptas dá ${e.xp} de XP e ${e.ouro} de ouro.${valor !== undefined ? '\nJá vale agora, menos para os monstros que estão lutando.' : ''}`;
  } },
  zonachefe: { grupo: 'Eventos', uso: '[tamanho]', texto: 'mostra ou muda o tamanho da zona do chefe semanal (400 a 900; o normal é 680)', async fazer([valor]) {
    if (valor !== undefined) {
      const n = inteiro(valor, 400, 900);
      if (banco.ativo) await ajustes.guardar('zonaMundial', n); else ajustes.valores.zonaMundial = n;
    }
    return `Zona do chefe semanal: ${ajustes.valores.zonaMundial} (o normal é 680; antes era 420). Dentro dela há trégua e o chefe anda atrás dos heróis.${valor !== undefined ? ' Já vale agora.' : ''}`;
  } },
  tempochefe: { grupo: 'Eventos', uso: '[minutos]', texto: 'mostra ou muda o tempo de volta do Chefe do Campo (1 a 60)', async fazer([valor]) {
    if (valor !== undefined) await ajustes.guardar('tempoChefe', inteiro(valor, 1, 60));
    return `O Chefe do Campo volta ${ajustes.valores.tempoChefe} min depois de cair.${valor !== undefined ? ' Vale a partir da próxima queda; para trazê-lo agora, use /renascer campo.' : ''}`;
  } },
  chancematerial: { grupo: 'Itens', uso: '[porcentagem]', texto: 'mostra ou muda a chance de cair material', async fazer([valor]) {
    if (valor !== undefined) {
      const n = Number(valor.replace(',', '.').replace('%', ''));
      if (!(n >= 0 && n <= 100)) throw new Uso('A chance vai de 0 a 100.');
      await ajustes.guardar('chanceMaterial', n);
    }
    return `Chance de um monstro comum deixar cair material: ${ajustes.valores.chanceMaterial}%.`;
  } },
  darmaterial: { grupo: 'Itens', uso: 'nick classe comum|incomum|precioso quantidade', texto: 'dá materiais de forja (use -10 para tirar)', async fazer([quem, classe, nome, valor], ctx) {
    const j = await jogadorDe(quem, ctx), c = classeDe(classe), faixa = FAIXAS.findIndex(x => x.nome === String(nome || '').toLowerCase());
    if (faixa < 0) throw new Uso(`A faixa é ${FAIXAS.map(x => x.nome).join(', ')}.`);
    const n = inteiro(valor, -100000, 100000), tipos = Object.keys(MATERIAIS).filter(t => faixaDe(t) === faixa);
    const { caiu, resultado } = await mudarMochila(j.id, c, f => {
      if (n > 0) f.materiais[tipos[0]] = (f.materiais[tipos[0]] || 0) + n;
      else for (let falta = -n, k = 0; falta && k < tipos.length; k++) {
        const usa = Math.min(f.materiais[tipos[k]] || 0, falta);
        falta -= usa;
        if (usa) if (!(f.materiais[tipos[k]] -= usa)) delete f.materiais[tipos[k]];
      }
      return totalDaFaixa(f.materiais, faixa);
    });
    return `${j.nome} (${c}): agora tem ${resultado} materiais ${FAIXAS[faixa].plural}.${nota(caiu)}`;
  } },
  darconjunto: { grupo: 'Itens', uso: `nick classe ${Object.keys(CONJUNTOS).join('|')} peça|todas`, texto: 'dá peças de um conjunto', async fazer([quem, classe, conj, peca], ctx) {
    const j = await jogadorDe(quem, ctx), c = classeDe(classe);
    if (!Object.hasOwn(CONJUNTOS, conj)) throw new Uso(`O conjunto é ${Object.keys(CONJUNTOS).join(', ')}.`);
    const pecas = peca === 'todas' ? PECAS : [pecaDe(peca)];
    const { caiu } = await mudarMochila(j.id, c, f => pecas.forEach(p => inventario.adicionar(f, p, CONJUNTOS[conj].grau, conj)));
    return `${j.nome} (${c}) recebeu: ${pecas.map(p => nomeItem(c, p, CONJUNTOS[conj].grau, conj)).join(', ')}.${nota(caiu)}`;
  } },
  alcanceespada: { grupo: 'Eventos', uso: '[tamanho]', texto: 'mostra ou muda o alcance do golpe comum do Guerreiro (50 a 130; o normal é 85)', async fazer([valor]) {
    if (valor !== undefined) {
      const n = inteiro(valor, 50, 130);
      if (banco.ativo) await ajustes.guardar('alcanceEspada', n); else ajustes.valores.alcanceEspada = n;
    }
    return `Alcance da espada do Guerreiro: ${ajustes.valores.alcanceEspada} (o normal é 85; antes era 60 em monstros e 72 em rivais; o Mago alcança 160). O corte na tela acompanha o tamanho.`;
  } },
  esperatroca: { grupo: 'Eventos', uso: '[segundos]', texto: 'mostra ou muda quantos segundos sem levar dano para trocar de classe (0 a 30; 0 desliga)', async fazer([valor]) {
    if (valor !== undefined) await ajustes.guardar('esperaTroca', inteiro(valor, 0, 30));
    const n = ajustes.valores.esperaTroca;
    return n ? `Trocar de classe: só depois de ${n} s sem levar dano.` : 'Trocar de classe: liberado a qualquer momento, até no meio da luta.';
  } },
  protecao: { grupo: 'Eventos', uso: '[nível]', texto: 'mostra ou muda até que nível o iniciante fica protegido dos rivais (0 desliga)', async fazer([valor]) {
    if (valor !== undefined) await ajustes.guardar('protecao', inteiro(valor, 0, 50));
    const n = ajustes.valores.protecao;
    return n ? `Até o nível ${n}, ninguém ataca nem é atacado por rivais, menos perto da Chama ou carregando-a.` : 'Proteção de iniciantes desligada.';
  } },
  visitantes: { grupo: 'Moderação', uso: '[permitir|bloquear]', texto: 'mostra ou muda se dá para jogar sem conta do Telegram', async fazer([acao]) {
    if (acao !== undefined) {
      if (!['permitir', 'bloquear'].includes(acao)) throw new Uso('Use permitir ou bloquear.');
      await ajustes.guardar('visitantes', acao === 'permitir' ? 1 : 0);
      if (acao === 'bloquear') for (const [ws, j] of [...jogadores]) if (!j.telegramId) {
        jogadores.delete(ws);
        grupos.sair(j);
        j.caiu = true;
        enviar(ws, { soTelegram: true });
        ws.close(4002);
      }
    }
    return ajustes.valores.visitantes ? 'Visitantes: permitidos. Quem abre o link no navegador joga sem salvar, e pontua na guerra.' : 'Visitantes: bloqueados. Só entra quem abre o jogo pelo Telegram.';
  } },
  banir: { grupo: 'Moderação', uso: 'nick', texto: 'impede de entrar no jogo', async fazer([quem], ctx) {
    const j = await jogadorDe(quem, ctx);
    if (j.id === String(ctx.admin)) throw new Uso('Você não pode banir a si mesmo.');
    await tirarModerador(j.id, ctx);
    await tabela;
    await sql('INSERT INTO banidos VALUES ($1) ON CONFLICT (telegram_id) DO NOTHING', [j.id]);
    await derrubar(j.id, 'Sua conta foi bloqueada neste jogo.');
    return `${j.nome} banido. Para desfazer: /desbanir ${j.id}`;
  } },
  desbanir: { grupo: 'Moderação', uso: 'nick', texto: 'deixa voltar', async fazer([quem], ctx) {
    const j = await jogadorDe(quem, ctx);
    await tabela;
    await sql('DELETE FROM banidos WHERE telegram_id = $1', [j.id]);
    return `${j.nome} pode voltar.`;
  } },

  anunciar: { grupo: 'Eventos', uso: 'texto', texto: 'aviso na tela de quem está jogando', async fazer(args) {
    if (!args.length) throw new Uso('Escreva o texto depois do comando.');
    const recado = `📢 ${args.join(' ').slice(0, 200)}`;
    for (const ws of jogadores.keys()) enviar(ws, { recado });
    return `Mostrado para ${jogadores.size} jogador(es) online.`;
  } },
  mensagem: { grupo: 'Eventos', uso: 'texto', texto: 'mensagem no Telegram para todos', async fazer(args, ctx) {
    if (!args.length) throw new Uso('Escreva o texto depois do comando.');
    const r = await sql('SELECT telegram_id FROM nomes WHERE telegram_id NOT IN (SELECT telegram_id FROM banidos)');
    await ctx.responder(`Enviando para ${r.rows.length} jogador(es)...`);
    for (const { telegram_id } of r.rows) { await ctx.enviarMensagem(telegram_id, ctx.resto); await pausa(60); }
    return 'Envio concluído.';
  } },
  guerra: { grupo: 'Eventos', uso: '[minutos|parar]', texto: 'guerra de teste (1 a 15 min)', async fazer([valor]) {
    if (valor === 'parar') return guerra.pararTeste() ? 'Guerra de teste encerrada.' : 'Não há guerra de teste em andamento.';
    const minutos = valor === undefined ? 5 : inteiro(valor, 1, 15);
    if (mundial.emAndamento()) return 'O chefe semanal está no altar da Chama. Espere acabar (ou use /mundial parar).';
    guerra.testar(minutos);
    return `Guerra de teste iniciada por ${minutos} min.`;
  } },
  mundial: { grupo: 'Chefe semanal e nações', uso: '[teste|valendo|parar] [minutos]', texto: 'mostra o chefe semanal, ou chama agora (teste não dá prêmio)', async fazer([acao, valor]) {
    if (acao === undefined) return mundial.situacao();
    if (acao === 'parar') return mundial.parar() ? 'O chefe semanal foi embora. Se estava valendo, contou como escapou.' : 'O chefe semanal não está no mapa.';
    if (!['teste', 'valendo'].includes(acao)) throw new Uso('Use teste, valendo ou parar.');
    if (acao === 'valendo' && !banco.ativo) return 'Sem banco de dados.';
    const minutos = valor === undefined ? (acao === 'teste' ? 10 : mundial.DURACAO) : inteiro(valor, 1, 60);
    return mundial.iniciar(minutos, acao === 'teste') || `O ${mundial.NOME} está no altar da Chama por ${minutos} min${acao === 'teste' ? ' (teste, sem prêmio nem pontos)' : ', valendo prêmio e pontos'}.`;
  } },
  golpemundial: { grupo: 'Chefe semanal e nações', uso: 'martelada|brasas|onda|fornalha|correntes|bigorna|elos', texto: 'escolhe o próximo golpe do chefe semanal que está no mapa', async fazer([nome]) {
    if (!mundial.GOLPES.includes(nome)) throw new Uso(`Os golpes são ${mundial.GOLPES.join(', ')}.`);
    return mundial.pedirGolpe(nome) ? `O próximo golpe dele será: ${nome}. Ele precisa de alguém por perto.` : 'O chefe semanal não está no mapa. Para testar, use /mundial teste 10.';
  } },
  golpesnovos: { grupo: 'Chefe semanal e nações', uso: '[ligar|desligar]', texto: 'liga ou desliga as correntes, a bigorna e os elos vivos do chefe semanal', async fazer([valor]) {
    if (valor !== undefined) {
      if (!['ligar', 'desligar'].includes(valor)) throw new Uso('Use ligar ou desligar.');
      const n = valor === 'ligar' ? 1 : 0;
      if (banco.ativo) await ajustes.guardar('golpesNovos', n); else ajustes.valores.golpesNovos = n;
    }
    return `Golpes novos do chefe semanal: ${ajustes.valores.golpesNovos ? 'ligados' : 'desligados'}.`;
  } },
  horamundial: { grupo: 'Chefe semanal e nações', uso: 'dia hora (exemplo: sabado 21:30)', texto: 'muda o dia e a hora do chefe semanal', async fazer([dia, hora]) {
    const simples = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/-feira$/, '');
    const d = mundial.DIAS.findIndex(x => simples(x) === simples(dia)), h = /^(\d{1,2})(?:[:h](\d{2})?)?$/.exec(hora || '');
    if (d < 0) throw new Uso(`O dia é ${mundial.DIAS.join(', ')}.`);
    if (!h || h[1] > 23 || (h[2] || 0) > 59) throw new Uso('Escreva a hora assim: 21:30.');
    const minutos = h[1] * 60 + Number(h[2] || 0);
    if (minutos + mundial.DURACAO > 24 * 60) throw new Uso('A luta dura até 30 min e precisa acabar antes da meia-noite: use até 23:30.');
    if (mundial.conflito(minutos, mundial.DURACAO)) throw new Uso('Esse horário bate com a guerra das 21h. Use até 20:25 ou a partir de 21:15.');
    await ajustes.guardar('diaMundial', d);
    await ajustes.guardar('horaMundial', minutos);
    return mundial.situacao();
  } },
  vidamundial: { grupo: 'Chefe semanal e nações', uso: '[porcentagem]', texto: 'mostra ou muda a vida do chefe semanal (100 = normal)', async fazer([valor]) {
    if (valor !== undefined) await ajustes.guardar('vidaMundial', inteiro(valor.replace('%', ''), 10, 1000));
    return `Vida do chefe semanal: ${ajustes.valores.vidaMundial}% do normal.${valor !== undefined && mundial.emAndamento() ? ' Vale por completo na próxima luta.' : ''}`;
  } },
  pontosnacao: { grupo: 'Chefe semanal e nações', uso: '[brasa|cinzas pontos]', texto: 'mostra o ranking das nações ou soma pontos (use -10 para tirar)', async fazer([nacao, valor]) {
    if (nacao !== undefined) {
      const n = String(nacao).toLowerCase();
      if (!Object.hasOwn(NACOES, n)) throw new Uso('A nação é brasa ou cinzas.');
      pontos.somar(n === 'cinzas' ? 'pacto' : n, 'ajuste', inteiro(valor, -10000, 10000));
      await pontos.guardar();
    }
    const r = pontos.resumo(), data = d => d.split('-').reverse().slice(0, 2).join('/');
    const nomes = { guerra: 'guerra', mundial: 'chefe semanal', missoes: 'missões', ajuste: 'ajuste do admin' };
    return `Semana de ${data(r.inicio)} a ${data(r.fim)}\nBrasa ${r.pontos.brasa} × ${r.pontos.pacto} Cinzas\n` +
      r.origens.filter(o => o.brasa || o.pacto).map(o => `${nomes[o.origem]}: ${o.brasa} × ${o.pacto}`).join('\n') +
      `\nBônus desta semana: ${r.campea ? `${pontos.NOMES_NACAO[r.campea]}, +${r.bonus}%` : 'nenhuma nação'}`;
  } },
  bonusnacao: { grupo: 'Chefe semanal e nações', uso: '[porcentagem]', texto: 'mostra ou muda o bônus de XP e ouro da nação campeã (0 desliga)', async fazer([valor]) {
    if (valor !== undefined) await ajustes.guardar('bonusNacao', inteiro(valor.replace('%', ''), 0, 50));
    return `Bônus da nação campeã: +${ajustes.valores.bonusNacao}% de XP e ouro dos monstros na semana seguinte.`;
  } },
  backup: { grupo: 'Consultar', uso: '', texto: 'recebe uma cópia do progresso de todos', async fazer(args, ctx) {
    return await enviarBackup(ctx, 'backup-orvhal') ? backup.AVISO : 'Não consegui enviar o arquivo.';
  } },
  ritmo: { grupo: 'Eventos', uso: '[horas]', texto: 'mostra ou muda quantas horas leva até o nível 50', async fazer([valor]) {
    if (valor !== undefined) {
      const horas = inteiro(valor, ritmo.MINIMO, 300);
      if (zerando) return 'Já há um reset ou uma restauração em andamento.';
      zerando = true;                      // todos saem salvos, o XP é ajustado e o jogo abre de novo
      try {
        await esvaziar('O ritmo do jogo mudou. Abra o jogo de novo.');
        await (banco.ativo ? banco.trocarTudo(pedir => ritmo.mudar(horas, pedir)) : ritmo.mudar(horas));
      } finally { zerando = false; }
    }
    return `Ritmo: cerca de ${ajustes.valores.horasNivelMax} horas de caça até o nível 50 (guerreiro; o mago leva cerca de um terço a mais). Até o nível 10 nada muda.\nXP para subir: nível 10: ${ritmo.xpPara(10)}, nível 25: ${ritmo.xpPara(25)}, nível 49: ${ritmo.xpPara(49)}.${valor !== undefined ? '\nTodos continuam no mesmo nível e com a barra de XP na mesma porcentagem.' : '\nMudar tira todos do jogo por um instante.'}`;
  } },
  backupauto: { grupo: 'Consultar', uso: '[ligar|desligar]', texto: 'mostra ou muda o backup automático de cada dia', async fazer([acao]) {
    if (acao !== undefined) {
      if (!['ligar', 'desligar'].includes(acao)) throw new Uso('Use ligar ou desligar.');
      await ajustes.guardar('backupAuto', acao === 'ligar' ? 1 : 0);
    }
    const u = await backup.ultimo();
    return `Backup automático: ${ajustes.valores.backupAuto ? 'ligado, uma vez por dia, quando o servidor acorda' : 'desligado'}.\nÚltimo: ${u ? new Date(u).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : 'nenhum ainda'}.\nPara restaurar, envie ao bot o arquivo .json de um backup.`;
  } },
  restaurar: { grupo: 'Perigo', uso: '[código]', texto: 'volta o progresso de todos para um backup (envie antes o arquivo)', async fazer([codigo], ctx) {
    if (!guardada || Date.now() > guardada.ate) { guardada = null; return 'Envie primeiro o arquivo .json do backup nesta conversa. Eu mostro o que há nele e peço a confirmação.'; }
    if (codigo !== guardada.codigo) return `O código não confere. Envie /restaurar ${guardada.codigo} para confirmar.`;
    if (guerra.emAndamento()) return 'Há uma guerra em andamento. Espere acabar (ou use /guerra parar, se for teste).';
    if (mundial.emAndamento()) return 'O chefe semanal está no mapa. Espere acabar (ou use /mundial parar).';
    if (zerando) return 'Já há um reset ou uma restauração em andamento.';
    const { copia } = guardada;
    guardada = null;
    zerando = true;                        // ninguém entra enquanto troca
    try {
      await esvaziar('O progresso foi restaurado de um backup. Abra o jogo de novo.');
      if (!await enviarBackup(ctx, 'backup-antes-de-restaurar')) return 'Não consegui enviar o backup de agora, então NADA mudou. Tente de novo.';
      try { await backup.aplicar(copia); } catch (e) { console.error('Restaurar:', e.message); return 'A restauração falhou e NADA mudou. O progresso continua como estava.'; }
      grupos.limpar();
      mundo.itens = [];
      await ajustes.recarregar();
      jornada.refazer();
      await ritmo.conferir();
      await Promise.all([moderacao.recarregar(), pontos.recarregar(), mundial.recarregar()]);
    } finally { zerando = false; }
    return `✅ Progresso restaurado: ${backup.gente(copia)} jogador(es), como em ${new Date(copia.feitoEm).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}. O backup de antes está acima, caso queira voltar atrás.`;
  } },
  resetgeral: { grupo: 'Perigo', uso: '[código]', texto: 'zera o progresso de TODOS os jogadores', async fazer([codigo], ctx) {
    if (ctx.mod) throw new Uso('Só o dono do jogo pode fazer isso.');
    if (guerra.emAndamento()) return 'Há uma guerra em andamento. Espere acabar (ou use /guerra parar, se for teste).';
    if (mundial.emAndamento()) return 'O chefe semanal está no mapa. Espere acabar (ou use /mundial parar).';
    if (!codigo || !pedido || codigo !== pedido.codigo || Date.now() > pedido.ate) {
      const r = await sql('SELECT COUNT(DISTINCT telegram_id) AS n FROM fichas').then(x => x.rows[0].n, () => 0);
      pedido = { codigo: String(1000 + Math.floor(Math.random() * 9000)), ate: Date.now() + 5 * 60000 };
      return `⚠️ RESET GERAL (${r} jogador(es) com progresso)\n\nAPAGA de todos: nível, XP, ouro, poções, arma, armadura, itens, materiais, fragmentos, nação, missões, portais, história, crônicas, convites já contados, conquistas, recompensa diária, pontos das nações e resultados do chefe semanal.\nMANTÉM: nicks, moderadores, banidos, silenciados, bloqueios, denúncias e as chances de queda.\n\nNão dá para desfazer pelo bot. Para confirmar em até 5 minutos, envie:\n/resetgeral ${pedido.codigo}`;
    }
    pedido = null;
    zerando = true;                        // ninguém entra enquanto apaga
    try {
      await esvaziar('O servidor foi zerado. Abra o jogo de novo.');
      if (!await enviarBackup(ctx, 'backup-antes-do-reset')) return 'Não consegui enviar o backup, então NADA foi apagado. Tente de novo.';
      await banco.zerarTudo();
      grupos.limpar();
      pontos.limpar();
      mundial.limpar();
      mundo.itens = [];
      for (let mapa = 0; mapa < REGIOES.length; mapa++)
        for (let k = 0; k < POR_MAPA; k++) monstros[mapa * POR_MAPA + k] = criar(mapa * POR_MAPA + k);
    } finally {
      zerando = false;
    }
    return '✅ Servidor zerado. Todos começam do nível 1. O backup de antes do reset foi enviado acima: guarde só com você.';
  } },
  chefes: { grupo: 'Eventos', uso: '', texto: 'vida dos chefes de cada região', async fazer() {
    return REGIOES.map((nome, mapa) => {
      const m = monstros[chefeDe(mapa)];
      return `${nome}: ${m.morto > 0 ? `derrotado, volta em ${Math.ceil(m.morto)} s` : `vivo, ${Math.ceil(m.vida)}/${m.max} de vida`}`;
    }).join('\n');
  } },
  renascer: { grupo: 'Eventos', uso: LISTA, texto: 'faz o chefe voltar agora', async fazer([regiao]) {
    const mapa = REGIOES.indexOf(regiao);
    if (mapa < 0) throw new Uso(`A região é ${REGIOES.join(', ')}.`);
    monstros[chefeDe(mapa)] = criar(chefeDe(mapa));
    return `Chefe de ${regiao} voltou com a vida cheia.`;
  } },
  testaraviso: { grupo: 'Eventos', uso: '', texto: 'manda o aviso da guerra só para você', async fazer(args, ctx) {
    await aviso.enviarPara(ctx.chat);
    return null;
  } }
};

const permitidos = mod => Object.entries(COMANDOS).filter(([nome]) => !mod || DO_MODERADOR.includes(nome));
function ajuda(mod) {
  const grupos = {};
  for (const [nome, c] of permitidos(mod)) {
    const uso = mod && nome === 'ir' ? 'x y' : c.uso;
    (grupos[c.grupo] ||= []).push(`/${nome}${uso ? ' ' + uso : ''} — ${mod && nome === 'ir' ? 'leva você ao ponto x,y do mapa em que está' : c.texto}`);
  }
  return Object.entries(grupos).map(([g, linhas]) => `▸ ${g}\n${linhas.join('\n')}`).join('\n\n') +
    (mod ? '\n\nNo lugar de nick, use o nome do jogador como aparece no jogo.' : '\n\nnick = nome do jogador no jogo (ou o número, ou "eu"). classe = guerreiro ou mago.');
}

// devolve false se o texto não é um comando de admin
function executar(msg, { admin, local, responder, enviarMensagem, enviarArquivo, menuDe }) {
  const texto = String(msg.text || '').trim();
  const achado = /^\/([a-z]+)(?:@\w+)?(?:\s+([\s\S]*))?$/i.exec(texto);
  const nome = achado && achado[1].toLowerCase();
  if (!nome || !Object.hasOwn(COMANDOS, nome)) return false;
  const resto = (achado[2] || '').trim();
  const rodar = async () => {
    const eu = String(msg.from.id), dono = !!admin && eu === String(admin);
    const mod = !dono && DO_MODERADOR.includes(nome) && await moderador(eu) && !await banido(eu);
    if (!dono && !mod) return null;                              // ignora os outros
    const semBanco = !banco.ativo && !['ajuda', 'saude', 'online', 'anunciar', 'guerra', 'chefes', 'renascer', 'mundial', 'forcacampo', 'premiocampo', 'zonachefe', 'alcanceespada', 'golpemundial', 'golpesnovos', 'deus', 'invisivel', 'dano', 'poderes', 'teleporte'].includes(nome);
    if (semBanco) return 'Sem banco de dados.';
    console.log(mod ? 'Comando de moderador:' : 'Comando de admin:', nome);
    let args = resto ? resto.split(/\s+/) : [];
    if (nome === 'ir' && args.length === 2 && args.every(a => /^\d+$/.test(a))) args = ['eu', ...args];   // "/ir x y" leva você
    if (COMANDOS[nome].uso.startsWith('nick')) args = await trocarNick(args);
    return COMANDOS[nome].fazer(args, { admin, local, eu, mod, responder, enviarMensagem, enviarArquivo, menuDe, resto, chat: msg.chat.id });
  };
  rodar()
    .then(r => r && responder(r.slice(0, 4000)))
    .catch(e => {
      if (e instanceof Uso) return responder(`${e.message}\nUso: /${nome} ${COMANDOS[nome].uso}`);
      console.error('Comando', nome + ':', e.message);
      responder('Não consegui fazer isso. Tente de novo.');
    });
  return true;
}
const menu = mod => permitidos(mod).map(([command, c]) => ({ command, description: c.texto }));

module.exports = { receberArquivo, executar, banido, menu, zerando: () => zerando };
