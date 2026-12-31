// guerra das 21h: Brasa e Cinzas disputam a Chama de Orvhal
const { ARENA, BASES, naBase } = require('./mapa');
const { jogadores, enviar, chaveDe } = require('./estado');
const { comPoder } = require('./poderes');
const { darXP } = require('./progresso');
const { monstros, criar } = require('./monstros');
const { avisarGuerra } = require('./aviso');
const nacoes = require('./pontos');
const conquistas = require('./conquistas');

// ---------- ajuste aqui ----------
const HORA = 21, MINUTO = 0;       // horário de Brasília
const DURACAO = 15;                // minutos de guerra
const AVISO = 5;                   // minutos de aviso antes
const PONTOS_ABATE = 5;            // derrubar um rival
const SEGUNDOS_POR_PONTO = 5;      // tempo dominando a área para ganhar 1 ponto
const PARTICIPAR = 60;             // segundos na Chama para ganhar prêmio (ou 1 rival derrubado ou 1 Chama entregue)
const PEGAR = 30;                  // segundos vivo dentro da área para pegar a Chama
const PONTOS_CHAMA = 10;           // levar a Chama até a base da sua nação
const PREMIOS = {
  vitoria: { ouro: 300, xp: 200, pocoes: 2 },
  empate:  { ouro: 150, xp: 100, pocoes: 1 },
  derrota: { ouro: 100, xp: 50, pocoes: 0 }
};

const deTeste = () => String(guerra.id).startsWith('teste');      // não vale ranking nem conquista
let guerra = null;                 // a guerra em andamento
let teste = null;                  // guerra pedida com /guerra
let ultima = null;                 // resultado, mostrado por 1 minuto

const relogio = () => {            // segundos desde a meia-noite em São Paulo
  const [h, m, s] = new Date().toLocaleTimeString('en-GB', { timeZone: 'America/Sao_Paulo' }).split(':').map(Number);
  return h * 3600 + m * 60 + s;
};
function agenda() {                // { fase, resta, id } ou null
  const agora = Date.now();
  if (teste) {
    if (agora < teste.fim) return { fase: 'ativa', resta: (teste.fim - agora) / 1000, id: 'teste' + teste.fim };
    teste = null;
  }
  const t = relogio(), inicio = HORA * 3600 + MINUTO * 60, fim = inicio + DURACAO * 60;
  if (t >= inicio && t < fim) return { fase: 'ativa', resta: fim - t, id: new Date().toDateString() };
  if (t >= inicio - AVISO * 60 && t < inicio) return { fase: 'aviso', resta: inicio - t };
  return null;
}
const avisarTodos = texto => { for (const ws of jogadores.keys()) enviar(ws, { recado: texto }); };
const naChama = j => Math.hypot(j.x - ARENA.x, j.y - ARENA.y) < ARENA.raio;

// a Chama volta ao altar; quem estava pegando começa do zero
function soltar() {
  guerra.portador = null;
  for (const j of jogadores.values()) j.pegando = 0;
}
function cuidarDaChama(dt) {
  for (const j of jogadores.values()) if (j.caiu) {          // morreu (ou trocou de classe)
    j.caiu = false;
    j.pegando = 0;
    if (guerra.portador === j) { soltar(); avisarTodos(`${j.nome} caiu. A Chama voltou ao altar.`); }
  }
  const p = guerra.portador;
  if (p) {
    if (![...jogadores.values()].includes(p) || !p.classe || p.mapa !== 0) {
      soltar();
      return avisarTodos('A Chama voltou ao altar.');
    }
    const base = BASES[p.nacao];
    if (naBase(p.x, p.y) && Math.hypot(p.x - base.x, p.y - base.y) < 120) {
      guerra.pontos[p.nacao] += PONTOS_CHAMA;
      participante(p).entregas++;
      if (!deTeste()) conquistas.contar(p, 'chamas');
      soltar();
      avisarTodos(`${p.nome} levou a Chama à base: +${PONTOS_CHAMA} pontos para ${p.nacao === 'brasa' ? 'a Brasa' : 'as Cinzas'}!`);
    }
    return;
  }
  for (const j of jogadores.values()) {
    if (!j.classe || j.morto || comPoder(j) || j.mapa !== 0 || !naChama(j)) { j.pegando = 0; continue; }
    j.pegando = (j.pegando || 0) + dt;
    if (j.pegando >= PEGAR) {
      soltar();
      guerra.portador = j;
      return avisarTodos(`${j.nome} (${j.nacao === 'brasa' ? 'Brasa' : 'Cinzas'}) pegou a Chama!`);
    }
  }
}

