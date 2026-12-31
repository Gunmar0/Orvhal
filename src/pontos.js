// ranking das nações: pontos da semana (de segunda a domingo) e bônus da nação campeã
const banco = require('./banco');
const ajustes = require('./ajustes');
const { hoje } = require('./regras');
const { jogadores, enviar } = require('./estado');

// ---------- ajuste aqui ----------
const PONTOS = {
  missao: 1,             // cada missão diária cumprida
  guerra: 60,            // vencer a guerra das 21h
  guerraEmpate: 20,      // empate (cada nação) ou vitória sem adversários
  mundial: 300           // divididos conforme o dano de cada nação no chefe semanal (se ele escapar, vale até a metade)
};
const ORIGENS = ['guerra', 'mundial', 'missoes', 'ajuste'];
const NOMES_NACAO = { brasa: 'Brasa', pacto: 'Cinzas' };

// ---------- semanas: a chave é a data da segunda-feira ----------
const somarDias = (dia, n) => new Date(Date.parse(dia + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);
const segundaDe = dia => somarDias(dia, -((new Date(dia + 'T12:00:00Z').getUTCDay() + 6) % 7));
const semanaAtual = () => segundaDe(hoje());

const semanas = new Map();                    // semana -> { brasa: { origem: pontos }, pacto: {...} }
const placarDe = s => {
  if (!semanas.has(s)) semanas.set(s, { brasa: {}, pacto: {} });
  return semanas.get(s);
};
const total = (s, nacao) => Math.round(Object.values(semanas.get(s)?.[nacao] || {}).reduce((a, b) => a + b, 0));
function campeaDe(s) {                        // null = empate ou ninguém pontuou
  const a = total(s, 'brasa'), b = total(s, 'pacto');
  return a === b ? null : a > b ? 'brasa' : 'pacto';
}

// ---------- banco ----------
let pendentes = [];                           // o que ainda não foi gravado
async function carregar() {
  if (!banco.ativo) return;
  const r = await banco.consultar('SELECT semana, nacao, origem, pontos FROM pontos_nacoes WHERE semana >= $1', [somarDias(semanaAtual(), -63)]);
  for (const l of r.rows) {
    const p = placarDe(l.semana)[l.nacao];
    if (p) p[l.origem] = (p[l.origem] || 0) + Number(l.pontos);
  }
}
const carregado = banco.preparar('Placar das nações', () => banco.tabelaPontos.then(carregar), true);
let gravando = Promise.resolve();
const guardar = () => gravando = gravando.then(async () => {
  if (!banco.ativo || !pendentes.length) return;
  const lote = pendentes;
  pendentes = [];
  const junto = new Map();
  for (const [s, n, o, p] of lote) { const k = [s, n, o].join('|'); junto.set(k, (junto.get(k) || 0) + p); }
  const linhas = [...junto].map(([k, p]) => [...k.split('|'), p]);
  try {                                       // um comando só: ou grava tudo, ou tenta de novo depois
    await banco.acompanhar(banco.consultar(`INSERT INTO pontos_nacoes SELECT * FROM unnest($1::text[], $2::text[], $3::text[], $4::float8[])
      ON CONFLICT (semana, nacao, origem) DO UPDATE SET pontos = pontos_nacoes.pontos + EXCLUDED.pontos`,
      [0, 1, 2, 3].map(i => linhas.map(l => l[i]))));
  } catch (e) {
    pendentes.unshift(...lote);
    console.error('Erro ao salvar pontos:', e.message);
  }
});
setInterval(guardar, 10000).unref();

function somar(nacao, origem, pontos) {
  if (!NOMES_NACAO[nacao] || !pontos) return;
  const s = semanaAtual(), p = placarDe(s)[nacao];
  p[origem] = (p[origem] || 0) + pontos;
  if (banco.ativo) pendentes.push([s, nacao, origem, pontos]);
}
// visitantes jogam sem conta, então não valem pontos
const valePonto = j => !banco.ativo || !!j.telegramId;

// ---------- virada da semana e bônus ----------
let vista = semanaAtual();
const campea = () => campeaDe(somarDias(semanaAtual(), -7));
function conferirSemana() {
  const agora = semanaAtual();
  if (agora === vista) return;
  vista = agora;
  const c = campea(), b = ajustes.valores.bonusNacao;
  const texto = c ? `🏆 ${NOMES_NACAO[c]} venceu a semana!${b ? ` +${b}% de XP e ouro para a nação até domingo.` : ''}` : 'A semana terminou empatada. Que comece a próxima!';
  for (const ws of jogadores.keys()) enviar(ws, { recado: texto });
}
const bonusDe = j => j.nacao && j.nacao === campea() ? 1 + ajustes.valores.bonusNacao / 100 : 1;

function resumo() {                           // o que aparece em Menu → Ranking → Nações
  const s = semanaAtual();
  return { inicio: s, fim: somarDias(s, 6), pontos: { brasa: total(s, 'brasa'), pacto: total(s, 'pacto') },
    origens: ORIGENS.map(o => ({ origem: o, brasa: Math.round(placarDe(s).brasa[o] || 0), pacto: Math.round(placarDe(s).pacto[o] || 0) })),
    campea: campea(), bonus: ajustes.valores.bonusNacao, valores: PONTOS,
    anteriores: [...semanas.keys()].filter(x => x < s).sort().reverse().slice(0, 4)
      .map(x => ({ inicio: x, brasa: total(x, 'brasa'), pacto: total(x, 'pacto'), campea: campeaDe(x) })).filter(x => x.brasa || x.pacto) };
}
const limpar = () => { semanas.clear(); pendentes = []; };

async function recarregar() { limpar(); await carregar(); }

module.exports = { semanaAtual, recarregar, PONTOS, NOMES_NACAO, somar, valePonto, bonusDe, conferirSemana, resumo, guardar, limpar, carregado };
