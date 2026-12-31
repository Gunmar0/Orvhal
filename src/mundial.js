// chefe semanal do mundo: o Forjador da Corrente aparece no altar da Chama, no Campo, e as duas nações lutam contra ele
const { ARENA, MEIO, dist, naTregua, livre } = require('./mapa');
const { MAPAS, TIPOS, PECAS, FRAGMENTOS_DESMONTE, nomeItem, hoje } = require('./regras');
const { xpPara } = require('./ritmo');
const { jogadores, mundo, enviar, chaveDe, vidaMax } = require('./estado');
const poderes = require('./poderes');
const { monstros, criar, morder, habilidadesDoChefe } = require('./monstros');
const { darXP, avancar } = require('./progresso');
const { DO_CHEFE, CHANCES } = require('./raros');
const inventario = require('./inventario');
const ajustes = require('./ajustes');
const pontos = require('./pontos');
const conquistas = require('./conquistas');
const guerra = require('./guerra');
const { avisar } = require('./aviso');
const banco = require('./banco');

// ---------- ajuste aqui (dia, hora e vida mudam pelo bot) ----------
const NOME = 'Forjador da Corrente';
const DURACAO = 30;                   // minutos para derrotá-lo; depois ele escapa
const AVISO = 5;                      // minutos de aviso antes
const VIDA = 80000;                   // para cada participante
const MINIMO = 0.03;                  // parte dessa vida que cada um precisa tirar para ganhar prêmio (3%)
const PASSO = 70, RONDA = 45;         // velocidade dele: atrás de alguém e passeando sozinho (o herói anda 160)
const RESPIRO = 0.5;                  // fica parado este tempo depois de cada golpe
const FOLGA = 110;                    // ele anda por toda a zona, menos esta faixa na borda
const MORDIDA = 12;                   // % da vida de quem fica colado nele
// o dano é em % da vida máxima de cada um, antes da armadura: o risco é parecido em qualquer nível
const ALVO = { tipo: 'ferro', aviso: 1.1, dano: 28, espera: 4.5 };                                   // ferro derretido em um jogador
const MARTELO = { nome: 'martelada', tipo: 'martelada', emVolta: true, raio: 190, aviso: 1.6, dano: 42, espera: 5, marca: { golpe: 'martelada', t: 1600 } };        // martelada em volta dele
const BRASAS = { nome: 'brasas', tipo: 'brasas', raio: 120, aviso: 1.5, dano: 38, espera: 5, varios: 6, marca: { golpe: 'brasas', t: 1500 } };              // brasas sob até 6 jogadores
const FORNALHA = { nome: 'fornalha', tipo: 'fornalha', emVolta: true, raio: 300, aviso: 2.6, dano: 70, espera: 6, marca: { golpe: 'fornalha', t: 2600 } };   // só com menos da metade da vida
const FORA = 60;                      // o empurrão joga os heróis esta distância além da borda da zona
// onda de choque: pega toda a zona de trégua, não tira vida e lança cada um para fora, onde a nação rival pode atacar
const EMPURRAO = { nome: 'onda', tipo: 'empurrao', emVolta: true, centro: ARENA, get raio() { return ARENA.tregua; }, aviso: 2, dano: 0, espera: 5, marca: { golpe: 'onda', t: 2000 }, acertar: lancar };
// ---------- golpes de grupo (o /golpesnovos liga e desliga) ----------
// correntes cruzadas: 3 correntes deitadas e 2 em pé saem do chão em volta dele; entre elas há corredores livres
const CORRENTES = { nome: 'correntes', tipo: 'correntes', aviso: 1.9, dano: 45, espera: 5, meia: 400, larg: 32, vao: 190,
  marcar(m) {
    const marca = { golpe: 'correntes', t: CORRENTES.aviso * 1000, meia: CORRENTES.meia, larg: CORRENTES.larg };
    const desvio = () => Math.round((Math.random() - 0.5) * CORRENTES.vao), dx = desvio(), dy = desvio();
    return [...[-1, 0, 1].map(k => ({ x: Math.round(m.x), y: Math.round(m.y + dy + k * CORRENTES.vao), ...marca })),
      ...[-0.5, 0.5].map(k => ({ x: Math.round(m.x + dx + k * CORRENTES.vao * 1.4), y: Math.round(m.y), pe: 1, ...marca }))];
  },
  resolver(m, perto, ferirEm) {
    const { meia, larg } = CORRENTES, pega = j => m.perigos.some(p => {
      const ao = p.pe ? j.y - p.y : j.x - p.x, longe = p.pe ? j.x - p.x : j.y - p.y;
      return Math.abs(ao) < meia && Math.abs(longe) < larg;
    });
    for (const [ws, j] of perto) if (pega(j)) ferirEm(ws, j, CORRENTES.dano);
    for (const p of m.perigos) mundo.efeitos.push({ x: p.x, y: p.y, mapa: 0, tipo: 'correntes', pe: p.pe, meia });
  } };
