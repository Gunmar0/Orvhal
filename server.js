// ponto de partida: entrega o jogo, recebe os jogadores e move o mundo
const http = require('http');
const { WebSocketServer } = require('ws');
const { MEIO, POR_MAPA, VISAO, BASES, MERCADOR, FERREIRO, dxDoPortal, livre, perTo } = require('./src/mapa');
const { MAPAS, PRECOS, NOMES, hoje, missoesNovas, nomeItem, FRAGMENTOS_DESMONTE } = require('./src/regras');
const inventario = require('./src/inventario');
const ritmo = require('./src/ritmo');
const ajustes = require('./src/ajustes');
const { jogadores, mundo, enviar, chaveDe, vidaMax, vidaEmPorcento, esperaTroca } = require('./src/estado');
const poderes = require('./src/poderes');
const { liberarPortal } = require('./src/progresso');
const { monstros, atualizarMonstro, precisaAtualizar } = require('./src/monstros');
const { pegarItens, guardarBau } = require('./src/itens');
const { atacar, pedirAtaque, usarHabilidade, protegido } = require('./src/combate');
const alvos = require('./src/alvo');
const banco = require('./src/banco');
const telegram = require('./src/telegram');
const moderacao = require('./src/moderacao');
const chat = require('./src/chat');
const grupos = require('./src/grupo');
const masmorra = require('./src/masmorra');
const morte = require('./src/morte');
const guerra = require('./src/guerra');
const admin = require('./src/admin');
const raros = require('./src/raros');
const historia = require('./src/historia');
const pontos = require('./src/pontos');
const mundial = require('./src/mundial');
const conquistas = require('./src/conquistas');
const jornada = require('./src/jornada');
const convites = require('./src/convites');
const arquivos = require('./src/arquivos');
const { enviarEstado, podeEnviar } = require('./src/rede');

const servidor = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/telegram' && telegram.ativo) return telegram.receberDoBot(req, res);
  arquivos.entregar(req, res);
});
const wss = new WebSocketServer({ server: servidor, maxPayload: 4096 });
let proximoId = 1;

// uma entrada de cada vez por conta: a segunda só começa quando a primeira terminou, e então a derruba
const entradas = new Map();                    // conta -> última entrada pedida
async function naVez(conta, entrar) {
  if (!conta) return entrar();
  const chave = String(conta), antes = entradas.get(chave) || Promise.resolve();
  const vez = antes.catch(() => {}).then(entrar);
  entradas.set(chave, vez);
  try { return await vez; } finally { if (entradas.get(chave) === vez) entradas.delete(chave); }
}

// limite de velocidade: cada herói tem uma reserva de passos que enche com o tempo.
// O herói anda 160 por segundo; a reserva cobre até 2 segundos de internet atrasada
const RITMO = 200, RESERVA = 320;
function podeAndar(j, distancia, agora) {
  j.reserva = Math.min(RESERVA, (j.reserva ?? RESERVA) + RITMO * (agora - (j.reservaEm ?? agora)) / 1000);
  j.reservaEm = agora;
  if (distancia > j.reserva) { j.apressado = (j.apressado || 0) + 1; return false; }
  j.reserva -= distancia;
  return true;
}

