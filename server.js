// ponto de partida: entrega o jogo, recebe os jogadores e move o mundo
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');
const { MEIO, POR_MAPA, VISAO, BASES, livre, perTo } = require('./src/mapa');
const { NIVEL_CRIPTAS, PRECOS, NOMES, hoje, missoesNovas } = require('./src/regras');
const { jogadores, mundo, enviar, chaveDe } = require('./src/estado');
const { liberarPortal } = require('./src/progresso');
const { monstros, atualizarMonstro } = require('./src/monstros');
const { pegarItens } = require('./src/itens');
const { placar, atacar, usarHabilidade } = require('./src/combate');
const banco = require('./src/banco');
const telegram = require('./src/telegram');
const moderacao = require('./src/moderacao');
const grupos = require('./src/grupo');
const masmorra = require('./src/masmorra');

// só os arquivos da pasta public podem ser baixados
const TIPOS_ARQUIVO = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
const PUBLICO = path.join(__dirname, 'public');
const arquivos = new Map(fs.readdirSync(PUBLICO, { recursive: true })
  .map(n => n.replace(/\\/g, '/'))
  .filter(n => TIPOS_ARQUIVO[path.extname(n)])
  .map(n => ['/' + n, path.join(PUBLICO, n)]));

const servidor = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/telegram' && telegram.ativo) return telegram.receberDoBot(req, res);
  const pedido = req.url.split('?')[0];
  const arquivo = arquivos.get(pedido === '/' ? '/index.html' : pedido);
  if (!arquivo) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TIPOS_ARQUIVO[path.extname(arquivo)] + '; charset=utf-8', 'Cache-Control': 'no-cache' });
  fs.createReadStream(arquivo).pipe(res);
});
const wss = new WebSocketServer({ server: servidor, maxPayload: 4096 });
let proximoId = 1;
let proximaFala = 1;
const falas = new Map();                       // últimas mensagens, para bloquear ou denunciar

setInterval(() => jogadores.forEach(banco.salvar), 10000);
process.on('SIGTERM', async () => {             // salva antes de o Render reiniciar
  wss.clients.forEach(c => { if (c.readyState === 1) c.send(JSON.stringify({ atualizando: true })); });
  await Promise.all([...jogadores.values()].map(banco.salvar));
  setTimeout(() => process.exit(0), 500);        // dá tempo de o aviso chegar
});