function participante(j) {
  const chave = chaveDe(j);
  if (!guerra.quem.has(chave)) guerra.quem.set(chave, { nacao: j.nacao, tempo: 0, abates: 0, entregas: 0 });
  return guerra.quem.get(chave);
}
function abate(vencedor) {         // chamado pelo combate quando um rival cai
  if (!guerra) return;
  guerra.pontos[vencedor.nacao] += PONTOS_ABATE;
  participante(vencedor).abates++;
}
function comecar(id) {
  guerra = { id, pontos: { brasa: 0, pacto: 0 }, dentro: { brasa: 0, pacto: 0 }, quem: new Map(), portador: null };
  for (const j of jogadores.values()) { j.pegando = 0; j.caiu = false; }
  ARENA.fechada = true;            // durante a guerra os monstros não entram
  monstros.forEach((m, i) => { if (m.mapa === 0 && !m.chefe && !m.mundial && Math.hypot(m.x - ARENA.x, m.y - ARENA.y) < ARENA.semMonstros) monstros[i] = criar(i); });
  avisarTodos('A guerra começou! Dominem a Chama de Orvhal.');
}
function terminar() {
  const { pontos, quem } = guerra;
  const [a, b] = [Math.floor(pontos.brasa), Math.floor(pontos.pacto)];
  const vencedor = a > b ? 'brasa' : b > a ? 'pacto' : null;
  const houveRival = ['brasa', 'pacto'].every(n => [...quem.values()].some(p => p.nacao === n));
  if (quem.size && !deTeste()) {      // ranking das nações (guerra de teste não vale)
    for (const n of vencedor ? [vencedor] : ['brasa', 'pacto']) nacoes.somar(n, 'guerra', vencedor && houveRival ? nacoes.PONTOS.guerra : nacoes.PONTOS.guerraEmpate);
  }
  for (const [ws, j] of jogadores) {
    const p = quem.get(chaveDe(j));
    if (!p || !j.ficha || (p.tempo < PARTICIPAR && !p.abates && !p.entregas)) continue;
    let resultado = !vencedor ? 'empate' : j.nacao === vencedor ? 'vitoria' : 'derrota';
    const semRival = resultado === 'vitoria' && !houveRival;
    if (semRival) resultado = 'empate';   // sem adversário, prêmio menor
    if (resultado === 'vitoria' && !deTeste()) conquistas.contar(j, 'guerras');
    const premio = PREMIOS[resultado];
    j.ficha.ouro += premio.ouro;
    const antes = j.ficha.pocoes;
    j.ficha.pocoes = Math.max(antes, Math.min(5, antes + premio.pocoes));   // no máximo 5
    darXP(j, premio.xp);
    enviar(ws, { premioGuerra: { ...premio, pocoes: j.ficha.pocoes - antes, semRival } });
  }
  ultima = { fase: 'fim', vencedor, brasa: a, pacto: b, ate: Date.now() + 60000 };
  guerra = null;
  ARENA.fechada = false;
}

function atualizarGuerra(dt) {
  const a = agenda();
  if (guerra && (!a || a.id !== guerra.id)) terminar();
  if (a && a.fase === 'aviso') avisarGuerra(new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }));
  if (!a || a.fase !== 'ativa') return;
  if (!guerra) comecar(a.id);
  const dentro = { brasa: 0, pacto: 0 };
  for (const j of jogadores.values()) {
    if (!j.classe || j.morto || comPoder(j) || j.mapa !== 0 || !naChama(j)) continue;
    dentro[j.nacao]++;
    participante(j).tempo += dt;
  }
  guerra.dentro = dentro;
  cuidarDaChama(dt);
  // a nação com mais heróis na Chama ganha 1 ponto a cada 5 segundos
  if (dentro.brasa !== dentro.pacto) guerra.pontos[dentro.brasa > dentro.pacto ? 'brasa' : 'pacto'] += dt / SEGUNDOS_POR_PONTO;
}

function resumo(eu) {              // o que vai para a tela de cada jogador
  const a = agenda();
  if (a && a.fase === 'ativa' && guerra)
    return { fase: 'ativa', resta: Math.ceil(a.resta), brasa: Math.floor(guerra.pontos.brasa), pacto: Math.floor(guerra.pontos.pacto), dentro: guerra.dentro,
      tenho: guerra.portador === eu, pegando: guerra.portador ? 0 : Math.floor(eu.pegando || 0), precisa: PEGAR,
      portador: guerra.portador && { id: guerra.portador.id, nacao: guerra.portador.nacao, x: Math.round(guerra.portador.x), y: Math.round(guerra.portador.y) } };
  if (a && a.fase === 'aviso') return { fase: 'aviso', resta: Math.ceil(a.resta) };
  return ultima && Date.now() < ultima.ate ? ultima : null;
}
const testar = minutos => { teste = { fim: Date.now() + minutos * 60000 }; };
const pararTeste = () => { const havia = !!teste; teste = null; return havia; };

const emGuerra = () => agenda()?.fase === 'ativa';
const carrega = j => guerra?.portador === j;      // está levando a Chama
module.exports = { carrega, emAndamento: () => !!guerra, atualizarGuerra, resumo, abate, testar, pararTeste, emGuerra };
