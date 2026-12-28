// o que está acontecendo agora, compartilhado entre os arquivos
const jogadores = new Map();   // conexão -> jogador
const mundo = { itens: [], golpes: [], efeitos: [] };
const enviar = (ws, dados) => { if (ws.readyState === 1) ws.send(JSON.stringify(dados)); };
const chaveDe = j => j.telegramId || 'v' + j.id;
module.exports = { jogadores, mundo, enviar, chaveDe };
