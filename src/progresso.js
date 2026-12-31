// experiência, missões e portal
const { MAPAS, MISSOES, NIVEL_MAX, hoje, missoesNovas } = require('./regras');
const { enviar, vidaMax } = require('./estado');
const { xpPara } = require('./ritmo');
const pontos = require('./pontos');
const conquistas = require('./conquistas');

// abre o portal de cada mapa cujas missões foram feitas; vale para sempre
function liberarPortal(ws, j) {
  MAPAS.forEach((mapa, i) => {
    if (!i || j.abertos.has(i) || !mapa.missoes.every(m => j.missoes[m] >= MISSOES[m].meta)) return;
    j.abertos.add(i);
    j.abertosMudou = true;
    enviar(ws, { liberou: i });
  });
}

function darXP(j, xp) {
  const f = j.ficha;
  j.mudou.add(j.classe);           // antes do nível máximo: quem dá XP quase sempre dá ouro junto, e ele também precisa ser salvo
  if (f.nivel >= NIVEL_MAX) return;
  f.xp += xp;
  while (f.nivel < NIVEL_MAX && f.xp >= xpPara(f.nivel)) {      // o que sobra vale para o próximo nível
    f.xp -= xpPara(f.nivel);
    f.nivel++;
    j.vida = vidaMax(j);
  }
  if (f.nivel >= NIVEL_MAX) f.xp = 0;
}

function avancar(ws, j, nome) {
  if (j.missoes.dia !== hoje()) j.missoes = missoesNovas();
  const { meta, xp } = MISSOES[nome];
  if (j.missoes[nome] >= meta) return;
  j.missoes[nome] = (j.missoes[nome] || 0) + 1;     // missão criada depois de o dia começar
  j.missoesMudou = true;
  if (j.missoes[nome] === meta) {
    darXP(j, xp);
    conquistas.contar(j, 'missoes');
    enviar(ws, { missaoFeita: xp });
    if (pontos.valePonto(j)) pontos.somar(j.nacao, 'missoes', pontos.PONTOS.missao);
  }
  liberarPortal(ws, j);
}

module.exports = { liberarPortal, darXP, avancar };