// bigorna do céu: cai onde há mais gente. Quem está no círculo divide o golpe; se ninguém estiver, todos na zona sofrem
const BIGORNA = { nome: 'bigorna', tipo: 'bigorna', raio: 120, aviso: 3, soma: 160, teto: 60, vazia: 40, espera: 5,
  marcar(m, perto) {
    const cheio = j => perto.filter(([, o]) => dist(o, j) < 220).length;
    const [, j] = [...perto].sort(([, a], [, b]) => cheio(b) - cheio(a))[0];
    return [{ x: Math.round(j.x), y: Math.round(j.y), raio: BIGORNA.raio, golpe: 'bigorna', t: BIGORNA.aviso * 1000 }];
  },
  resolver(m, perto, ferirEm) {
    const p = m.perigos[0], dentro = perto.filter(([, j]) => dist(j, p) < BIGORNA.raio);
    for (const [ws, j] of dentro.length ? dentro : perto) ferirEm(ws, j, dentro.length ? Math.min(BIGORNA.teto, BIGORNA.soma / dentro.length) : BIGORNA.vazia);
    mundo.efeitos.push({ x: p.x, y: p.y, mapa: 0, tipo: 'bigorna' });
  } };
// elos vivos: aparecem quando a vida dele passa de 75%, 50% e 25%. Enquanto houver um de pé, o Forjador só leva metade do dano
const ELOS = { nome: 'elos', tipo: 'elos', aviso: 1.4, espera: 4, minimo: 2, maximo: 6, vida: 800, tempo: 30, passo: 95, mordida: 7, defesa: 0.5,
  marcar(m, perto) {
    const n = Math.max(ELOS.minimo, Math.min(ELOS.maximo, Math.ceil(perto.length / 2))), giro = Math.random() * 7;
    return Array.from({ length: Math.max(1, Math.min(n, ELOS.maximo - elosDePe().length)) }, (_, i) => {      // nunca passa muito do máximo
      const a = giro + i / n * Math.PI * 2;
      return { x: Math.round(m.x + Math.cos(a) * 110), y: Math.round(m.y + Math.sin(a) * 80), raio: 26, golpe: 'elos', t: ELOS.aviso * 1000 };
    });
  },
  resolver(m) { m.perigos.forEach(chamarElo); } };
const elosDePe = () => luta ? luta.elos.filter(e => !e.morto) : [];
function chamarElo(p) {
  const novo = { x: p.x, y: p.y, tipo: 'elo', mundial: true, elo: true, mapa: 0, vida: ELOS.vida, max: ELOS.vida, dano: 0, espera: 1, morto: 0, tempo: ELOS.tempo, atacantes: new Set() };
  const vago = luta.elos.find(e => e.morto);        // o número do monstro é o lugar na lista: reaproveita em vez de tirar do meio
  if (vago) return Object.assign(vago, novo);
  luta.elos.push(novo);
  monstros.push(novo);
}
function derrubarElo(e) {
  if (e.morto) return;
  e.morto = Infinity;
  mundo.efeitos.push({ x: e.x, y: e.y, mapa: 0, tipo: 'elo' });
}
function moverElos(perto, dt) {
  for (const e of elosDePe()) {
    e.espera -= dt;
    if ((e.tempo -= dt) <= 0) { derrubarElo(e); continue; }
    const [ws, alvo] = [...perto].sort(([, a], [, b]) => dist(a, e) - dist(b, e))[0] || [];
    if (!alvo) continue;
    const d = dist(alvo, e);
    if (d > 30) andar(e, alvo, ELOS.passo * dt);
    if (d < 38) { e.dano = vidaMax(alvo) * ELOS.mordida / 100; morder(e, alvo, ws, d); }
  }
}
const TODOS = [MARTELO, BRASAS, EMPURRAO, FORNALHA, CORRENTES, BIGORNA, ELOS], GOLPES = TODOS.map(g => g.nome);
const golpesDele = m => [MARTELO, BRASAS, ...(ajustes.valores.golpesNovos ? [CORRENTES] : []), EMPURRAO,
  ...(m.vida > m.max / 2 ? [] : [FORNALHA]), ...(ajustes.valores.golpesNovos ? [BIGORNA] : [])];
