// números do jogo: ajuste aqui monstros, preços, missões e habilidades
const NIVEL_CRIPTAS = 3;
const NIVEL_ERMO = 8;
const TIPOS = {
  cinzento:  { vida: 40,  dano: 7,  vel: 70, xp: 25,  ouro: 5,   missao: 'cinzentos' },
  chefe:     { vida: 400, dano: 18, vel: 70, xp: 200, ouro: 100, missao: 'chefe' },
  esqueleto: { vida: 80,  dano: 12, vel: 60, xp: 45,  ouro: 10,  missao: 'esqueletos' },
  espectro:  { vida: 60,  dano: 10, vel: 95, xp: 45,  ouro: 12,  missao: 'espectros' },
  rei:       { vida: 900, dano: 28, vel: 70, xp: 400, ouro: 250, missao: 'chefe' },
  lobo:      { vida: 130, dano: 18, vel: 105, xp: 80, ouro: 18, missao: 'lobos' },
  golem:     { vida: 220, dano: 24, vel: 45, xp: 95,  ouro: 24, missao: 'golems' },
  tita:      { vida: 2000, dano: 34, vel: 65, xp: 800, ouro: 450, missao: 'chefe' }
};
const PRECOS = {               // preço do próximo nível de cada item
  pocao: f => f.pocoes < 5 ? 25 : null,
  arma: f => f.arma < 10 ? 80 * (f.arma + 1) : null,
  armadura: f => f.armadura < 5 ? 100 * (f.armadura + 1) : null
};
const NOMES = { pocao: 'pocoes', arma: 'arma', armadura: 'armadura' };
const MISSOES = {
  cinzentos: { meta: 10, xp: 100 },
  chefe: { meta: 1, xp: 150 },
  rival: { meta: 1, xp: 100 },
  esqueletos: { meta: 8, xp: 150 },
  espectros: { meta: 8, xp: 150 },
  lobos: { meta: 8, xp: 250 },
  golems: { meta: 6, xp: 250 }
};
const HABILIDADES = {          // recarga em segundos
  guerreiro: [{ nivel: 2, recarga: 6 }, { nivel: 5, recarga: 15 }, { nivel: 8, recarga: 12 }, { nivel: 12, recarga: 30 }],   // Giro, Escudo, Tremor, Fúria
  mago:      [{ nivel: 2, recarga: 6 }, { nivel: 5, recarga: 15 }, { nivel: 8, recarga: 12 }, { nivel: 12, recarga: 30 }]    // Bola de fogo, Cura, Gelo, Meteoro
};
const hoje = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
const missoesNovas = () => ({ dia: hoje(), cinzentos: 0, chefe: 0, rival: 0, esqueletos: 0, espectros: 0, lobos: 0, golems: 0 });
module.exports = { NIVEL_CRIPTAS, NIVEL_ERMO, TIPOS, PRECOS, NOMES, MISSOES, HABILIDADES, hoje, missoesNovas };