setInterval(() => jogadores.forEach(banco.salvar), 10000);
process.on('SIGTERM', async () => {             // salva antes de o Render reiniciar
  wss.clients.forEach(c => { if (c.readyState === 1) c.send(JSON.stringify({ atualizando: true })); });
  for (const [ws, j] of jogadores) guardarBau(ws, j);
  await Promise.all([...[...jogadores.values()].map(banco.salvar), pontos.guardar(), mundial.guardar()]);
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
        if (telegram.vencido(m.auth)) {           // nunca vira visitante sem avisar
          enviar(ws, { loginVencido: true });
          return ws.close(4001);
        }
        const user = telegram.validar(m.auth);
        if (!user && telegram.ativo && !ajustes.valores.visitantes) {      // sem conta do Telegram (no PC, sem o bot, pode)
          enviar(ws, { soTelegram: true });
          return ws.close(4002);
        }
        const telegramId = user ? user.id : null;
        await banco.esperarPreparo();
        await naVez(telegramId, async () => {
          if (ws.readyState !== 1) return;
          const geracao = banco.geracao();
          if (admin.zerando()) return ws.close();
          if (await admin.banido(telegramId)) {
            enviar(ws, { expulso: 'Sua conta foi bloqueada neste jogo.' });
            return ws.close(4000);
          }
          for (const [outra, o] of jogadores) {     // mesma conta em outro aparelho
            if (!telegramId || o.telegramId !== telegramId) continue;
            jogadores.delete(outra);
            guardarBau(outra, o);
            o.caiu = true;
            enviar(outra, { outroAparelho: true });
            outra.close(4000);
            await banco.salvar(o);
          }
          if (telegramId) await banco.esperarGravacao(telegramId);      // o que ainda estava sendo salvo
          const fichas = await banco.carregar(telegramId);
          const nacao = await banco.carregarNacao(telegramId);
          const missoes = await banco.carregarMissoes(telegramId);
          const abertos = await banco.carregarLiberados(telegramId);
          const diaria = await banco.carregarDiaria(telegramId);
          const progressoHistoria = await banco.carregarHistoria(telegramId);
          const feitos = await banco.carregarConquistas(telegramId);
          const caminhada = await banco.carregarJornada(telegramId, jornada.ehVeterano(fichas, progressoHistoria));
          const premioMundial = await mundial.temPremio(telegramId);
          const bloqueados = await moderacao.carregarBloqueios(telegramId);
          if (ws.readyState !== 1) return;
          if (geracao !== banco.geracao() || admin.zerando()) return ws.close();     // houve um reset no meio
          jogadores.set(ws, { id, telegramId, nacao, fichas, missoes, abertos, diaria, historia: progressoHistoria, conquistas: feitos, jornada: caminhada, premioMundial, mapa: 0, recargas: {}, mudou: new Set(), x: MEIO, y: MEIO, vida: 100,
            espera: 0, ignorar: 0, classe: null, ficha: null,
            bloqueados, denunciadas: new Set(),
            nome: moderacao.filtrar(String((user && user.first_name) || 'Viajante').slice(0, 16)) });
          banco.salvarNome(telegramId, jogadores.get(ws).nome).catch(e => console.error('Erro ao salvar nome:', e.message));
          convites.carregar(jogadores.get(ws));
          enviar(ws, { entrou: { nacao } });
          liberarPortal(ws, jogadores.get(ws));
          if (!telegramId || !banco.ativo) enviar(ws, { convidado: true });
        });
        return;
      }
      if (m.nacao) {                              // a escolha é feita uma única vez
        if (j.nacao || !Object.hasOwn(BASES, m.nacao)) return;
        j.nacao = banco.ativo && j.telegramId ? await banco.escolherNacao(j.telegramId, m.nacao) : m.nacao;
        enviar(ws, { entrou: { nacao: j.nacao } });
        return;
      }
      if (m.ranking === 'nacoes') return enviar(ws, { nacoes: pontos.resumo() });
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
      if (m.voltar) {                             // botão da tela de morte
        if (!j.morto) return;
        const lugar = morte.levantar(j);
        j.vida = vidaMax(j);
        if (lugar.sair) return masmorra.sair(ws, j);
        Object.assign(j, lugar);
        return enviar(ws, { voltou: lugar });
      }
      if (m.mundial) return enviar(ws, { infoMundial: mundial.info() });
      if (m.masmorra !== undefined) {
        if (m.masmorra === 'sair') return masmorra.sair(ws, j);
        const motivo = m.masmorra === 'entrar' && masmorra.entrar(ws, j);
        if (motivo) enviar(ws, { recado: motivo });
        return;
      }
      if (m.grupo !== undefined) {                // criar, entrar ou sair
        if (m.grupo === 'aceitar') return chat.aceitar(ws, j);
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
      if (m.chat !== undefined) return chat.falar(ws, j, Object(m.chat));
      if (m.moderar !== undefined) return await chat.moderar(ws, j, m);
      if (m.online) return chat.listar(ws, j);
      if (m.convidar !== undefined) return chat.convidar(ws, j, Number(m.convidar));
      if (m.alvo !== undefined) return alvos.escolher(j, m.alvo);
      if (m.habilidade !== undefined) return usarHabilidade(ws, j, Number(m.habilidade));
      if (m.comprar !== undefined) {             // poção no Mercador, equipamento no Ferreiro
        const item = String(m.comprar);
        if (!j.ficha || !Object.hasOwn(PRECOS, item) || !perTo(j, 80, 90, item === 'pocao' ? MERCADOR : FERREIRO)) return;
        const preco = PRECOS[item](j.ficha);
        if (preco === null || j.ficha.ouro < preco) return;
        j.ficha.ouro -= preco;
        j.ficha[NOMES[item]]++;
        jornada.fez(j, item === 'pocao' ? 'comprar' : 'melhorar');
        j.mudou.add(j.classe);
        return;
      }
      if (m.viajar !== undefined) {              // só atravessando um portal
        const destino = m.viajar;
        if (!j.classe || j.morto || j.mapa >= 10 || !Number.isInteger(destino) || !MAPAS[destino] || Math.abs(destino - j.mapa) !== 1) return;
        const subindo = destino > j.mapa;
        if (!perTo(j, -80, 70, dxDoPortal(j.mapa, subindo))) return;
        if (subindo && (j.ficha.nivel < MAPAS[destino].nivel || !j.abertos.has(destino))) return;
        j.mapa = destino;
        Object.assign(j, BASES[j.nacao]);
        j.ignorar = Date.now() + 500;
        j.ultimo = Date.now();
        return;
      }
      if (m.equipar !== undefined || m.desequipar !== undefined) {
        if (j.ficha && (m.equipar !== undefined ? inventario.equipar(j.ficha, m.equipar) : inventario.desequipar(j.ficha, m.desequipar))) {
          j.vida = Math.min(j.vida, vidaMax(j));          // tirar o elmo reduz a vida máxima
          j.mudou.add(j.classe);
        }
        return;
      }
      if (m.desmontar !== undefined) {           // só perto do Ferreiro, pagando a taxa
        const item = j.ficha && perTo(j, 80, 90, FERREIRO) && inventario.desmontar(j.ficha, m.desmontar);
        if (item) {
          j.mudou.add(j.classe);
          enviar(ws, { recado: `♻️ ${nomeItem(j.classe, item.peca, item.grau, item.conj)} desmontado: +${FRAGMENTOS_DESMONTE[item.grau]} fragmentos` });
        }
        return;
      }
      if (m.vender !== undefined) {              // materiais, só perto do Mercador
        const venda = j.ficha && perTo(j, 80, 90, MERCADOR) && inventario.vender(j.ficha, String(m.vender));
        if (venda) {
          j.mudou.add(j.classe);
          enviar(ws, { recado: `💰 ${venda.n}x ${venda.nome}: +${venda.ouro} ouro` });
        }
        return;
      }
      if (m.forjar !== undefined) {              // só perto do Ferreiro
        if (j.ficha && perTo(j, 80, 90, FERREIRO)) raros.forjar(ws, j, String(m.forjar));
        return;
      }
      if (m.historia !== undefined) return historia.conversar(ws, j, Object(m.historia));
      if (m.pularPassos) return jornada.pularPassos(j);
      if (m.amigos) return await convites.mostrar(ws, j);
      if (m.conquistas) return conquistas.mostrar(ws, j);
      if (m.titulo !== undefined) return conquistas.escolher(ws, j, String(m.titulo));
      if (m.diaria) {
        if (raros.resgatar(ws, j)) await banco.salvarDiaria(j.telegramId, j.diaria);
        return;
      }
      if (m.pocao) {
        if (j.ficha && !j.morto && j.ficha.pocoes > 0 && j.vida < vidaMax(j)) {
          j.ficha.pocoes--;
          jornada.fez(j, 'beber');
          j.vida = Math.min(vidaMax(j), j.vida + Math.round(vidaMax(j) * 0.4));
          j.mudou.add(j.classe);
        }
        return;
      }
      if (!Number.isFinite(m.x) || !Number.isFinite(m.y)) return;
      const classe = j.nacao && ['mago', 'guerreiro'].includes(m.classe) ? m.classe : null;
      if (classe !== j.classe && esperaTroca(j)) return;      // no meio da luta: o herói continua onde está
      if (classe !== j.classe) { guardarBau(ws, j); j.ferido = 0; j.morto = null; j.caiu = true; j.classe = classe; j.ficha = classe && j.fichas[classe]; j.vida = vidaMax(j); j.mapa = 0; if (classe) Object.assign(j, BASES[j.nacao]); j.ignorar = Date.now() + 500; j.ultimo = Date.now(); }
      if (!classe || j.morto) j.querAtacar = 0;
      else if (m.a === 1) pedirAtaque(j);          // Espaço ou botão de ataque apertado
      const agora = Date.now();
      if (classe && !j.morto && agora > j.ignorar) {
        // ninguém salta longe em uma mensagem só, nem passa da reserva de passos (podeAndar)
        const limite = 240 * Math.min((agora - (j.ultimo || agora)) / 1000, 1) + 40;
        const passo = Math.hypot(m.x - j.x, m.y - j.y);
        if (passo <= limite && livre(m.x, m.y, j.mapa) && podeAndar(j, passo, agora)) { j.x = m.x; j.y = m.y; }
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
    if (j) { guardarBau(ws, j); banco.salvar(j); }
  });
});