function pedirGolpe(nome) {           // /golpemundial: vale para o próximo golpe
  if (!luta) return false;
  luta.pedido = TODOS.find(g => g.nome === nome);
  return true;
}
function lancar(ws, j) {
  if (poderes.imortal(j)) return;
  const LANCADO = ARENA.tregua + FORA;
  const base = Math.hypot(j.x - ARENA.x, j.y - ARENA.y) > 1 ? Math.atan2(j.y - ARENA.y, j.x - ARENA.x) : Math.random() * 7;
  for (const giro of [0, 0.2, -0.2, 0.4, -0.4, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 3.14]) {      // desvia de pedras e árvores
    const x = ARENA.x + Math.cos(base + giro) * LANCADO, y = ARENA.y + Math.sin(base + giro) * LANCADO;
    if (!livre(x, y, 0)) continue;
    Object.assign(j, { x, y });
    j.ignorar = j.ultimo = Date.now() + 500;
    enviar(ws, { corrigir: { x, y } });
    enviar(ws, { recado: '💥 O Forjador lançou você para fora! Aqui a trégua não vale.' });
    return;
  }
}
const PREMIO = { ouro: 2, fragmentos: 2, xp: 0.4, pocoes: 2,      // vezes o do chefe mais forte do seu nível; xp = parte do nível
  melhorNacao: 1.3, escapou: 0.4 };

const conta = j => String(chaveDe(j));      // sempre texto: é assim que o número volta do banco
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const horaTexto = min => `${Math.floor(min / 60)}h${min % 60 ? String(min % 60).padStart(2, '0') : ''}`;
const relogio = () => {               // minutos desde a meia-noite em São Paulo, com os segundos
  const [h, m, s] = new Date().toLocaleTimeString('en-GB', { timeZone: 'America/Sao_Paulo' }).split(':').map(Number);
  return h * 60 + m + s / 60;
};
const diaDaSemana = () => new Date(hoje() + 'T12:00:00Z').getUTCDay();
const avisarTodos = recado => { for (const ws of jogadores.keys()) enviar(ws, { recado }); };

let luta = null;                      // { id, teste, fim, m, quem: Map(conta -> participante) }
let fimRecente = null;                // resultado mostrado por 1 minuto
let ultimo = null;                    // último resultado que valeu, para a janela
let feitos = new Set();               // lutas que já aconteceram (para não repetir se o servidor reiniciar)
let pronto = false;
let gravar = 0, conferir = 0;

// ---------- banco: a luta continua de onde parou se o servidor reiniciar ----------
const novoChefe = (vida, max) => ({ x: ARENA.x, y: ARENA.y + 40, chefe: true, mundial: true, tipo: 'forjador', mapa: 0,
  vida, max, dano: 0, espera: 2, morto: 0, atacantes: new Set(), golpe: 0, poderes: { area: MARTELO, alvo: ALVO } });
const chamadas = parte => [0.75, 0.5, 0.25].filter(p => parte < p).length;      // quantas vezes os elos já deveriam ter vindo
async function carregar() {
  await banco.tabelaMundial;
  if (!banco.ativo) { pronto = true; return; }
  const r = await banco.consultar('SELECT id, estado, fim, vida, max, resultado FROM chefe_mundial ORDER BY fim DESC LIMIT 20');
  feitos = new Set(r.rows.map(l => l.id));
  const guardado = r.rows.find(l => l.resultado);
  ultimo = guardado ? JSON.parse(guardado.resultado) : null;
  const aberta = r.rows.find(l => l.estado === 'ativo');
  if (aberta) {
    const d = await banco.consultar('SELECT telegram_id, nome, nacao, dano FROM chefe_dano WHERE id = $1', [aberta.id]);
    luta = { id: aberta.id, teste: false, fim: Number(aberta.fim), m: novoChefe(aberta.vida, aberta.max), quem: new Map(), elos: [], chamou: chamadas(aberta.vida / aberta.max) };
    for (const l of d.rows) luta.quem.set(String(l.telegram_id), { id: String(l.telegram_id), nome: l.nome, nacao: l.nacao, dano: l.dano });
    montar();
  }
  pronto = true;
}
const tentarCarregar = () => carregar().catch(e => { console.error('Chefe semanal:', e.message); setTimeout(tentarCarregar, 15000); });
tentarCarregar();