// ---------- conexões ----------
wss.on('connection', ws => {
  const id = proximoId++;
  let entrando = false;
  ws.on('error', () => {});
  ws.on('message', async dados => {
    try {
      const m = JSON.parse(dados);
      let j = jogadores.get(ws);
      if (!j) {                                   // primeira mensagem: identificação
        if (typeof m.auth !== 'string' || entrando) return;
        entrando = true;
        const user = telegram.validar(m.auth);
        const telegramId = user ? user.id : null;
        for (const [outra, o] of jogadores) {     // mesma conta em outro aparelho
          if (!telegramId || o.telegramId !== telegramId) continue;
          jogadores.delete(outra);
          await banco.salvar(o);
          outra.close(4000);
        }
        const fichas = await banco.carregar(telegramId);
        const nacao = await banco.carregarNacao(telegramId);
        const missoes = await banco.carregarMissoes(telegramId);
        const portal = await banco.carregarPortal(telegramId);
        const bloqueados = await moderacao.carregarBloqueios(telegramId);
        if (ws.readyState !== 1) return;
        jogadores.set(ws, { id, telegramId, nacao, fichas, missoes, portal, mapa: 0, recargas: {}, mudou: new Set(), x: MEIO, y: MEIO, vida: 100,
          espera: 0, ignorar: 0, classe: null, ficha: null,
          bloqueados, denunciadas: new Set(),
          nome: moderacao.filtrar(String((user && user.first_name) || 'Viajante').slice(0, 16)) });
        banco.salvarNome(telegramId, jogadores.get(ws).nome).catch(e => console.error('Erro ao salvar nome:', e.message));
        enviar(ws, { entrou: { nacao } });
        liberarPortal(ws, jogadores.get(ws));
        if (!telegramId || !banco.ativo) enviar(ws, { convidado: true });
        return;
      }
      if (m.nacao) {                              // a escolha é feita uma única vez
        if (j.nacao || !Object.hasOwn(BASES, m.nacao)) return;
        j.nacao = banco.ativo && j.telegramId ? await banco.escolherNacao(j.telegramId, m.nacao) : m.nacao;
        enviar(ws, { entrou: { nacao: j.nacao } });
        return;
      }
      if (m.ranking !== undefined) {              // no máximo 1 pedido por segundo
        if (Date.now() - (j.pediuRanking || 0) < 1000) return;
        j.pediuRanking = Date.now();
        const filtro = Object.hasOwn(BASES, m.ranking) ? m.ranking : null;
        const linhas = await banco.ranking(filtro).catch(e => { console.error('Erro no ranking:', e.message); return []; });
        // o número do Telegram dos outros nunca é enviado
        enviar(ws, { ranking: { filtro: filtro || 'todos', linhas: linhas.map(l => ({
          nome: l.nome, classe: l.classe, nivel: l.nivel, nacao: l.nacao, voce: String(l.telegram_id) === String(j.telegramId) })) } });
        return;
      }
      if (m.masmorra !== undefined) {
        if (m.masmorra === 'sair') return masmorra.sair(ws, j);
        const motivo = m.masmorra === 'entrar' && masmorra.entrar(ws, j);
        if (motivo) enviar(ws, { recado: motivo });
        return;
      }
      if (m.grupo !== undefined) {                // criar, entrar ou sair
        if (!j.nacao || Date.now() - (j.mexeuGrupo || 0) < 1000) return;
        j.mexeuGrupo = Date.now();
        if (m.grupo === 'criar') grupos.criarGrupo(j);
        else if (m.grupo === 'sair') grupos.sair(j);
        else if (m.grupo === 'entrar') {
          const erro = grupos.entrarGrupo(j, String(m.codigo));
          if (erro) enviar(ws, { erroGrupo: erro });
        }
        return;
      }
      if (m.chat !== undefined) {
        const original = String(m.chat).trim().slice(0, 80);
        // só quem entrou pelo Telegram fala, no máximo 1 mensagem a cada 2 segundos
        if (!j.telegramId) return enviar(ws, { semChat: true });
        if (!original || !j.nacao || Date.now() - (j.falou || 0) < 2000) return;
        const minutos = moderacao.minutosSilenciado(j.telegramId);
        if (minutos) return enviar(ws, { silenciado: minutos });
        j.falou = Date.now();
        const fala = { id: proximaFala++, autor: String(j.telegramId), nome: j.nome, nacao: j.nacao, texto: moderacao.filtrar(original), original };
        falas.set(fala.id, fala);
        if (falas.size > 200) falas.delete(falas.keys().next().value);
        for (const [c, o] of jogadores) {
          if (o.bloqueados.has(fala.autor)) continue;
          // o número do Telegram de quem falou não é enviado
          enviar(c, { fala: { id: fala.id, nome: fala.nome, nacao: fala.nacao, texto: fala.texto, voce: String(o.telegramId) === fala.autor } });
        }
        return;
      }
      if (m.moderar !== undefined) {
        if (m.moderar === 'desbloquear') {
          j.bloqueados.clear();
          return await moderacao.desbloquearTodos(j.telegramId);
        }
        const fala = falas.get(m.id);
        if (!fala || fala.autor === String(j.telegramId)) return;
        if (m.moderar === 'bloquear') {
          j.bloqueados.add(fala.autor);
          return await moderacao.bloquear(j.telegramId, fala.autor);
        }
        // denúncia: só quem entrou pelo Telegram, uma por mensagem, no máximo 1 a cada 5 segundos
        if (m.moderar !== 'denunciar' || !j.telegramId || j.denunciadas.has(fala.id) || Date.now() - (j.denunciou || 0) < 5000) return;
        j.denunciadas.add(fala.id);
        j.denunciou = Date.now();
        const automatico = await moderacao.denunciar(j.telegramId, fala);
        telegram.avisarAdmin(`🚩 Denúncia\n${fala.nome}: ${fala.original}\n` +
          (automatico ? 'Silenciado automaticamente por 1 hora.\n' : '') +
          `\nPara silenciar por 24 h:\n/silenciar ${fala.autor}\nPara liberar:\n/liberar ${fala.autor}`);
        return;
      }
      if (m.habilidade !== undefined) return usarHabilidade(ws, j, Number(m.habilidade));
      if (m.comprar !== undefined) {             // só perto do mercador
        const item = String(m.comprar);
        if (!j.ficha || !Object.hasOwn(PRECOS, item) || !perTo(j, 80, 90)) return;
        const preco = PRECOS[item](j.ficha);
        if (preco === null || j.ficha.ouro < preco) return;
        j.ficha.ouro -= preco;
        j.ficha[NOMES[item]]++;
        j.mudou.add(j.classe);
        return;
      }
      if (m.viajar !== undefined) {              // só atravessando o portal
        const destino = m.viajar === 1 ? 1 : 0;
        if (!j.classe || destino === j.mapa || !perTo(j, -80, 70)) return;
        if (destino === 1 && (j.ficha.nivel < NIVEL_CRIPTAS || !j.portal)) return;
        j.mapa = destino;
        Object.assign(j, BASES[j.nacao]);
        j.ignorar = Date.now() + 500;
        j.ultimo = Date.now();
        return;
      }
      if (m.pocao) {
        if (j.ficha && j.ficha.pocoes > 0 && j.vida < 100) {
          j.ficha.pocoes--;
          j.vida = Math.min(100, j.vida + 40);
          j.mudou.add(j.classe);
        }
        return;
      }
      if (!Number.isFinite(m.x) || !Number.isFinite(m.y)) return;
      const classe = j.nacao && ['mago', 'guerreiro'].includes(m.classe) ? m.classe : null;
      if (classe !== j.classe) { j.classe = classe; j.ficha = classe && j.fichas[classe]; j.vida = 100; j.mapa = 0; if (classe) Object.assign(j, BASES[j.nacao]); j.ignorar = Date.now() + 500; j.ultimo = Date.now(); }
      const agora = Date.now();
      if (classe && agora > j.ignorar) {
        // ninguém anda mais rápido que o herói (160 por segundo, com folga para atrasos)
        const limite = 240 * Math.min((agora - (j.ultimo || agora)) / 1000, 1) + 40;
        if (Math.hypot(m.x - j.x, m.y - j.y) <= limite && livre(m.x, m.y, j.mapa)) { j.x = m.x; j.y = m.y; }
        else enviar(ws, { corrigir: { x: j.x, y: j.y } });
        j.ultimo = agora;
      }
    } catch (e) {
      console.error('Erro na conexão:', e.message);
      ws.close();
    }
  });
  ws.on('close', () => {
    const j = jogadores.get(ws);
    jogadores.delete(ws);
    if (j) banco.salvar(j);
  });
});