let antes = Date.now();
setInterval(() => {
  const agora = Date.now(), dt = Math.min((agora - antes) / 1000, 0.1);
  antes = agora;
  for (const [ws, j] of jogadores) atacar(ws, j, dt);
  const porMapa = new Map();                  // quem está jogando em cada mapa
  for (const j of jogadores.values()) if (j.classe) porMapa.set(j.mapa, [...porMapa.get(j.mapa) || [], j]);
  monstros.forEach((m, i) => { if (precisaAtualizar(m, porMapa)) atualizarMonstro(m, i, dt); });
  masmorra.atualizarSalas(dt);
  pegarItens(dt);
  guerra.atualizarGuerra(dt);
  mundial.atualizar(dt);
  pontos.conferirSemana();
  conquistas.conferir(dt);
  jornada.conferir(dt);
  convites.conferir(dt);
  const chefes = MAPAS.map((_, mapa) => monstros[mapa * POR_MAPA + POR_MAPA - 1]);
  const lista = [];                                            // só os vivos de mapas com gente
  monstros.forEach(({ x, y, chefe, tipo, mapa, vida, max, morto, espera, bx, by, gelado, perigos, mira }, id) => { if (!morto && porMapa.has(mapa)) lista.push({ id, x, y, chefe, tipo, mapa,
    perigos, mira: mira && { x: mira.x, y: mira.y },          // ataques de chefe sendo preparados
    gelado: gelado > 0,
    vida: Math.max(0, vida), max, morto, bote: espera > 0.75 && bx !== undefined ? { x: bx, y: by } : null }); });
  const todos = [...jogadores.values()].filter(j => j.classe);
  for (const c of wss.clients) {
    const eu = jogadores.get(c);
    if (!eu || !podeEnviar(c)) continue;
    const ve = (a, b) => Math.abs(a.x - b.x) < VISAO && Math.abs(a.y - b.y) < VISAO;
    const chefe = chefes[eu.mapa] || { morto: 1 };      // na masmorra não há minimapa
    const outros = todos.filter(j => j !== eu && !j.morto && !poderes.invisivel(j) && j.mapa === eu.mapa && ve(eu, j)).map(o => ({ id: o.id, x: o.x, y: o.y, classe: o.classe, nome: o.nome, nacao: o.nacao, vida: vidaEmPorcento(o), protegido: protegido(o), titulo: conquistas.titulo(o) }));
    // a mochila só é enviada quando muda
    const ficha = eu.ficha && { ...eu.ficha, mochila: undefined, materiais: undefined, vida: eu.vida, vidaMax: vidaMax(eu), classe: eu.classe, xpMeta: ritmo.xpPara(eu.ficha.nivel), esperaTroca: esperaTroca(eu), protegido: protegido(eu) };
    const marca = eu.ficha && `${eu.classe}:${eu.ficha.versao}`;
    if (marca && eu.mochilaEnviada !== marca) { eu.mochilaEnviada = marca; ficha.mochila = eu.ficha.mochila; ficha.materiais = eu.ficha.materiais; }
    enviarEstado(c, eu, { caido: !!eu.morto, alvos: alvos.resumo(eu), guerra: guerra.resumo(eu), mundial: mundial.resumo(eu), salaMasmorra: masmorra.resumo(eu), grupo: grupos.resumo(eu), abertos: [...eu.abertos], chanceConjunto: ajustes.valores.chanceConjunto, diaria: raros.situacao(eu), historia: eu.historia, jornada: jornada.resumo(eu), titulo: conquistas.titulo(eu), poderes: poderes.resumo(eu), mapa: eu.mapa, monstros: lista.filter(m => m.mapa === eu.mapa && !m.morto && ve(eu, m)),
      lapide: eu.mapa === 0 && chefe.morto > 0 ? { x: chefe.x, y: chefe.y, tempo: Math.ceil(chefe.morto) } : null,   // onde o Chefe do Campo caiu
      chefao: { morto: chefe.morto > 0 }, jogadores: outros, eu: ficha,   // o lugar do chefe não é enviado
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

// teste no PC: comandos de admin digitados no terminal do "npm start" (nunca no Render, nem com o bot ligado)
if (!telegram.ativo && !process.env.RENDER) {
  const responder = texto => console.log('\n' + texto + '\n');
  require('readline').createInterface({ input: process.stdin }).on('line', linha => {
    const texto = linha.trim();
    if (!texto) return;
    const achou = admin.executar({ text: texto, from: { id: 1 }, chat: { id: 1 } },
      { admin: '1', local: true, responder, enviarMensagem: async () => {}, enviarArquivo: async () => false, menuDe: () => {} });
    if (!achou) responder('Comando desconhecido. Digite /ajuda para ver a lista.');
  });
  console.log('Teste no PC: digite os comandos de admin aqui, por exemplo /mundial teste 10');
}