let fila = Promise.resolve();         // uma gravação de cada vez, na ordem
const naFila = tarefa => { const p = fila.then(tarefa); fila = p.catch(e => console.error('Chefe semanal:', e.message)); return banco.acompanhar(p); };
async function gravarLuta(l, estado, resultado, premios) {
  const contas = [...l.quem.values()].filter(p => p.id);
  // um comando só: o resultado e os prêmios são gravados juntos ou não são gravados
  await banco.consultar(`WITH luta AS (INSERT INTO chefe_mundial (id, estado, fim, vida, max, resultado) VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (id) DO UPDATE SET estado = $2, fim = $3, vida = $4, max = $5, resultado = $6)
    INSERT INTO chefe_dano (id, telegram_id, nome, nacao, dano, premio)
      SELECT $1, * FROM unnest($7::bigint[], $8::text[], $9::text[], $10::float8[], $11::text[])
      ON CONFLICT (id, telegram_id) DO UPDATE SET nome = EXCLUDED.nome, nacao = EXCLUDED.nacao, dano = EXCLUDED.dano, premio = EXCLUDED.premio`,
    [l.id, estado, Math.round(l.fim), l.m.vida, l.m.max, resultado && JSON.stringify(resultado),
      contas.map(p => p.id), contas.map(p => p.nome), contas.map(p => p.nacao), contas.map(p => p.dano), contas.map(p => premios?.get(p) || null)]);
}
const guardar = async () => {
  const l = luta;
  if (l && !l.teste && banco.ativo) await naFila(() => luta === l ? gravarLuta(l, 'ativo', null) : null).catch(() => {});
};

// ---------- começo ----------
const vidaBase = () => Math.round(VIDA * ajustes.valores.vidaMundial / 100);
function montar() {                   // põe o chefe no altar e afasta os monstros
  ARENA.mundial = true;
  monstros.push(luta.m);
  monstros.forEach((m, i) => {
    const longe = m.chefe ? ARENA.tregua + 60 : ARENA.semMonstros + 30;
    if (m.mapa !== 0 || m.mundial || m.morto > 0 || dist(m, ARENA) > longe) return;
    do monstros[i] = criar(i); while (dist(monstros[i], ARENA) <= longe);
  });
}
function comecar(id, minutos, teste) {
  const vida = vidaBase();
  luta = { id, teste, fim: Date.now() + minutos * 60000, m: novoChefe(vida, vida), quem: new Map(), elos: [], chamou: 0 };
  fimRecente = null;
  if (!teste) feitos.add(id);
  montar();
  guardar();
  avisarTodos(`⚒️ O ${NOME} surgiu no altar da Chama, no Campo!${teste ? ' (teste, sem prêmio)' : ''}`);
}

// ---------- luta ----------
// chamado pelo combate. "golpes" = quantos ataques comuns esse golpe vale (habilidades valem mais)
function ferir(ws, j, golpes, alvo) {
  if (!luta || !j?.ficha || alvo?.morto) return;
  const m = luta.m, chave = conta(j);
  // o dono com poderes ligados tira a vida dele, mas não entra na disputa: sem pontos, sem prêmio e sem deixar o chefe mais forte
  let p = poderes.comPoder(j) ? { dano: 0 } : luta.quem.get(chave);
  if (!p) {                           // cada participante novo deixa o chefe mais resistente, sem curar a parte já tirada
    if (luta.quem.size) { const mais = vidaBase(); m.vida += mais * m.vida / m.max; m.max += mais; }
    p = { id: j.telegramId ? String(j.telegramId) : null, nome: j.nome, nacao: j.nacao, dano: 0 };
    luta.quem.set(chave, p);
  }
  p.nome = j.nome;
  // força parecida para todos: o nível 50 vale o dobro do nível 1. O mago ataca mais devagar, então cada golpe vale mais
  const golpe = golpes * 100 * (1 + j.ficha.nivel / 50) * (j.classe === 'mago' ? 1.25 : 1);
  if (alvo?.elo) {                    // quem cuida dos elos também soma dano para o prêmio e para a nação
    const tirou = Math.min(alvo.vida, golpe);
    p.dano += tirou;
    alvo.vida -= tirou;
    if (alvo.vida <= 0) derrubarElo(alvo);
    return;
  }
  const dano = Math.min(m.vida, golpe * (elosDePe().length ? ELOS.defesa : 1));
  p.dano += dano;
  m.vida -= dano;
  if (m.vida <= 0) terminar(true);
}

