// heróis animados: andar (4 quadros) e atacar (4 quadros)
// Cada quadro é um desenho em letras; CORES_HEROI diz a cor de cada letra. CORES_NACAO muda as cores por nação.
// Em cada lista: quadro 0 = parado, 1 a 4 = andando, 5 a 8 = atacando.
const CORES_HEROI = {"A":"#0b0609","B":"#a3342a","C":"#c9ced6","D":"#8b8f99","E":"#f2efe6","F":"#6fd3ff","G":"#ffd35a","H":"#b8862b","I":"#e8c39e","J":"#5c3a22","K":"#5d606b","L":"#ffffff","M":"#ffd35acc","N":"#ffffff72","O":"#ffffff8c","P":"#ffffff3f","Q":"#ffd35a70","R":"#3b3f9a","S":"#2f7fc0","T":"#b98d6c","U":"#7a5234","V":"#292b6c","W":"#6fd3ffd2","X":"#6fd3ffeb","Y":"#6fd3ff41","Z":"#6fd3ffaf","a":"#6fd3ff78"};
const CORES_NACAO = {"brasa":{"guerreiro":{},"mago":{"#3b3f9a":"#a3342a","#292b6c":"#6e1f1c"}},"pacto":{"guerreiro":{"#a3342a":"#8a5fd0","#6e1f1c":"#5c3d91","#c9ced6":"#a597a3","#8b8f99":"#57495a","#5d606b":"#40353f","#ffd35a":"#f2efe6","#b8862b":"#b8b4ac"},"mago":{"#3b3f9a":"#8a5fd0","#292b6c":"#5c3d91","#ffd35a":"#f2efe6"}}};
const QUADROS_HEROI = {
  guerreiro: [
    ["..........AAAABA",".........ABBBBBBA",".........ABBBBBBA","........ABBAABBBBAAA","........ABA..ABBBBCCA",".........A..ACCCCCCCCA...AA","...........ADDCCCCCCCCA.ACCA","...........ADDCCCCCCCCA.AECA","...........ADDCAAAAFACAACEA","...........ADDCAAAAAACAAECA","...........ADDCCCDCCCCAAECA","...........ADDCCCDCCCCACEA","...........ADDCCCDCCCCACEA","...........ADDCCCCCAACAECA","......AAAAAAAAAAAAAADACEA",".....ADDDDDDDACCCCADDDACAA",".....ADDDDDDDACGGADDDDDAGGA",".....ADDBBBDDACGHGADDIIIAGA",".....ADDBGBDDACGGGCADIIIAA",".....ADDBGBDDACCCCCAAIIIA",".....ADDBBBDDACCCCCDAAAA",".....ADDDDDDDAJGGJJJJA","......ADDDDDAJJGGJJJJA",".......ADDDAAAAAAAAAA","........ADAAKKKAADDDA",".........AAKKKABBADDDA","..........AKKKAABADDDA","..........AJJJJAAAJJJJA","..........AJJJJA.AJJJJA","...........AAAA...AAAA"],
    ["..........AAAABA",".........ABBBBBBA",".........ABBBBBBA","........ABBAABBBBAAA","........ABA..ABBBBCCA",".........A..ACCCCCCCCA..AA","...........ADDCCCCCCCCAACCA","...........ADDCCCCCCCCAACEA","...........ADDCAAAAFACACCEA","...........ADDCAAAAAACACEA","...........ADDCCCDCCCCACEA","...........ADDCCCDCCCACCEA","...........ADDCCCDCCCACCEA","...........ADDCCCCCAAACEA","......AAAAAAAAAAAAAADACEA",".....ADDDDDDDACCCCADDDAAAA",".....ADDDDDDDACGGADDDDDAGGA",".....ADDBBBDDACGHGADDIIIAGA",".....ADDBGBDDACGGGCADIIIAA",".....ADDBGBDDACCCCCAAIIIA",".....ADDBBBDDACCCCCDAAAA",".....ADDDDDDDAJGGJJJJA","......ADDDDDAJJGGJJJJA",".......ADDDAAAAAAAAAAA","........ADAKKKABBADDDDA","........AAKKKKABBADDDDA","........AKKKKA.ABAADDDDA","........AJJJJA..A.ADJJJJA","........AJJJJA.....AJJJJA",".........AAAA.......AAAA"],
    [".........ABBBBBBA",".........ABBBBBBA","........ABBAABBBBAAA","........ABA..ABBBBCCA",".........A..ACCCCCCCCA","...........ADDCCCCCCCCA..AA","...........ADDCCCCCCCCA.ACEA","...........ADDCAAAAFACA.ACEA","...........ADDCAAAAAACAACEA","...........ADDCCCDCCCCAACEA","...........ADDCCCDCCCCAAEA","...........ADDCCCDCCACACEA","...........ADDCCCCCAAAAECA","......AAAAAAAAAAAAAADAGEA",".....ADDDDDDDACCCCADDDAGAA",".....ADDDDDDDACGGADDDDDAGGA",".....ADDBBBDDACGHGADDIIIAA",".....ADDBGBDDACGGGCADIIIA",".....ADDBGBDDACCCCCAAIIIA",".....ADDBBBDDACCCCCDAAAA",".....ADDDDDDDAJGGJJJJA","......ADDDDDAJJGGJJJJA","......AADDDAAAAAAAAAA","......ABADAAKKKAADDDA",".......AAAAAKKABADDDA","..........AKKKAAAJJJJA","..........AKKKA.AJJJJA","..........AJJJJA.AAAA","..........AJJJJA","...........AAAA"],
    ["..........AAAABA",".........ABBBBBBA",".........ABBBBBBA","........ABBAABBBBAAA","........ABA..ABBBBCCA",".........A..ACCCCCCCCA","...........ADDCCCCCCCCA....A","...........ADDCCCCCCCCA...ACA","...........ADDCAAAAFACA..ACECA","...........ADDCAAAAAACA..ACEA","...........ADDCCCDCCCCA.ACECA","...........ADDCCCDCCCCA.ACEA","...........ADDCCCDCCACAACEA","...........ADDCCCCCAAAACCEA","......AAAAAAAAAAAAAADAGCEA",".....ADDDDDDDACCCCADDDAGCA",".....ADDDDDDDACGGADDDDDAGGA",".....ADDBBBDDACGHGADDIIIAA",".....ADDBGBDDACGGGCADIIIA",".....ADDBGBDDACCCCCAAIIIA",".....ADDBBBDDACCCCCDAAAA",".....ADDDDDDDAJGGJJJJA","......ADDDDDAJJGGJJJJA",".......ADDDAAAAAAAAAA",".......AADABAKKDDDDA","........AAAAAKKDDDDA",".............ADDDDA",".............AJJJJJA",".............AJJJJJA","..............AAAAA"],
    [".........ABBBBBBA",".........ABBBBBBA","........ABBAABBBBAAA","........ABA..ABBBBCCA",".........A..ACCCCCCCCA","...........ADDCCCCCCCCA..AA","...........ADDCCCCCCCCA.ACEA","...........ADDCAAAAFACA.ACEA","...........ADDCAAAAAACAACEA","...........ADDCCCDCCCCAACEA","...........ADDCCCDCCCCAAEA","...........ADDCCCDCCACACEA","...........ADDCCCCCAAAAECA","......AAAAAAAAAAAAAADAGEA",".....ADDDDDDDACCCCADDDAGAA",".....ADDDDDDDACGGADDDDDAGGA",".....ADDBBBDDACGHGADDIIIAA",".....ADDBGBDDACGGGCADIIIA",".....ADDBGBDDACCCCCAAIIIA",".....ADDBBBDDACCCCCDAAAA",".....ADDDDDDDAJGGJJJJA","......ADDDDDAJJGGJJJJA",".....ABADDDAAAAAAAAAA","......AAADAAKKKAADDDA",".........A.AKKKAADDA","...........AJJJJDDDA","...........AJJJJDDDA","............AAAAJJJJA","...............AJJJJA","................AAAA"],
    ["..........AAAABA",".........ABBBBBBA......AA",".........ABBBBBBA.....ACCA","........ABBAABBBBAAA..AECA","........ABA..ABBBBCCA.AECA",".........A..ACCCCCCCCAAECA","...........ADDCCCCCCCCAECA","...........ADDCCCCCCCACEA","...........ADDCAAAAFAACEA","...........ADDCAAAAAAACEA","...........ADDCCCDCAGACEAAA","...........ADDCCCDCAGGGGGGGA","...........ADDCCCDCCAAAAAAGA","...........ADDCCCCCAAAIIIAA","......AAAAAAAAAAAAADDDIIIA",".....ADDDDDDDACCCCADDDIIIA",".....ADDDDDDDACGGGADAAAAA",".....ADDBBBDDACGHGCADA",".....ADDBGBDDACGGGCDDA",".....ADDBGBDDACCCCCDDA",".....ADDBBBDDACCCCCDDA",".....ADDDDDDDAJGGJJJJA","......ADDDDDAJJGGJJJJA",".......ADDDAAAAAAAAAAA","........ADAKKKABBADDDDA","........AAKKKKABBADDDDA","........AKKKKA.ABAADDDDA","........AJJJJA..A.ADJJJJA","........AJJJJA.....AJJJJA",".........AAAA.......AAAA"],
    [".........ABBBBBBA.ACCEA",".........ABBBBBBA..ACEA","........ABBAABBBBAAACEA","........ABA..ABBBBCACEA",".........A..ACCCCCCACCEA","...........ADDCCCCCCACEA.A","...........ADDCCCCCAACEAAGA","...........ADDCAAAAGGGGGGGA","...........ADDCAAAAGAAAAAA","...........ADDCCCDCAAAIIIA","...........ADDCCCDCCADIIIA","...........ADDCCCDCADDIIIA","...........ADDCCCCADDDDDA","......AAAAAAAAAAAADDDDDA",".....ADDDDDDDACCCCADDDA",".....ADDDDDDDACGGGCADA",".....ADDBBBDDACGHGCDAA",".....ADDBGBDDACGGGCDDA",".....ADDBGBDDACCCCCDDA",".....ADDBBBDDACCCCCDDA",".....ADDDDDDDAJGGJJJJA","......ADDDDDAJJGGJJJJA",".......ADDDAAAAAAAAAA","........ADAKKKABBADDDA",".........AAKKAABBAADDA",".........AKKKA.ABAADDDA",".........AKKA...A..ADDAA","........AJJJJA.....AJJJJA","........AJJJJA.....AJJJJA",".........AAAA.......AAAA"],
    ["..............A","..........AAAABA",".........ABBBBBBA",".........ABBBBBBA","........ABBAABBBBAAA","........ABA..ABBBBCCLLLLLLL",".........A..ACCCCCLLLLLLLLLLLL","...........ADDCCCCLLMMMMMMMLLLL","...........ADDCCCCCMMMMMMMMMM.LLL","...........ADDCAAAAFNNNNNNNMMMMLLL","...........ADDCAAAANNNNNNNNNNMMMLLL","...........ADDCCCDCCNCA...NNNNMMMLL","...........ADDCCCDCCCCA.....NNNMMMLL","...........ADDCCCDCCCCA.......NNMM.LL","...........ADDCCCCCCACA.......NNNMMLL","......AAAAAAAAAAAAAADA..AA.....NNMMLL",".....ADDDDDDDACCCCADDDAAGGA....NNNMMLL",".....ADDDDDDDACGGADDDDDDAGA.....NNMMLL",".....ADDBBBDDACGHGADDDIIIAAAAA..NNMMLL",".....ADDBGBDDACGGGCAADIIIAEEEEAANNMMLL",".....ADDBGBDDACCCCCDDAIIIACCCCEENNMMLL",".....ADDBBBDDACCCCCDDAAAAAAAAACCNNMMLL",".....ADDDDDDDAJGGJJJJAAGGA....ANNNMMLL","......ADDDDDAJJGGJJJJA.AA.........MLL",".....ABADDDAAAAAAAAAADA","......AAADAKKKABBADDDDDA",".......AKAKKKABBBAADDDDDA",".......AJJJJA.AABA.ADJJJJA",".......AJJJJA...A...AJJJJA","........AAAA.........AAAA"],
    ["..............A","..........AAAABA",".........ABBBBBBA",".........ABBBBBBA","........ABBAABBBBAAA","........ABA..ABBBBCCA",".........A..ACCCCCCCCA","...........ADDCCCCCCCCA","...........ADDCCCCCCCCA","...........ADDCAAAAFACA","...........ADDCAAAAAACA","...........ADDCCCDCCCCA","...........ADDCCCDCCCCA","...........ADDCCCDCCCCA..........O","...........ADDCCCCCCCCA..........OO","......AAAAAAAAAAAAAAAA.......PPQQOO",".....ADDDDDDDACCCADDDA.......PPQQOO",".....ADDDDDDDACGGGADDA.A.....PPPQQOO",".....ADDBBBDDACGHGADDDAGA.....PPQQOO",".....ADDBGBDDACGGGAAIIIAGA....PPQQOO",".....ADDBGBDDACCCCCAIIIAA.....PPQQOO",".....ADDBBBDDACCCCCAIIIACA....PPQQOO",".....ADDDDDDDAJGGJJAAAACECA...PPQQOO","......ADDDDDAJJGGJAGGGAACECA.PPPQQOO","......AADDDAAAAAAAAAGAA.ACECAPPQQOO","......ABADAKKKABBADDADDA.AAEPPPQQOO",".......AKAKKKABBBAADDDDDA..APPQQ.OO",".......AJJJJA.AABA.ADJJJJAPPPQQQOO",".......AJJJJA...A...AJJJJPPPQQQOO","........AAAA.........AAAA.PQQQOOO","...........................QQOOO","............................OOO","............................O"]
  ],
  mago: [
    ["..........AAAAAARA",".........ARRRRRRRA","..........AARRRRRRA","............ARRRRRA","............ARRRGGRA..AAA","...........ARRRRGGRA.AFEFA","...........ARRRRRRRRAAFFFA","..........ARGGGGGGGGGASSSA",".........ARRRRRRRRRRRRAAAA","..........AAATTIIIIIIAAUUA","............ATTAIIAIIAAUUA","............ATTAIIAIIAAUUA","............AEEEEEEEEAUUA","............AECCEEEEEAUUA","...........AVACCEEEEAAUUA","...........AVAEEEEEARAUUA","...........AVAEEEEARRRAAA","...........AVVAEEARRRIIIA","..........AVVVVAEEAARIIIA","..........AVVVVAEEEAAIIIA","..........AVVVRRAEARRAAAA","..........AGGGGGGAGGGAUUA","..........AVVVRRGRRRAUUA","..........AVVVRRGRRRAUUA",".........AVVVVRRGRRRAUUA",".........AVVVVRRGRRRAUUA",".........AVVVVRRRRRRAUUA","..........AAAAAAAAAAAAA","..........AJJJJA.AJJJJA","...........AAAA...AAAA"],
    ["..........AAAAAARA",".........ARRRRRRRA","..........AARRRRRRA","............ARRRRRA","............ARRRGGRA..AAA","...........ARRRRGGRA.AFEFA","...........ARRRRRRRRAAFFFA","..........ARGGGGGGGGGASSSA",".........ARRRRRRRRRRRRAAAA","..........AAATTIIIIIIAAUUA","............ATTAIIAIIAAUUA","............ATTAIIAIIAAUUA","............AEEEEEEEEAUUA","............AECCEEEEEAUUA","...........AVACCEEEEAAUUA","...........AVAEEEEEARAUUA","...........AVAEEEEARRRAAA","..........AVVVAEEARRRIIIA","..........AVVVVAEEAARIIIA","..........AVVVVAEEEAAIIIA","..........AVVVRRAEARRAAAA",".........AVGGGGGGAGGGAUUA",".........AVVVVRRGRRRAUUA",".........AVVVVRRGRRRAUUA",".........AVVVVRRGRRRAUUA","........AVVVVVRRGRRRAUUAA","........AVVVVVRRRRRRAUUAA","........AAAAAAAAAAAAAAAAA","........AJJJJA.....AJJJJA",".........AAAA.......AAAA"],
    [".........ARRRRRRRA","..........AARRRRRRA","............ARRRRRA","............ARRRGGRA..AAA","...........ARRRRGGRA.AFEFA","...........ARRRRRRRRAAFFFA","..........ARGGGGGGGGGASSSA",".........ARRRRRRRRRRRRAAAA","..........AAATTIIIIIIAAUUA","............ATTAIIAIIAAUUA","............ATTAIIAIIAAUUA","............AEEEEEEEEAUUA","............AECCEEEEEAUUA","...........AVACCEEEEAAUUA","...........AVAEEEEEARAUUA","...........AVAEEEEARRRAAA","...........AVVAEEARRRIIIA","..........AVVVVAEEAARIIIA","..........AVVVVAEEEAAIIIA","..........AVVVVRAEARRAAAA","..........AGGGGGGAGGGAUUA","..........AVVVRRGRRRAUUA","..........AVVVRRGRRRAUUA",".........AVVVVRRGRRRAUUA",".........AVVVVRRGRRRAUUA",".........AVVVVRRRRRRAUUA",".........AVVVVRRRRRRRAAA","..........AAAAAAAAAAAAA","..........AJJJJA","...........AAAA"],
    ["..........AAAAAARA",".........ARRRRRRRA","..........AARRRRRRA","............ARRRRRA","............ARRRGGRA..AAA","...........ARRRRGGRA.AFEFA","...........ARRRRRRRRAAFFFA","..........ARGGGGGGGGGASSSA",".........ARRRRRRRRRRRRAAAA","..........AAATTIIIIIIAAUUA","............ATTAIIAIIAAUUA","............ATTAIIAIIAAUUA","............AEEEEEEEEAUUA","............AECCEEEEEAUUA","...........AVACCEEEEAAUUA","...........AVAEEEEEARAUUA","...........AVAEEEEARRRAAA","..........AVVVAEEARRRIIIA","..........AVVVVAEEAARIIIA","..........AVVVVAEEEAAIIIA","..........AVVVRRAEARRAAAA",".........AVGGGGGGAGGGAUUA",".........AVVVVRRGRRRAUUA",".........AVVVVRRGRRRAUUA",".........AVVVVRRGRRRAUUA","........AVVVVVRRGRRRAUUAA","........AVVVVVRRRRRRAUUAA",".........AAAAAAAAAAAAAAA",".............AJJJJJA","..............AAAAA"],
    [".........ARRRRRRRA","..........AARRRRRRA","............ARRRRRA","............ARRRGGRA..AAA","...........ARRRRGGRA.AFEFA","...........ARRRRRRRRAAFFFA","..........ARGGGGGGGGGASSSA",".........ARRRRRRRRRRRRAAAA","..........AAATTIIIIIIAAUUA","............ATTAIIAIIAAUUA","............ATTAIIAIIAAUUA","............AEEEEEEEEAUUA","............AECCEEEEEAUUA","...........AVACCEEEEAAUUA","...........AVAEEEEEARAUUA","...........AVAEEEEARRRAAA","...........AVVAEEARRRIIIA","..........AVVVVAEEAARIIIA","..........AVVVVAEEEAAIIIA","..........AVVVVRAEARRAAAA","..........AGGGGGGAGGGAUUA","..........AVVVRRGRRRAUUA","..........AVVVRRGRRRAUUA",".........AVVVVRRGRRRAUUA",".........AVVVVRRGRRRAUUA",".........AVVVVRRRRRRAUUA",".........AVVVVRRRRRRRAAA","..........AAAAAAAAAAAAA","...............AJJJJA","................AAAA"],
    ["..........AAAAAARA",".........ARRRRRRRA","..........AARRRRRRA","............ARRRRRA.WWW","............ARRRGGRWFEFW","...........ARRRRGGRWFFFW","...........ARRRRRRRWSSSW","..........ARGGGGGGGGWWWA",".........ARRRRRRRRRRAUUAA","..........AAATTIIIIIAUUA","............ATTAIIAIAUUA","............ATTAIIAIAUUA","............AEEEEEEEAUUA","............AECCEEEEAUUA","...........AVACCEEEAAUUA","...........AVAEEEEARAAAA","...........AVAEEEEARIIIA","...........AVVAEEEARIIIA","..........AVVVVAEEEAIIIA","..........AVVVVAEEEAAAAA","..........AVVVRRAEARAUUA","..........AGGGGGGAGGAUUA","..........AVVVRRGRRRAUUA","..........AVVVRRGRRRAUUA",".........AVVVVRRGRRRAUUA",".........AVVVVRRGRRRAUUA",".........AVVVVRRRRRRRAAA",".........AAAAAAAAAAAAAAA",".........AJJJJA...AJJJJA","..........AAAA.....AAAA"],
    [".........ARRRRRRRWW...WW","..........AARRRRRWAAAA.W","............ARRRWRAFEFA.W","............ARRRWGAFFFA.W","...........ARRRRWGASSSA.W","...........ARRRRRWRAAAAW","..........ARGGGGGWWAUUWW",".........ARRRRRRRRRWWWARA","..........AAATTIIIIAUUAA","............ATTAIIAAUUA","............ATTAIIAAUUA","............AEEEEEEAUUA","............AECCEEEAAAA","...........AVACCEEEAIIIA","...........AVAEEEEARIIIA","...........AVAEEEEARIIIA","...........AVVAEEEARAAAA","..........AVVVVAEEEAAUUA","..........AVVVVAEEEAAUUA","..........AVVVVRAEARAUUA","..........AGGGGGGAGGAUUA","..........AVVVRRGRRRAUUA","..........AVVVRRGRRRAUUA",".........AVVVVRRGRRRRAAA",".........AVVVVRRGRRRRRRA",".........AVVVVRRRRRRRRRA",".........AVVVVRRRRRRRRRA",".........AAAAAAAAAAAAAAA",".........AJJJJA...AJJJJA","..........AAAA.....AAAA"],
    ["................A","..........AAAAAARA",".........ARRRRRRRA","..........AARRRRRRA","............ARRRRRA","............ARRRGGRA","...........ARRRRGGRA","...........ARRRRRRRRAA","..........ARGGGGGGGGGGAA",".........ARRRRRRRRRRRRRRA","..........AAATTIIIIIIAAA.WWW","............ATTAIIAIIA..WAAAW","............ATTAIIAIIA.WAFEFXXX","............AEEEEEEEEYAWAZFXLLXX","............AECCEEEEEYAaAZSXLLXX","...........AVACCEEEEAA.aWAAXXXXX","...........AVAEEEEEARAAUUWWWXXX","..........AVVAEEEEARRRAAUA","..........AVVVAEEARRRIIIA","..........AVVVRAEEAARIIIA",".........AVVVVRAEEEAAIIIA",".........AVVVVRRAEAUUAAA","........AVVGGGGGGAUUUARRA","........AVVVVVRRGRAUARRRA","........AVVVVRRRGRRARRRRA",".......AVVVVVRRRGRRRRRRRRA",".......AVVVVVRRRGRRRRRRRRA","........AAAAAAAAAAAAAAAAA","........AJJJJA.....AJJJJA",".........AAAA.......AAAA"],
    ["................A","..........AAAAAARA",".........ARRRRRRRA","..........AARRRRRRA","............ARRRRRA","............ARRRGGRA","...........ARRRRGGRA","...........ARRRRRRRRAA","..........ARGGGGGGGGGGAA",".........ARRRRRRRRRRRRRRA","..........AAATTIIIIIIAAA","............ATTAIIAIIA..AAA","............ATTAIIAIIA.AFEFA","............AEEEEEEEEEAYFFFZ.LL","............AECCEEEEEEAYSaSZ.LLX","...........AVACCEEEEAA.AAaA...X","...........AVAEEEEEARAAUUUA","..........AVVAEEEEARRRAAUA","..........AVVVAEEARRRIIIA","..........AVVVVAEEAARIIIA","..........AVVVVAEEEAAIIIA",".........AVVVVRRAEAAUAAA",".........AVGGGGGGAAUUUAA",".........AVVVVRRGRRAUARA",".........AVVVVRRGRRRARRA","........AVVVVVRRGRRRRRRRA","........AVVVVVRRGRRRRRRRA","........AAAAAAAAAAAAAAAAA","........AJJJJA.....AJJJJA",".........AAAA.......AAAA"]
  ]
};
const ESCALA_HEROI = 2, TEMPO_ATAQUE = 360;
const quadrosProntos = {};                      // desenha cada quadro uma vez só
function quadrosDe(nome, lado) {
  const chave = nome + lado;
  if (!quadrosProntos[chave]) {
    const troca = (CORES_NACAO[lado] || CORES_NACAO.brasa)[nome];
    quadrosProntos[chave] = QUADROS_HEROI[nome].map(linhas => {
      const c = document.createElement('canvas');
      c.width = c.height = 40;
      const g = c.getContext('2d');
      linhas.forEach((linha, y) => [...linha].forEach((letra, x) => {
        const cor = CORES_HEROI[letra];
        if (cor) { g.fillStyle = troca[cor] || cor; g.fillRect(x, y, 1, 1); }
      }));
      return c;
    });
  }
  return quadrosProntos[chave];
}

