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
const ESCALA_HEROI = 2;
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

// Arte nova: uma imagem por classe e nação (guerreiro-brasa.png, mago-pacto.png...). Enquanto ela carrega, usa o desenho antigo.
// Cada imagem tem 8 colunas e 5 linhas: 0 andando, 1 parado (4 quadros), 2 atacando parado,
// 3 só o corpo atacando e 4 só as pernas andando (3 por cima de 4 = atacar sem parar de andar).
// l e a: tamanho do quadro. x e y: onde ficam os pés dentro dele. ataque: até que ms cada quadro do golpe fica na tela.
const ARTE_NOVA = {
  guerreiro: { l: 102, a: 72, x: 45, y: 67, ataque: [45, 115, 145, 180, 215, 290, 370, 480] },     // ataca a cada 600 ms
  mago: { l: 112, a: 74, x: 38, y: 70, ataque: [50, 100, 150, 230, 350, 450, 530, 600] }          // ataca a cada 900 ms
};
for (const [nome, arte] of Object.entries(ARTE_NOVA)) {
  arte.tempo = arte.ataque[arte.ataque.length - 1];
  for (const lado of ['brasa', 'pacto']) {
    arte[lado] = new Image();
    arte[lado].src = `${nome}-${lado}.png`;
  }
}
const TEMPO_PASSO = 80, TEMPO_PARADO = 280;     // ms por quadro: maior = mais devagar
const DISPARO_EM = 150, VOO_DISPARO = 160;      // ms: quando o fogo sai do cajado e quanto leva até o alvo
const CORES_DISPARO = { brasa: ['#d9381e', '#ff8c2a', '#ffe58a'], pacto: ['#5b2fc4', '#9b6bff', '#eadcff'] };
let disparos = [];
function desenharDisparos(camX, camY) {
  desenharCortes();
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

// Um pedaço da imagem, a partir da coluna "corte" do quadro (0 = quadro inteiro)
function pintarHeroi(arte, folha, coluna, linha, corte = 0) {
  const { l, a, x, y } = arte;
  ctx.drawImage(folha, coluna * l + corte, linha * a, l - corte, a, corte - x, -y, l - corte, a);
}
const LAMINA = 13;                              // desta distância dos pés para a frente ficam a lâmina e o rastro
const cortes = new Map();                       // golpes de espada para repintar por cima dos monstros

// O arco de luz da espada: vai até o alcance de verdade (alcanceEspada) e vira para o lado do inimigo.
// É desenhado em pontos de 2x2, uma vez para cada direção, e guardado.
const CORES_ARCO = { brasa: ['#ff7a2f', '#ffb56b', '#ffffff'], pacto: ['#6538b4', '#a77bff', '#ffffff'] };
const ARCO_EM = 125, ARCO_DURA = 230, ARCO_QUADROS = 5, ARCO_LADOS = 16;    // ms: quando aparece e quanto fica
const arcosProntos = new Map();
let arcos = [];
function quadroDoArco(lado, raio, direcao, espelho, q) {
  const chave = [lado, raio, direcao, espelho, q].join();
  if (arcosProntos.has(chave)) return arcosProntos.get(chave);
  if (arcosProntos.size > 600) arcosProntos.clear();
  const n = Math.ceil(raio / 2) + 2, c = document.createElement('canvas');
  c.width = c.height = n * 2;
  const g = c.getContext('2d'), centro = direcao * Math.PI * 2 / ARCO_LADOS, meia = 1.25;       // meia abertura
  const ponta = [-0.35, 0.45, 1.25, 1.25, 1.25][q], rabo = [-1.25, -1.25, -1, -0.3, 0.45][q];    // o corte corre de cima para baixo
  const grosso = raio * [0.36, 0.46, 0.46, 0.34, 0.16][q];
  for (let y = -n; y < n; y++) for (let x = -n; x < n; x++) {
    const r = Math.hypot(x + 0.5, y + 0.5) * 2;
    if (r > raio || r < raio * 0.45) continue;
    let a = Math.atan2(y + 0.5, x + 0.5) - centro;
    a = Math.atan2(Math.sin(a), Math.cos(a)) * espelho;
    if (a < rabo || a > ponta || Math.abs(a) > meia) continue;
    const t = (a - rabo) / (ponta - rabo), largo = grosso * Math.pow(t, 0.7) * Math.min(1, (1 - t) * 6);
    const f = (raio - r) / largo;                // 0 = borda de fora, 1 = borda de dentro
    if (!(f <= 1)) continue;
    g.fillStyle = CORES_ARCO[lado][q === 4 || f > 0.75 ? 0 : f > 0.5 || f < 0.12 ? 1 : 2];
    g.fillRect(x + n, y + n, 1, 1);
  }
  arcosProntos.set(chave, c);
  return c;
}
function desenharArcos() {
  const agora = performance.now();
  arcos = arcos.filter(a => agora < a.inicio + ARCO_DURA);
  for (const a of arcos) {
    if (agora < a.inicio) continue;
    const c = quadroDoArco(a.lado, a.raio, a.direcao, a.espelho, Math.min(ARCO_QUADROS - 1, Math.floor((agora - a.inicio) / ARCO_DURA * ARCO_QUADROS)));
    ctx.drawImage(c, a.dono.telaX - c.width, a.dono.telaY - c.height, c.width * 2, c.height * 2);
  }
}
function desenharCortes() {
  ctx.imageSmoothingEnabled = false;
  for (const c of cortes.values()) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(c.lado, 1);
    pintarHeroi(c.arte, c.folha, c.q, c.linha, c.arte.x + LAMINA);
    ctx.restore();
  }
  cortes.clear();
  desenharArcos();
}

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
    if (nome === 'guerreiro') {
      const dono = chave === 'eu' ? nacao : (outros.find(o => 'j' + o.id === chave) || {}).nacao;
      arcos.push({ dono: p, inicio: agora + ARCO_EM, lado: dono === 'pacto' ? 'pacto' : 'brasa', raio: alcanceEspada, espelho: p.atqLado,
        direcao: (Math.round(Math.atan2(p.bote.y, p.bote.x) / (Math.PI * 2 / ARCO_LADOS)) + ARCO_LADOS) % ARCO_LADOS });
    }
    if (nome === 'mago') {                      // bola de fogo saindo da ponta do cajado
      const dono = chave === 'eu' ? nacao : (outros.find(o => 'j' + o.id === chave) || {}).nacao;
      disparos.push({ inicio: agora + DISPARO_EM, x0: golpe.x0 + p.atqLado * 44, y0: golpe.y0 - 13,
        x: golpe.x, y: golpe.y, lado: dono === 'pacto' ? 'pacto' : 'brasa' });
    }
  }
  const fase = (agora - p.atq) / ARTE_NOVA[nome].tempo;
  let n = 0;
  if (fase < 1) {
    n = 5 + Math.floor(fase * 4);
    p.lado = p.atqLado;
    const forca = Math.sin(fase * Math.PI) * 3;    // passo à frente
    x += p.bote.x * forca; y += p.bote.y * forca;
  } else if (agora < p.ate) n = 1 + Math.floor(agora / 130) % 4;

  p.telaX = Math.round(x); p.telaY = Math.round(y);

  const nacaoDele = chave === 'eu' ? nacao : (outros.find(o => 'j' + o.id === chave) || {}).nacao;
  const arte = ARTE_NOVA[nome], folha = arte[nacaoDele] || arte.brasa;
  ctx.save();
  if (folha.complete && folha.naturalWidth) {
    const px = Math.round(x), py = Math.round(y + 24);  // os pés
    const andando = agora < p.ate, passo = Math.floor(agora / TEMPO_PASSO) % 8;
    ctx.imageSmoothingEnabled = false;
    ctx.translate(px, py);
    ctx.scale(p.lado, 1);
    if (fase < 1) {
      const q = arte.ataque.findIndex(ms => agora - p.atq < ms), linha = andando ? 3 : 2;
      if (andando) pintarHeroi(arte, folha, passo, 4);
      pintarHeroi(arte, folha, q, linha);
      if (nome === 'guerreiro') cortes.set(chave, { x: px, y: py, lado: p.lado, arte, folha, q, linha });
    } else if (andando) pintarHeroi(arte, folha, passo, 0);
    else pintarHeroi(arte, folha, Math.floor(agora / TEMPO_PARADO) % 4, 1);
    ctx.restore();
    return;
  }
  ctx.translate(Math.round(x), Math.round(y + 21));
  ctx.imageSmoothingEnabled = false;
  ctx.scale(p.lado * ESCALA_HEROI, ESCALA_HEROI);
  ctx.drawImage(quadrosDe(nome, nacaoDele)[n], -16, -30);
  ctx.restore();
};