// a cripta fica dentro da zona: ele dá a volta no prédio em vez de passar por cima
const naCripta = (x, y) => Math.abs(x - MEIO) < 140 && y > MEIO - 225 && y < MEIO + 30;
function andar(m, destino, passo) {
  const d = dist(destino, m);
  if (d < 0.01) return;
  passo = Math.min(passo, d);
  const x = m.x + (destino.x - m.x) / d * passo, y = m.y + (destino.y - m.y) / d * passo;
  if (!naCripta(x, y)) { m.x = x; m.y = y; m.volta = null; return; }
  const eixo = Math.abs(m.x - MEIO) < 140 ? 'x' : 'y';      // de frente para o prédio: segue a parede até a quina
  if (m.volta?.eixo !== eixo) m.volta = { eixo, lado: destino[eixo] >= m[eixo] ? 1 : -1 };
  m[eixo] += m.volta.lado * passo;
}
// sem ninguém por perto, ele passeia pela zona
function ronda(m, dt) {
  if (!m.rota || dist(m.rota, m) < 6 || (m.rota.tempo -= dt) <= 0) {
    const giro = Math.random() * 7, longe = Math.sqrt(Math.random()) * (ARENA.tregua - FOLGA);
    m.rota = { x: ARENA.x + Math.cos(giro) * longe, y: ARENA.y + Math.sin(giro) * longe, tempo: 15 };
    if (naCripta(m.rota.x, m.rota.y)) m.rota = { x: ARENA.x, y: ARENA.y + 40, tempo: 15 };
  }
  andar(m, m.rota, RONDA * dt);
}

function mover(dt) {
  const { m } = luta;
  const perto = [...jogadores].filter(([, j]) => j.classe && !j.morto && !poderes.invisivel(j) && naTregua(j));
  m.espera -= dt;
  if (!m.perigos) {                   // troca o próximo golpe em área, sem repetir
    const lista = golpesDele(m), chamada = ajustes.valores.golpesNovos && luta.chamou < chamadas(m.vida / m.max);
    const area = luta.pedido || (chamada ? ELOS : lista[m.golpe % lista.length]);
    if (m.poderes.area !== area) m.poderes = { area, alvo: ALVO };
    if (luta.pedido || chamada) m.proximaArea = Math.min(m.proximaArea ?? 0, 0.5);
  }
  const preparando = !!m.perigos, mirando = !!m.mira;
  habilidadesDoChefe(m, perto, dt);
  if (!preparando && m.perigos) {     // começou agora
    if (m.poderes.area === ELOS && !luta.pedido) luta.chamou = chamadas(m.vida / m.max);
    luta.pedido = null;
  }
  if (preparando && !m.perigos && m.poderes.area !== ELOS) m.golpe++;
  if (preparando && !m.perigos || mirando && !m.mira) m.conjurando = Math.max(m.conjurando, RESPIRO);
  if (luta?.m !== m) return;
  moverElos(perto, dt);
  if (m.conjurando > 0 || m.mira) return;      // parado enquanto prepara um golpe ou mira o ferro derretido
  const ordem = perto.sort(([, a], [, b]) => dist(a, m) - dist(b, m)), [ws, alvo] = ordem[0] || [];
  if (!alvo) return ronda(m, dt);
  m.rota = null;
  const longe = dist(alvo, ARENA), borda = Math.min(1, (ARENA.tregua - FOLGA) / longe);      // quem foge para a borda não o tira da zona
  const destino = borda < 1 ? { x: ARENA.x + (alvo.x - ARENA.x) * borda, y: ARENA.y + (alvo.y - ARENA.y) * borda } : alvo;
  if (dist(alvo, m) > 34 && dist(destino, m) > 2) andar(m, destino, PASSO * dt);
  if (alvo && dist(alvo, m) < 40) { m.dano = vidaMax(alvo) * MORDIDA / 100; morder(m, alvo, ws, dist(alvo, m)); }
}