// Mago: arte nova (16 quadros de ataque em uma tira). Enquanto a imagem carrega, usa o desenho antigo.
const FOLHA_MAGO = { brasa: new Image(), pacto: new Image() };
FOLHA_MAGO.brasa.src = 'mago-brasa.png';
FOLHA_MAGO.pacto.src = 'mago-pacto.png';
const PASSOS_MAGO = { brasa: new Image(), pacto: new Image() };   // tira de passos (o jogo conta os quadros sozinho)
PASSOS_MAGO.brasa.src = 'mago-brasa-andar.png';
PASSOS_MAGO.pacto.src = 'mago-pacto-andar.png';
const MAGO_LARGURA = 131, MAGO_ALTURA = 115, MAGO_PE_X = 54, MAGO_PE_Y = 113;   // pés dentro do quadro
const MAGO_ESCALA = 0.65;                       // aumente para o mago ficar maior
const TEMPO_ATAQUE_MAGO = 600;                  // o mago ataca a cada 900 ms
const DISPARO_EM = 150, VOO_DISPARO = 160;      // ms: quando o fogo sai do cajado e quanto leva até o alvo
// [quadro da folha, até que ms ele fica na tela]
const ATAQUE_MAGO = [[3, 50], [5, 100], [7, DISPARO_EM], [8, 230], [12, 360], [13, 460], [14, 600]];
const CORES_DISPARO = { brasa: ['#d9381e', '#ff8c2a', '#ffe58a'], pacto: ['#5b2fc4', '#9b6bff', '#eadcff'] };
let disparos = [];
function desenharDisparos(camX, camY) {
  const agora = performance.now();
  disparos = disparos.filter(d => agora < d.inicio + VOO_DISPARO);
  for (const d of disparos) {
    if (agora < d.inicio) continue;
    const t = (agora - d.inicio) / VOO_DISPARO;
    for (let i = 3; i >= 0; i--) {              // cauda primeiro, a bola por cima
      const tt = Math.max(0, t - i * 0.09);
      const x = d.x0 + (d.x - d.x0) * tt - camX, y = d.y0 + (d.y - d.y0) * tt - camY;
      (i ? [7 - i * 1.5] : [8, 5.5, 3]).forEach((r, c) => {
        ctx.fillStyle = CORES_DISPARO[d.lado][i ? 0 : c];
        ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
      });
    }
  }
}
const TEMPO_PASSO_MAGO = 200;                   // ms por passo: maior = mais devagar

