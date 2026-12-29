// fragmentos, equipamentos raros e recompensa diária — os números são ajustados aqui
const { hoje } = require('./regras');
const { enviar } = require('./estado');

const RARIDADES = ['', 'raro', 'épico', 'lendário'];
const BONUS_ARMA = [1, 1.10, 1.20, 1.35];        // multiplica o dano
const PROTECAO = [1, 0.95, 0.90, 0.82];          // multiplica o dano recebido
const FORJA = [{ fragmentos: 25, ouro: 300 }, { fragmentos: 50, ouro: 800 }, { fragmentos: 100, ouro: 2000 }];
const REPETIDO = [0, 8, 20, 50];                 // fragmentos no lugar de um item que você já tem
const CHANCE_FRAGMENTO = { cinzento: 0.10, esqueleto: 0.15, espectro: 0.15, lobo: 0.20, golem: 0.25, cavaleiro: 0.30, sombra: 0.30, afogado: 0.32, sapo: 0.32, escorpiao: 0.35, miragem: 0.35, aranha: 0.38, espinheiro: 0.38, mineiro: 0.40, verme: 0.40, harpia: 0.42, sentinela: 0.42, guardiao: 0.45, arauto: 0.45 };
const DO_CHEFE = { chefe: 5, rei: 10, tita: 20, solmorto: 35, hidra: 50, colosso: 70, anciao: 90, devorador: 110, tormenta: 135, eclipse: 180 };
const CHANCES = { chefe: [0.12, 0, 0], rei: [0.18, 0.06, 0], tita: [0.25, 0.12, 0.04], solmorto: [0.30, 0.22, 0.08], hidra: [0.34, 0.26, 0.10], colosso: [0.36, 0.28, 0.13], anciao: [0.36, 0.30, 0.16], devorador: [0.36, 0.32, 0.19], tormenta: [0.34, 0.34, 0.22], eclipse: [0.25, 0.40, 0.35] };   // raro, épico, lendário
const DIAS = [                                   // recompensa de cada dia seguido
  { ouro: 50 }, { ouro: 50, pocoes: 1 }, { fragmentos: 5 }, { ouro: 100 }, { pocoes: 2 }, { fragmentos: 10 }, { ouro: 300, fragmentos: 20 }];

const nomeDe = (classe, peca, grau) => {
  const [item, fem] = peca === 'arma' ? (classe === 'mago' ? ['Cajado', false] : ['Espada', true])
    : (classe === 'mago' ? ['Manto', false] : ['Couraça', true]);
  return `${item} ${[fem ? 'Rara' : 'Raro', fem ? 'Épica' : 'Épico', fem ? 'Lendária' : 'Lendário'][grau - 1]}`;
};

// chamado quando um monstro cai; parte = 1 para quem bateu, 0.5 para companheiro por perto
function largar(ws, j, m, parte) {
  const f = j.ficha, chefe = DO_CHEFE[m.tipo];
  if (!chefe) {
    if (!m.sala && Math.random() < (CHANCE_FRAGMENTO[m.tipo] || 0) * parte) { f.fragmentos++; j.mudou.add(j.classe); }
    return;
  }
  if (m.sala) return;                            // na masmorra os fragmentos vêm no baú
  f.fragmentos += Math.ceil(chefe * parte);
  j.mudou.add(j.classe);
  let sorte = Math.random() / parte, grau = 0;
  for (let g = 3; g >= 1; g--) {                 // testa primeiro o melhor
    if (sorte < CHANCES[m.tipo][g - 1]) { grau = g; break; }
    sorte -= CHANCES[m.tipo][g - 1];
  }
  if (!grau) return;
  const peca = Math.random() < 0.5 ? 'arma' : 'armadura', campo = peca + '_rara';
  if (f[campo] >= grau) {
    f.fragmentos += REPETIDO[grau];
    return enviar(ws, { recado: `Item repetido virou ${REPETIDO[grau]} fragmentos` });
  }
  f[campo] = grau;
  enviar(ws, { recado: `✨ Você ganhou: ${nomeDe(j.classe, peca, grau)}!` });
}

function forjar(ws, j, peca) {                   // cria ou melhora no mercador
  if (!['arma', 'armadura'].includes(peca)) return;
  const f = j.ficha, campo = peca + '_rara', custo = FORJA[f[campo]];
  if (!custo || f.ouro < custo.ouro || f.fragmentos < custo.fragmentos) return;
  f.ouro -= custo.ouro;
  f.fragmentos -= custo.fragmentos;
  f[campo]++;
  j.mudou.add(j.classe);
  enviar(ws, { recado: `⚒️ Forjado: ${nomeDe(j.classe, peca, f[campo])}!` });
}

// ---------- recompensa diária ----------
const ontem = () => new Date(Date.parse(hoje() + 'T12:00:00Z') - 86400000).toISOString().slice(0, 10);
function situacao(j) {                           // o que mostrar na tela
  if (!j.diaria) return null;                    // visitante sem Telegram
  const { dia, seguidos } = j.diaria, feito = dia === hoje();
  return { disponivel: !feito, dia: feito ? seguidos : dia === ontem() ? seguidos % 7 + 1 : 1 };
}
function resgatar(ws, j) {                       // devolve true se deu o prêmio
  const s = situacao(j);
  if (!j.classe || !s || !s.disponivel) return false;
  j.diaria = { dia: hoje(), seguidos: s.dia };
  const f = j.ficha, { ouro = 0, pocoes = 0, fragmentos = 0 } = DIAS[s.dia - 1];
  const couberam = Math.min(pocoes, 5 - f.pocoes), troco = (pocoes - couberam) * 25;   // poção a mais vira ouro
  f.pocoes += couberam;
  f.ouro += ouro + troco;
  f.fragmentos += fragmentos;
  j.mudou.add(j.classe);
  enviar(ws, { recado: `🎁 Dia ${s.dia}: ${[ouro + troco && `+${ouro + troco} ouro`, couberam && `+${couberam} poção(ões)`, fragmentos && `+${fragmentos} fragmentos`].filter(Boolean).join(', ')}` });
  return true;
}

module.exports = { RARIDADES, BONUS_ARMA, PROTECAO, FORJA, DIAS, largar, forjar, situacao, resgatar, nomeDe };