// ---------- fim, pontos e prêmios ----------
function desmontar() {
  ARENA.mundial = false;
  for (const m of [...luta.elos, luta.m]) {
    const i = monstros.indexOf(m);
    if (i >= 0) monstros.splice(i, 1);
  }
}
function terminar(venceu) {
  const l = luta, { m, quem } = l;
  const porNacao = { brasa: 0, pacto: 0 };
  // visitantes ajudam a derrubar, mas não valem pontos nem aparecem na lista
  const lista = [...quem.values()].filter(p => (p.id || !banco.ativo) && p.nacao in porNacao).sort((a, b) => b.dano - a.dano);
  for (const p of lista) porNacao[p.nacao] += p.dano;
  const soma = porNacao.brasa + porNacao.pacto;
  const melhor = porNacao.brasa === porNacao.pacto ? null : porNacao.brasa > porNacao.pacto ? 'brasa' : 'pacto';
  const parte = n => soma ? porNacao[n] / soma : 0;
  const ganhos = Object.fromEntries(Object.keys(porNacao).map(n => [n, Math.round(pontos.PONTOS.mundial * (venceu ? 1 : 0.5 * (1 - m.vida / m.max)) * parte(n))]));
  const resultado = { quando: Date.now(), venceu, teste: l.teste, melhor, resto: Math.max(0, Math.ceil(m.vida / m.max * 100)),
    brasa: Math.round(parte('brasa') * 100), pacto: soma ? 100 - Math.round(parte('brasa') * 100) : 0, pontos: ganhos, total: lista.length,
    top: lista.slice(0, 5).map(p => ({ nome: p.nome, nacao: p.nacao, parte: Math.round(p.dano / soma * 1000) / 10 })) };
  const premios = new Map();          // participante -> o que ele tem a receber
  lista.forEach((p, i) => { if (p.dano >= vidaBase() * MINIMO) premios.set(p, JSON.stringify({ venceu, melhor: p.nacao === melhor, lugar: i + 1, total: lista.length })); });
  if (venceu) mundo.efeitos.push({ x: m.x, y: m.y, mapa: 0, tipo: 'queda' });
  for (const e of elosDePe()) derrubarElo(e);
  desmontar();
  luta = null;
  fimRecente = { ...resultado, ate: Date.now() + 60000 };
  const nacao = melhor && (melhor === 'brasa' ? 'A Brasa' : 'O Pacto das Cinzas');
  avisarTodos(`${venceu ? `⚒️ O ${NOME} caiu!` : `O ${NOME} escapou com ${resultado.resto}% da vida.`}${nacao ? ` ${nacao} foi quem mais o feriu.` : ''}${l.teste ? ' (teste, sem prêmio)' : ''}`);
  if (l.teste) return;
  ultimo = resultado;
  for (const n of Object.keys(ganhos)) pontos.somar(n, 'mundial', ganhos[n]);
  pontos.guardar();
  if (venceu) for (const [ws, j] of jogadores) if (j.ficha && quem.get(conta(j))?.dano) avancar(ws, j, 'chefe');
  if (!banco.ativo) {                 // sem banco, o prêmio é entregue só a quem está no jogo
    for (const [ws, j] of jogadores) { const p = quem.get(conta(j)); if (premios.has(p) && j.ficha) darPremio(ws, j, JSON.parse(premios.get(p))); }
    return;
  }
  const concluir = tentativas => naFila(() => gravarLuta(l, venceu ? 'vencido' : 'escapou', resultado, premios)).then(() => {
    for (const j of jogadores.values()) if (premios.has(quem.get(conta(j)))) j.premioMundial = true;
  }, () => { if (tentativas) setTimeout(() => concluir(tentativas - 1), 5000); });
  concluir(20);
}