const herois = new Map();                       // onde cada herói estava e quando atacou
const animadoAntigo = animado;
animado = (chave, nome, x, y, mx, my, escala = 3, bote = null) => {
  if (nome !== 'guerreiro' && nome !== 'mago') return animadoAntigo(chave, nome, x, y, mx, my, escala, bote);
  const agora = performance.now();
  const p = herois.get(chave) || { x: mx, y: my, ate: 0, lado: 1, atq: -1e9, golpe: 0 };
  herois.set(chave, p);
  if (Math.hypot(mx - p.x, my - p.y) > 0.3) {
    p.ate = agora + 150;
    if (Math.abs(mx - p.x) > 0.3) p.lado = mx < p.x ? -1 : 1;
    p.x = mx; p.y = my;
  }
  const golpe = golpes.find(g => g.fim > agora && g.mago === (nome === 'mago') && Math.hypot(g.x0 - mx, g.y0 - my) < 48);
  if (golpe && golpe.fim > p.golpe + 100) {     // um ataque novo começa a animação
    p.golpe = golpe.fim;
    p.atq = agora;
    const d = Math.hypot(golpe.x - mx, golpe.y - my) || 1;
    p.bote = { x: (golpe.x - mx) / d, y: (golpe.y - my) / d };
    if (Math.abs(golpe.x - mx) > 4) p.atqLado = golpe.x < mx ? -1 : 1;
    else p.atqLado = p.lado;
    if (nome === 'mago') {                      // bola de fogo saindo da ponta do cajado
      const dono = chave === 'eu' ? nacao : (outros.find(o => 'j' + o.id === chave) || {}).nacao;
      disparos.push({ inicio: agora + DISPARO_EM, x0: golpe.x0 + p.atqLado * 36, y0: golpe.y0 - 22,
        x: golpe.x, y: golpe.y, lado: dono === 'pacto' ? 'pacto' : 'brasa' });
    }
  }
  const fase = (agora - p.atq) / (nome === 'mago' ? TEMPO_ATAQUE_MAGO : TEMPO_ATAQUE);
  let n = 0;
  if (fase < 1) {
    n = 5 + Math.floor(fase * 4);
    p.lado = p.atqLado;
    const forca = Math.sin(fase * Math.PI) * (nome === 'guerreiro' ? 8 : 3);    // passo à frente
    x += p.bote.x * forca; y += p.bote.y * forca;
  } else if (agora < p.ate) n = 1 + Math.floor(agora / 130) % 4;

  const nacaoDele = chave === 'eu' ? nacao : (outros.find(o => 'j' + o.id === chave) || {}).nacao;
  const folha = nome === 'mago' && (FOLHA_MAGO[nacaoDele] || FOLHA_MAGO.brasa);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + 21));     // os pés ficam no mesmo lugar de antes
  if (folha && folha.complete && folha.naturalWidth) {
    const q = fase < 1 ? ATAQUE_MAGO.find(a => fase * TEMPO_ATAQUE_MAGO < a[1])[0] : 0;   // quadro 0 = parado
    const passos = PASSOS_MAGO[nacaoDele] || PASSOS_MAGO.brasa;
    const andando = fase >= 1 && agora < p.ate && passos.complete && passos.naturalWidth;
    ctx.imageSmoothingEnabled = true;
    ctx.scale(p.lado * MAGO_ESCALA, MAGO_ESCALA);
    const coluna = andando ? Math.floor(agora / TEMPO_PASSO_MAGO) % (passos.naturalWidth / MAGO_LARGURA) : q;
    ctx.drawImage(andando ? passos : folha, coluna * MAGO_LARGURA, 0, MAGO_LARGURA, MAGO_ALTURA, -MAGO_PE_X, -MAGO_PE_Y, MAGO_LARGURA, MAGO_ALTURA);
    ctx.restore();
    return;
  }
  ctx.imageSmoothingEnabled = false;
  ctx.scale(p.lado * ESCALA_HEROI, ESCALA_HEROI);
  ctx.drawImage(quadrosDe(nome, nacaoDele)[n], -16, -30);
  ctx.restore();
};
