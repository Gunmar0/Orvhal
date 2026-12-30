// envio econômico: cada jogador recebe só o que mudou desde a última mensagem.
// A tela junta as partes e remonta o estado completo em public/js/12-online.js
const LONGE = 540;                 // fora da tela do celular: atualiza 5 vezes por segundo em vez de 15
const FILA = 64 * 1024;            // internet lenta: espera a fila esvaziar em vez de atrasar o jogo
const inteiro = Math.round;
const SO_AGORA = ['golpes', 'efeitos', 'itens'];     // listas com posições quebradas, arredondadas aqui
const curto = o => {               // posições sem casas decimais (a tela desenha em pontos inteiros)
  const r = { ...o };
  for (const k of ['x', 'y', 'x0', 'y0']) if (typeof r[k] === 'number') r[k] = inteiro(r[k]);
  return r;
};

// lista de monstros ou jogadores: devolve [quem mudou, quem saiu], ou null
function mudancas(vistos, lista, eu, rodada) {
  const sairam = new Set(vistos.keys()), mudou = [];
  for (const m of lista) {
    sairam.delete(m.id);
    const antes = vistos.get(m.id);
    if (antes && (rodada + m.id) % 3 && (Math.abs(m.x - eu.x) > LONGE || Math.abs(m.y - eu.y) > LONGE)) continue;
    const agora = {}, parte = { id: m.id };
    let tem = !antes;
    for (const k in m) {
      if (k === 'id') continue;
      const v = m[k], valor = k === 'x' || k === 'y' ? inteiro(v) : v && typeof v === 'object' ? JSON.stringify(v) : v ?? null;
      agora[k] = valor;
      if (antes && antes[k] === valor) continue;
      parte[k] = k === 'x' || k === 'y' ? valor : v ?? null;
      tem = true;
    }
    if (!tem) continue;
    vistos.set(m.id, agora);
    mudou.push(parte);
  }
  for (const id of sairam) vistos.delete(id);
  return mudou.length || sairam.size ? [mudou, [...sairam]] : null;
}

const podeEnviar = ws => ws.readyState === 1 && ws.bufferedAmount <= FILA;
function enviarEstado(ws, eu, estado) {
  const v = ws.visto ||= { campos: {}, monstros: new Map(), jogadores: new Map(), rodada: 0 };
  v.rodada++;
  const partes = [];
  for (const k in estado) {
    if (k === 'monstros' || k === 'jogadores') {
      const d = mudancas(v[k], estado[k], eu, v.rodada);
      if (d) partes.push(`"${k}":${JSON.stringify(d)}`);
      continue;
    }
    const valor = SO_AGORA.includes(k) ? estado[k].map(curto) : estado[k] ?? null;
    if (k === 'golpes' || k === 'efeitos') {         // acontecem uma vez só: não ficam guardados
      if (valor.length) partes.push(`"${k}":${JSON.stringify(valor)}`);
      continue;
    }
    const texto = JSON.stringify(valor);
    if (v.campos[k] === texto) continue;
    v.campos[k] = texto;
    partes.push(`"${k}":${texto}`);
  }
  if (partes.length) ws.send(`{"parte":{${partes.join(',')}}}`);
}

module.exports = { enviarEstado, podeEnviar };