function premioDe(nivel, { venceu, melhor }) {
  const chefe = MAPAS.filter(r => r.nivel <= nivel).pop().chefe;      // o chefe do mapa mais alto que o nível alcança
  const vezes = (venceu ? 1 : PREMIO.escapou) * (melhor ? PREMIO.melhorNacao : 1);
  const premio = { ouro: Math.round(TIPOS[chefe].ouro * PREMIO.ouro * vezes), fragmentos: Math.round(DO_CHEFE[chefe] * PREMIO.fragmentos * vezes),
    xp: Math.round(xpPara(nivel) * PREMIO.xp * (venceu ? 1 : PREMIO.escapou)), pocoes: PREMIO.pocoes, grau: 0 };
  if (venceu) {                       // item garantido: as chances são as do mesmo chefe, sem a parte em que não cai nada
    const c = CHANCES[chefe];
    let sorte = Math.random() * (c[0] + c[1] + c[2]);
    for (premio.grau = 1; premio.grau < 3 && (sorte -= c[premio.grau - 1]) >= 0;) premio.grau++;
    while (!c[premio.grau - 1]) premio.grau--;
  }
  return premio;
}
function darPremio(ws, j, dados) {
  const f = j.ficha, p = premioDe(f.nivel, dados);
  if (dados.venceu) conquistas.contar(j, 'mundiais');
  let item = null, virou = 0;
  if (p.grau) {
    const peca = PECAS[Math.floor(Math.random() * PECAS.length)];
    item = nomeItem(j.classe, peca, p.grau);
    if (!inventario.adicionar(f, peca, p.grau)) virou = FRAGMENTOS_DESMONTE[p.grau];      // mochila cheia: vira fragmentos
  }
  const pocoes = Math.max(0, Math.min(p.pocoes, 5 - f.pocoes));
  f.ouro += p.ouro;
  f.fragmentos += p.fragmentos + virou;
  f.pocoes += pocoes;
  darXP(j, p.xp);
  j.mudou.add(j.classe);
  enviar(ws, { premioMundial: { ...dados, ouro: p.ouro, fragmentos: p.fragmentos + virou, xp: p.xp, pocoes, item, virou } });
}
// o prêmio fica guardado na conta: quem caiu da conexão recebe quando voltar ao jogo
async function entregar(ws, j) {
  j.premioMundial = false;
  const geracao = banco.geracao();
  try {
    const r = await banco.acompanhar(banco.consultar('UPDATE chefe_dano SET pago = true WHERE telegram_id = $1 AND premio IS NOT NULL AND NOT pago RETURNING premio', [j.telegramId]));
    if (!r.rows.length || geracao !== banco.geracao()) return;
    if (!j.ficha) {                   // trocou de classe bem nessa hora: devolve para depois
      await banco.consultar('UPDATE chefe_dano SET pago = false WHERE telegram_id = $1 AND premio = ANY($2)', [j.telegramId, r.rows.map(l => l.premio)]);
      j.premioMundial = true;
      return;
    }
    for (const l of r.rows) darPremio(ws, j, JSON.parse(l.premio));
    await banco.salvar(j);
  } catch (e) {
    console.error('Prêmio do chefe semanal:', e.message);
    setTimeout(() => { j.premioMundial = true; }, 10000);
  }
}
async function temPremio(telegramId) {
  if (!banco.ativo || !telegramId) return false;
  await banco.tabelaMundial;
  return (await banco.consultar('SELECT 1 FROM chefe_dano WHERE telegram_id = $1 AND premio IS NOT NULL AND NOT pago LIMIT 1', [telegramId])).rows.length > 0;
}

// ---------- relógio ----------
const falta = () => {                 // minutos até a hora marcada, contando só hoje (negativo = já passou)
  return diaDaSemana() === ajustes.valores.diaMundial ? ajustes.valores.horaMundial - relogio() : null;
};
function atualizar(dt) {
  ARENA.tregua = ajustes.valores.zonaMundial;      // o /zonachefe vale na hora
  if (!pronto) return;
  if ((conferir -= dt) <= 0) {        // uma vez por segundo
    conferir = 1;
    for (const [ws, j] of jogadores) if (j.premioMundial && j.ficha) entregar(ws, j);
    const f = falta();
    if (!luta && f !== null && !feitos.has(hoje())) {
      if (f > 0 && f <= AVISO) avisar('mundial-' + hoje(), `⚒️ O ${NOME} chega ao Campo às ${horaTexto(ajustes.valores.horaMundial)}! Junte-se à sua nação no altar da Chama.`);
      // começa com alguém no jogo; se o servidor estava dormindo, ainda vale até o fim do horário
      if (f <= 0 && f > -DURACAO && !guerra.emGuerra() && [...jogadores.values()].some(j => j.classe)) comecar(hoje(), DURACAO, false);
    }
  }
  if (!luta) return;
  if (Date.now() >= luta.fim || luta.m.vida <= 0 || guerra.emGuerra()) return terminar(luta.m.vida <= 0);
  mover(dt);
  if (luta && (gravar -= dt) <= 0) { gravar = 10; guardar(); }
}

