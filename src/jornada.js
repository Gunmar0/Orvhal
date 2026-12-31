// primeiros passos e crônicas da semana. Textos, metas e prêmios estão em public/jornada.js
const { PASSOS, VETERANO, PRIMEIRA_SEMANA, NIVEL_CRONICA, ABRE, CRONICAS, premioCronica } = require('../public/jornada');
const { jogadores, enviar } = require('./estado');
const { darXP } = require('./progresso');
const { hoje } = require('./regras');
const DADOS = require('../public/mapas');
const { xpPara } = require('./ritmo');
const pontos = require('./pontos');
const ajustes = require('./ajustes');
const conquistas = require('./conquistas');
const raros = require('./raros');
const TOTAL = PASSOS.length, PARTES = ABRE.length;

// j.jornada = { passo, fez: { comprar: 1, ... }, abates, cronica: { chave, parte, feito }, lidas: [0, 3, ...] }
const nova = () => ({ passo: 0, fez: {}, abates: 0, cronica: { chave: '', parte: 0, feito: 0 }, lidas: [] });
const inteiro = (n, max) => Number.isInteger(n) && n >= 0 ? Math.min(n, max) : 0;
function ler(texto, veterano) {                // o que veio do banco, conferido. Sem nada guardado, o veterano pula os primeiros passos
  let d;
  try { d = JSON.parse(texto); } catch (e) { d = null; }
  if (!d || typeof d !== 'object') return { ...nova(), passo: veterano ? TOTAL : 0 };
  const c = d.cronica || {};
  return { passo: inteiro(d.passo, TOTAL), fez: { ...d.fez }, abates: inteiro(d.abates, 1e9),
    cronica: { chave: String(c.chave || ''), parte: inteiro(c.parte, PARTES), feito: inteiro(c.feito, 1e9) },
    lidas: Array.isArray(d.lidas) ? d.lidas.filter(n => CRONICAS[n]) : [] };
}
const ehVeterano = (fichas, historia) => historia.cap > 0 || Object.values(fichas).some(f => f.nivel >= VETERANO);

// ---------- qual é a crônica de agora ----------
const DIA = 86400000, meioDia = d => Date.parse(d + 'T12:00:00Z');
let guardado = null, ate = 0;                  // refeito 1 vez por segundo: é consultado o tempo todo
function agora() {
  if (!guardado || Date.now() > ate) { guardado = calcular(); ate = Date.now() + 1000; }
  return guardado;
}
const refazer = () => { guardado = null; };    // o dono mudou a crônica pelo bot
function calcular() {                          // n = posição na lista; abertas = quantas partes já abriram
  const semana = pontos.semanaAtual(), dias = Math.round((meioDia(hoje()) - meioDia(semana)) / DIA);
  const escolhida = ajustes.valores.cronica, total = CRONICAS.length;
  const semanas = Math.round((meioDia(semana) - meioDia(PRIMEIRA_SEMANA)) / (7 * DIA));
  const n = escolhida ? (escolhida - 1) % total : (semanas % total + total) % total;
  return { n, chave: `${semana}:${n}`, abertas: ajustes.valores.cronicaLivre ? PARTES : ABRE.filter(d => d <= dias).length };
}
function acertar(j, a = agora()) {             // semana nova (ou outra crônica escolhida): começa do zero
  if (j.jornada.cronica.chave !== a.chave) j.jornada.cronica = { chave: a.chave, parte: 0, feito: 0 };
  return j.jornada.cronica;
}
const podeCronica = j => j.ficha.nivel >= NIVEL_CRONICA;

// ---------- contagem ----------
function fez(j, chave) {                       // comprou, bebeu, usou habilidade...
  const d = j.jornada;
  if (!d || d.passo >= TOTAL || d.fez[chave]) return;
  d.fez[chave] = 1;
  j.jornadaMudou = true;
}
conquistas.aoContar((j, conta, n) => {
  const d = j.jornada;
  if (!d || !j.ficha) return;
  if (conta === 'abates' && d.passo < TOTAL) { d.abates += n; j.jornadaMudou = true; }
  if (!podeCronica(j)) return;
  const a = agora(), c = acertar(j, a), parte = CRONICAS[a.n].partes[c.parte];
  if (!parte || c.parte >= a.abertas || !parte.vale[conta]) return;
  c.feito += parte.vale[conta] * n;
  j.jornadaMudou = true;
});