let antes = Date.now();
setInterval(() => {
  const agora = Date.now(), dt = Math.min((agora - antes) / 1000, 0.1);
  antes = agora;
  for (const [ws, j] of jogadores) atacar(ws, j, dt);
  monstros.forEach((m, i) => atualizarMonstro(m, i, dt));
  masmorra.atualizarSalas(dt);
  pegarItens(dt);
  const chefes = [0, 1].map(mapa => monstros[mapa * POR_MAPA + POR_MAPA - 1]);
  const lista = monstros.map(({ x, y, chefe, tipo, mapa, vida, max, morto, espera, bx, by, gelado }, id) => ({ id, x, y, chefe, tipo, mapa,
    gelado: gelado > 0,
    vida: Math.max(0, vida), max, morto, bote: espera > 0.75 ? { x: bx, y: by } : null }));
  const todos = [...jogadores.values()].filter(j => j.classe);
  for (const c of wss.clients) {
    const eu = jogadores.get(c);
    if (!eu) continue;
    const ve = (a, b) => Math.abs(a.x - b.x) < VISAO && Math.abs(a.y - b.y) < VISAO;
    const chefe = chefes[eu.mapa] || { morto: 1 };      // na masmorra não há minimapa
    const outros = todos.filter(j => j !== eu && j.mapa === eu.mapa && ve(eu, j)).map(({ id, x, y, classe, nome, nacao, vida }) => ({ id, x, y, classe, nome, nacao, vida }));
    const ficha = eu.ficha && { ...eu.ficha, vida: eu.vida, classe: eu.classe };
    enviar(c, { salaMasmorra: masmorra.resumo(eu), grupo: grupos.resumo(eu), portal: eu.portal, mapa: eu.mapa, monstros: lista.filter(m => m.mapa === eu.mapa && !m.morto && ve(eu, m)),
      chefao: { q: chefe.q, x: chefe.x, y: chefe.y, morto: chefe.morto > 0 }, jogadores: outros, placar, eu: ficha,
      itens: mundo.itens.filter(i => i.mapa === eu.mapa && ve(eu, i) && (i.tipo !== 'bau' || i.donos.has(chaveDe(eu))))
        .map(({ x, y, tipo }) => ({ x, y, tipo })),
      golpes: mundo.golpes.filter(g => g.mapa === eu.mapa && ve(eu, g)),
      efeitos: mundo.efeitos.filter(g => g.mapa === eu.mapa && ve(eu, g)),
      missoes: eu.missoes.dia === hoje() ? eu.missoes : missoesNovas() });
  }
  mundo.golpes = [];
  mundo.efeitos = [];
}, 66);

const porta = process.env.PORT || 3000;
servidor.listen(porta, () => console.log('Jogo rodando em http://localhost:' + porta));
