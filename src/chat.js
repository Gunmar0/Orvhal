// chat (global, grupo e privado), convites para o grupo e denúncias
const { jogadores, enviar, chaveDe } = require('./estado');
const grupos = require('./grupo');
const moderacao = require('./moderacao');
const telegram = require('./telegram');
const conquistas = require('./conquistas');

const numeros = new Map();         // conta -> número público (o do Telegram nunca é enviado)
function numeroDe(j) {
  const chave = chaveDe(j);
  if (!numeros.has(chave)) numeros.set(chave, numeros.size + 1);
  return numeros.get(chave);
}
const achar = numero => [...jogadores].find(([, o]) => numeroDe(o) === numero);
const falas = new Map();           // últimas mensagens, para bloquear ou denunciar
const convites = new Map();        // conta convidada -> { grupo de quem convidou, validade }
let proximaFala = 1;
const recado = (ws, texto) => enviar(ws, { recado: texto });

function falar(ws, j, dados) {
  const original = String(dados.texto || '').trim().slice(0, 80);
  if (!j.telegramId) return enviar(ws, { semChat: true });   // só quem entrou pelo Telegram fala
  if (!original || !j.nacao || Date.now() - (j.falou || 0) < 1500) return;
  const minutos = moderacao.minutosSilenciado(j.telegramId);
  if (minutos) return enviar(ws, { silenciado: minutos });
  const canal = ['grupo', 'privado'].includes(dados.canal) ? dados.canal : 'global';
  let destinos = [...jogadores], alvo = null;
  if (canal === 'grupo') {
    if (!grupos.resumo(j)) return recado(ws, 'Você não está em um grupo');
    destinos = [[ws, j], ...grupos.online(j)];
  } else if (canal === 'privado') {
    alvo = achar(Number(dados.para));
    if (!alvo || alvo[1] === j) return recado(ws, 'Esse jogador não está online');
    destinos = [[ws, j], alvo];
  }
  j.falou = Date.now();
  const fala = { id: proximaFala++, autor: String(j.telegramId), nome: j.nome, original };
  falas.set(fala.id, fala);
  if (falas.size > 300) falas.delete(falas.keys().next().value);
  const texto = moderacao.filtrar(original);
  for (const [c, o] of destinos) {
    if (o.bloqueados.has(fala.autor)) continue;
    const voce = o === j, outro = canal !== 'privado' ? null : voce ? alvo[1] : j;
    enviar(c, { fala: { id: fala.id, pid: numeroDe(j), nome: j.nome, titulo: conquistas.titulo(j), nacao: j.nacao, texto, canal, voce,
      com: outro && numeroDe(outro), comNome: outro && outro.nome } });
  }
}

function listar(ws, j) {           // quem está jogando agora
  if (Date.now() - (j.listou || 0) < 1000) return;
  j.listou = Date.now();
  enviar(ws, { online: [...jogadores.values()].filter(o => o !== j && o.classe && !require('./poderes').invisivel(o)).slice(0, 50)
    .map(o => ({ pid: numeroDe(o), nome: o.nome, nacao: o.nacao, nivel: o.ficha.nivel })) });
}

function convidar(ws, j, numero) {
  if (!j.nacao || Date.now() - (j.convidou || 0) < 3000) return;
  j.convidou = Date.now();
  const alvo = achar(numero);
  if (!alvo || alvo[1] === j) return recado(ws, 'Esse jogador não está online');
  const [c, o] = alvo;
  if (o.nacao !== j.nacao) return recado(ws, 'Só dá para convidar gente da sua nação');
  const resumo = grupos.resumo(j) || (grupos.criarGrupo(j), grupos.resumo(j));
  recado(ws, `Convite enviado para ${o.nome}`);
  if (o.bloqueados.has(String(j.telegramId))) return;
  convites.set(chaveDe(o), { codigo: resumo.codigo, ate: Date.now() + 60000 });
  enviar(c, { convite: { nome: j.nome } });
}

function aceitar(ws, j) {
  const convite = convites.get(chaveDe(j));
  convites.delete(chaveDe(j));
  if (!convite || Date.now() > convite.ate) return recado(ws, 'O convite venceu');
  const erro = grupos.entrarGrupo(j, convite.codigo);
  recado(ws, erro || 'Você entrou no grupo');
}

async function moderar(ws, j, m) {
  if (m.moderar === 'desbloquear') {
    j.bloqueados.clear();
    return moderacao.desbloquearTodos(j.telegramId);
  }
  const fala = falas.get(m.id);
  if (!fala || fala.autor === String(j.telegramId)) return;
  if (m.moderar === 'bloquear') {
    j.bloqueados.add(fala.autor);
    return moderacao.bloquear(j.telegramId, fala.autor);
  }
  // denúncia: só quem entrou pelo Telegram, uma por mensagem, no máximo 1 a cada 5 segundos
  if (m.moderar !== 'denunciar' || !j.telegramId || j.denunciadas.has(fala.id) || Date.now() - (j.denunciou || 0) < 5000) return;
  j.denunciadas.add(fala.id);
  j.denunciou = Date.now();
  const automatico = await moderacao.denunciar(j.telegramId, fala);
  telegram.avisarAdmin(`🚩 Denúncia\n${fala.nome}: ${fala.original}\n` +
    (automatico ? 'Silenciado automaticamente por 1 hora.\n' : '') +
    `\nPara silenciar por 24 h:\n/silenciar ${fala.autor}\nPara liberar:\n/liberar ${fala.autor}`);
}

module.exports = { falar, listar, convidar, aceitar, moderar };