const pronto = {                               // o que conclui cada passo
  falar: j => j.historia.cap > 0 || j.historia.etapa > 0,
  cacar: j => j.jornada.abates >= PASSOS[1].meta,
  comprar: j => j.jornada.fez.comprar || j.ficha.pocoes >= 5,       // mochila de poções cheia: não dá para comprar
  diaria: j => { const s = raros.situacao(j); return !s || !s.disponivel; }
};
const cumpriu = (j, p) => !!(pronto[p.chave] ? pronto[p.chave](j) : j.jornada.fez[p.chave]);

function pagar(j, { xp = 0, ouro = 0, fragmentos = 0 }) {
  j.ficha.ouro += ouro;
  j.ficha.fragmentos += fragmentos;
  if (xp) darXP(j, xp);
  j.mudou.add(j.classe);
}
const guardar = j => { j.jornadaMudou = true; require('./banco').salvar(j); };       // na hora: prêmio e progresso juntos

function concluirPasso(ws, j) {
  const p = PASSOS[j.jornada.passo++];
  j.passoEm = Date.now();
  pagar(j, p.premio);
  if (j.jornada.passo >= TOTAL) conquistas.contar(j, 'aprendiz');
  enviar(ws, { passoFeito: { titulo: p.titulo, premio: p.premio, fim: j.jornada.passo >= TOTAL } });
  guardar(j);
}
const premioDe = (j, parte) => premioCronica(j.ficha.nivel, parte >= PARTES - 1, DADOS, xpPara(j.ficha.nivel));
function concluirParte(ws, j, a = agora()) {
  const c = acertar(j, a), premio = premioDe(j, c.parte), fim = c.parte >= PARTES - 1;
  pagar(j, premio);
  Object.assign(c, { parte: c.parte + 1, feito: 0 });
  if (fim) {
    if (!j.jornada.lidas.includes(a.n)) j.jornada.lidas.push(a.n);
    conquistas.contar(j, 'cronicas');
  }
  enviar(ws, { cronicaFeita: { n: a.n, parte: c.parte, premio, fim } });
  guardar(j);
}

let espera = 0;
function conferir(dt) {                        // 2 vezes por segundo, para quem está em jogo
  if ((espera -= dt) > 0) return;
  espera = 0.5;
  const a = agora();
  for (const [ws, j] of jogadores) {
    if (!j.ficha || !j.jornada || j.morto) continue;
    const passo = PASSOS[j.jornada.passo];
    if (passo && Date.now() - (j.passoEm || 0) > 2500 && cumpriu(j, passo)) { concluirPasso(ws, j); continue; }       // um aviso de cada vez
    if (!podeCronica(j)) continue;
    const c = acertar(j, a), parte = CRONICAS[a.n].partes[c.parte];
    if (parte && c.feito >= parte.meta) concluirParte(ws, j, a);
  }
  avisarSemana(a);
}
function pularPassos(j) {                      // botão "Pular": sem prêmio
  if (!j.jornada || j.jornada.passo >= TOTAL) return;
  j.jornada.passo = TOTAL;
  j.jornadaMudou = true;
}

// mensagem do bot na segunda-feira, a partir do meio-dia (só se o dono ligar com /avisocronica)
function avisarSemana(a) {
  if (!ajustes.valores.avisoCronica || hoje() !== pontos.semanaAtual()) return;
  const hora = Number(new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo', hour: 'numeric', hourCycle: 'h23' }));
  if (hora < 12 || hora > 20) return;
  const c = CRONICAS[a.n];
  require('./aviso').avisar('cronica-' + hoje(), textoAviso(c));
}
const textoAviso = c => `📜 Nova crônica em Orvhal: "${c.titulo}".\n${c.nome}, tem uma história para contar e precisa da sua ajuda.`;

// ---------- o que a tela recebe (só vai quando muda) ----------
function resumo(j) {
  const d = j.jornada;
  if (!d || !j.ficha) return null;
  const a = agora(), c = acertar(j, a), passo = PASSOS[d.passo];
  return { passo: d.passo, feito: passo && passo.meta ? Math.min(d.abates, passo.meta) : 0,
    cronica: { n: a.n, abertas: a.abertas, parte: c.parte, feito: c.feito, premio: c.parte < PARTES ? premioDe(j, c.parte) : null }, lidas: d.lidas };
}

module.exports = { PASSOS, CRONICAS, TOTAL, PARTES, nova, ler, ehVeterano, fez, conferir, pularPassos, resumo, agora, refazer, textoAviso, acertar, concluirParte };
