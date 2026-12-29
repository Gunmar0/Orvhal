// o que está acontecendo agora, compartilhado entre os arquivos
const jogadores = new Map();   // conexão -> jogador
const mundo = { itens: [], golpes: [], efeitos: [] };
const enviar = (ws, dados) => { if (ws.readyState === 1) ws.send(JSON.stringify(dados)); };
const chaveDe = j => j.telegramId || 'v' + j.id;
const { vidaMaxima } = require('./regras');
const vidaMax = j => vidaMaxima(j.ficha ? j.ficha.nivel : 1);
const vidaEmPorcento = j => Math.round(j.vida / vidaMax(j) * 100);     // para as barras dos outros
module.exports = { jogadores, mundo, enviar, chaveDe, vidaMax, vidaEmPorcento };
