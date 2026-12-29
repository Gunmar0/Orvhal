// coordenadas no canto do minimapa e nome do mapa logo abaixo
const minimapaSemLugar = desenharMinimapa;
desenharMinimapa = () => {
  minimapaSemLugar();
  const some = el('minimapa').hidden, regiao = DADOS.MAPAS[mapa];
  el('coordenadas').hidden = el('nomeMapa').hidden = some || !regiao;
  if (some || !regiao) return;
  texto('coordenadas', `x ${Math.floor(heroi.x / BLOCO)}, y ${Math.floor(heroi.y / BLOCO)}`);
  texto('nomeMapa', regiao.nomeLongo || regiao.nome);
};
