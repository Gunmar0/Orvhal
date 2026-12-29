// regras do servidor. Mapas, monstros, missões, níveis e preços estão em public/mapas.js
const DADOS = require('../public/mapas');
const NOMES = { pocao: 'pocoes', arma: 'arma', armadura: 'armadura' };
const HABILIDADES = {          // recarga em segundos
  guerreiro: [{ nivel: 2, recarga: 6 }, { nivel: 5, recarga: 15 }, { nivel: 8, recarga: 12 }, { nivel: 12, recarga: 30 }],   // Giro, Escudo, Tremor, Fúria
  mago:      [{ nivel: 2, recarga: 6 }, { nivel: 5, recarga: 15 }, { nivel: 8, recarga: 12 }, { nivel: 12, recarga: 30 }]    // Bola de fogo, Cura, Gelo, Meteoro
};
const hoje = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
const missoesNovas = () => ({ dia: hoje(), ...Object.fromEntries(Object.keys(DADOS.MISSOES).map(k => [k, 0])) });
module.exports = { ...DADOS, NOMES, HABILIDADES, hoje, missoesNovas };
