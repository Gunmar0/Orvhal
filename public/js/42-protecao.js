// iniciantes protegidos: escudo ao lado do nome e avisos quando a proteção para de valer
const IMAGEM_PROTECAO = document.createElement('canvas');
IMAGEM_PROTECAO.width = 12; IMAGEM_PROTECAO.height = 10;
DESENHOS.escudo.forEach((linha, y) => [...linha].forEach((letra, x) => {
  if (letra === '.') return;
  const g = IMAGEM_PROTECAO.getContext('2d');
  g.fillStyle = PALETA[letra];
  g.fillRect(x, y, 1, 1);
}));
function desenharProtecao(x, y) { ctx.drawImage(IMAGEM_PROTECAO, Math.round(x), Math.round(y), 14, 12); }

const meuEscudo = document.createElement('canvas');            // no painel, ao lado do seu nível
meuEscudo.width = 12; meuEscudo.height = 10;
meuEscudo.id = 'meuEscudo';
meuEscudo.hidden = true;
meuEscudo.getContext('2d').drawImage(IMAGEM_PROTECAO, 0, 0);
el('status').append(meuEscudo);

let protecao = null, nivelProtegido = 0;                       // null = ainda não sei
const receberSemProtecao = receber;
receber = m => {
  receberSemProtecao(m);
  if (!classe) { protecao = null; meuEscudo.hidden = true; return; }
  if (!m.eu || m.eu.classe !== classe) return;
  const agora = !!m.eu.protegido;
  if (protecao && !agora) aviso = { texto: status.nivel > nivelProtegido ? 'Sua proteção de iniciante acabou: rivais já podem atacar você' : 'Cuidado: aqui os rivais podem atacar você', tempo: 5 };
  if (protecao === false && agora) aviso = { texto: 'Você está protegido dos rivais', tempo: 3 };
  protecao = agora;
  nivelProtegido = status.nivel;
  meuEscudo.hidden = !agora;
};