function resumo(eu) {                 // o que vai para a tela de cada jogador
  if (luta) {
    const soma = { brasa: 0, pacto: 0 };
    for (const p of luta.quem.values()) if (p.nacao in soma) soma[p.nacao] += p.dano;
    const tudo = soma.brasa + soma.pacto, meu = luta.quem.get(conta(eu))?.dano || 0;
    const brasa = tudo ? Math.round(soma.brasa / tudo * 100) : 0;
    return { fase: 'ativa', zona: ARENA.tregua, teste: luta.teste, elos: elosDePe().length, resta: Math.max(0, Math.ceil((luta.fim - Date.now()) / 1000)), vida: Math.ceil(luta.m.vida / luta.m.max * 1000) / 10,
      brasa, pacto: tudo ? 100 - brasa : 0, meu: tudo ? Math.round(meu / tudo * 1000) / 10 : 0, premio: meu >= vidaBase() * MINIMO,
      x: Math.round(luta.m.x), y: Math.round(luta.m.y) };
  }
  const f = falta();
  if (f > 0 && f <= AVISO && !feitos.has(hoje())) return { fase: 'aviso', resta: Math.ceil(f * 60) };
  if (fimRecente && Date.now() < fimRecente.ate) { const { ate, top, ...r } = fimRecente; return { fase: 'fim', ...r }; }
  return null;
}
// janela do Menu: quando é o próximo e como foi o último
const agenda = () => ({ dia: DIAS[ajustes.valores.diaMundial], hora: horaTexto(ajustes.valores.horaMundial), duracao: DURACAO });
const info = () => ({ nome: NOME, ...agenda(), ultimo });

// ---------- para o admin ----------
function conflito(inicio, minutos) {  // não pode encostar na guerra das 21h (20h55 às 21h15)
  return inicio < 21 * 60 + 15 && inicio + minutos > 20 * 60 + 55;
}
function iniciar(minutos, teste) {    // devolve o motivo, se não der
  if (!pronto) return 'O jogo ainda está carregando. Tente em alguns segundos.';
  if (luta) return 'O chefe semanal já está no mapa.';
  if (guerra.emGuerra()) return 'Há uma guerra em andamento. Espere acabar.';
  if (conflito(relogio(), minutos)) return 'Esse tempo bate com a guerra das 21h. Use menos minutos ou espere até 21h15.';
  comecar(teste ? 'teste' : 'extra-' + Date.now(), minutos, teste);
  return null;
}
const parar = () => { if (!luta) return false; terminar(false); return true; };
const situacao = () => {
  if (luta) {
    const r = resumo({});
    return `${NOME}${luta.teste ? ' (teste)' : ''}: ${r.vida}% da vida, ${luta.quem.size} participante(s), faltam ${Math.ceil(r.resta / 60)} min.\nDano: Brasa ${r.brasa}% × ${r.pacto}% Cinzas.`;
  }
  const a = agenda();
  return `O ${NOME} aparece toda semana: ${a.dia}, às ${a.hora} (até ${DURACAO} min).${ultimo ? `\nÚltimo: ${ultimo.venceu ? 'derrotado' : `escapou com ${ultimo.resto}% da vida`}, ${ultimo.total} participante(s), Brasa ${ultimo.brasa}% × ${ultimo.pacto}% Cinzas.` : '\nAinda não apareceu.'}`;
};
const limpar = () => { feitos = new Set(); ultimo = fimRecente = null; };

const recarregar = () => { limpar(); pronto = false; return tentarCarregar(); };

module.exports = { GOLPES, pedirGolpe, recarregar, NOME, DIAS, DURACAO, conflito, atualizar, ferir, resumo, info, temPremio, guardar, iniciar, parar, situacao, limpar, premioDe, emAndamento: () => !!luta };
