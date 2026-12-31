// poderes do dono (/deus, /invisivel, /dano): mostra embaixo do herói o que está ligado, para não esquecer
let meusPoderes = null;               // { deus, invisivel, dano }, só chega para quem tem
const receberSemPoderes = receber;
receber = m => {
  receberSemPoderes(m);
  if (m.poderes !== undefined) meusPoderes = m.poderes;
};

const animadoSemPoderes = animado;    // invisível: ele mesmo se vê meio transparente
animado = (quem, ...resto) => {
  if (quem !== 'eu' || !meusPoderes?.invisivel) return animadoSemPoderes(quem, ...resto);
  ctx.save();
  ctx.globalAlpha *= 0.45;
  const r = animadoSemPoderes(quem, ...resto);
  ctx.restore();
  return r;
};

const monstrosSemPoderes = desenharMonstros;
desenharMonstros = () => {
  monstrosSemPoderes();
  if (!classe || !meusPoderes || !el('telaMorte').hidden) return;
  const { deus, invisivel, dano } = meusPoderes;
  const texto = [deus && 'Imortal', invisivel && 'Invisível', dano > 1 && `Dano x${dano}`].filter(Boolean).join(' · ');
  const x = Math.round(tela.width / 2), y = Math.round(tela.height / 2) + 44;
  ctx.save();
  ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 3;
  ctx.font = 'bold 13px serif'; ctx.strokeStyle = '#0b0609'; ctx.fillStyle = '#7fe3ff';
  ctx.strokeText(texto, x, y);
  ctx.fillText(texto, x, y);
  ctx.restore();
};
