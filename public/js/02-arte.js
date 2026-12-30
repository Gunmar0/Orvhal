// desenhos em pixel art
// ---------- pixel art: cada letra é uma cor, o ponto é transparente ----------
const CORES = { k: '#0b0609', r: '#a3342a', c: '#c9ced6', g: '#8b8f99', y: '#ffd35a', w: '#f2efe6', b: '#5c3a22', m: '#7a5234', u: '#3b3f9a', s: '#e8c39e', z: '#6fd3ff', o: '#ff7a2f', v: '#8a5fd0', a: '#56633f', n: '#a597a3', d: '#5a2226', p: '#85737f', q: '#57495a' };
const ARTE = {
  guerreiro: ['......rr......', '.....rrrr.....', '....kkkkkk....', '...kcccccck...', '...kckkkkck..w', '...kcccccck..w', '..rrkggggkrr.w', '.rrkggyyggkr.w', '.rrkggggggkr.w', '.r.kggggggk.yy', '.r..kbbbbk...m', '....kggkggk...', '....kmk.kmk...', '...kkk...kkk..'],
  mago: ['......kk......', '.....kuuk.....', '....kuuuuk..zz', '...kuuyuuuk.zz', '.kkkkkkkkkkkm.', '....kssssk..m.', '....kskksk..m.', '....kwwwwk..m.', '..kuuwwwwuukm.', '..kuuuwwuuuusm', '..ku.uyyu.ukm.', '...kuuuuuuk.m.', '..kuuuuuuuukm.', '..kkkkkkkkkk..'],
  cinzento: ['..............', '.....kkkk.....', '...kkggggkk...', '..kggmggggmk..', '..kgggggggggk.', '.kggookggookk.', '.kggookggookgk', '.kgggggggggggk', '.kmgggkkkkggmk', '..kggggggggmk.', '..kmggggggmmk.', '...kmmkkkmmk..', '...kkk...kkk..', '..............'],
  chefe: ['yk..........ky', 'yyk........kyy', '.yyk.kkkk.kyy.', '..ykkddddkky..', '..kddddddddk..', '.kddooddooddk.', '.kddooddooddk.', '.kddddddddddk.', 'kddkwkwkwkkddk', 'kdddkkkkkkdddk', 'kkddrrrrrrddkk', '..kdddrrdddk..', '..kddk..kddk..', '.kkkk....kkkk.'],
  pedra: ['................', '................', '.....kkkkk......', '...kkpppppkk....', '..kppppppppqk...', '..kppppppqqqqk..', '.kpppppqqqqqqk..', '.kppqqqqqqqqqqk.', 'kqqqqqqqqkqqqqk.', 'kqqqqqqqkqqqqqqk', 'kqqqqqqqqqqqqqqk', '.kqqqqqqqqqqqqk.', '..kkkkkkkkkkkk..', '................'],
  pocao: ['...kk...', '...mm...', '..kwwk..', '.krrrrk.', 'krwrrrrk', 'krrrrrrk', '.krrrrk.', '..kkkk..'],
  arma: ['.......w', '......ww', '.....wwk', 'y...wwk.', '.y.wwk..', '..ywk...', '..my....', '.m..y...'],
};
ARTE.esqueleto = ['.....kkkk.....', '...kkwwwwkk...', '..kwwwwwwwwk..', '..kwkkwwkkwk..', '..kwkowwokwk..', '...kwwwkwwk...', '....kwkwkk....', '...kkkwwkkk...', '..kwwwwwwwwk..', '..kwkkwwkkwk..', '...k.kwwk.k...', '....kwwwwk....', '....kwk.kwk...', '...kkk...kkk..'];
ARTE.espectro = ['.....kkkk.....', '...kkzzzzkk...', '..kzzzzzzzzk..', '..kzkkzzkkzk..', '.kzzkkzzkkzzk.', '.kzzzzzzzzzzk.', '.kzzzkkkkzzzk.', 'kzzzzzzzzzzzzk', 'kzkzzzzzzzzkzk', '.k.kzzzzzzk.k.', '...kzzzzzzk...', '...kzzkzzkzk..', '....kk.kk.k...', '..............'];
ARTE.rei = ['.y..y.yy.y..y.', '.yy.yyyyyy.yy.', '.yyyyryyryyyy.', '..kkkkkkkkkk..', '.kwwwwwwwwwwk.', '.kwkkkwwkkkwk.', '.kwkzkwwkzkwk.', '..kwwwkkwwwk..', '...kwkwkwkk...', '.uukkkkkkkkuu.', 'uuuukwwwwkuuuu', 'uuukwkyykwkuuu', 'uukkwwwwwwkkuu', 'kkk..kk.kk.kkk'];
ARTE.arvore = ['......kkkk......', '....kkaaaakk....', '...kaaaaaaaak...', '..kaaaaaaaaaak..', '..kaaaaaaaaaak..', '.kaaaaaaaaaaaak.', '.kaakaaaaaakaak.', '.kkaaaaaaaaaakk.', '..kaaaaaaaaaak..', '...kkaaaaaakk...', '.....kkbbkk.....', '......kbmk......', '......kbmk......', '.....kbbmmk.....', '.....kkkkkk.....'];
ARTE.arvore_seca = ['................', '..k.......k.....', '..kk..k..kk..k..', '...kk.kk.kk.kk..', '....kkkk.kk.kk..', '.k...kmk.kmkk...', '.kk..kmkkkmk....', '..kkkkmmkmmk.kk.', '.....kkmmmkkkk..', '......kmmkk.....', '......kbmk......', '......kbmk......', '......kbmk......', '.....kbbmmk.....', '.....kkkkkk.....'];
ARTE.bau = ['..kkkkkkkkkk..', '.kmmmmyymmmmk.', 'kmmmmmyymmmmmk', 'kmbbbbyybbbbmk', 'kkkkkkyykkkkkk', 'kyyyyywwyyyyyk', 'kmbbbbkkbbbbmk', 'kmbbbbbbbbbbmk', 'kyyyyyyyyyyyyk', 'kmbbbbbbbbbbmk', '.kkkkkkkkkkkk.'];
ARTE.ferreiro = ['.....kkkk.....', '....krrrrk....', '...kssssssk...', '...kskssksk...', '...kssssssk...', '...kmmmmmmk...', '..kkkmmmmkkk..', '.kssbbbbbbssk.', '.kskbbbbbbksk.', '.kskbttttbksgg', '..k.bbbbbbk.gg', '....kbbbbk..b.', '....kqkkqk....', '....kk..kk....'];
ARTE.mercador = ['.....kkkk.....', '....kbbbbk....', '..kkbbbbbbkk..', '..kbbbbbbbbk..', '...kssssssk...', '...kskssksk...', '...kswwwwsk...', '..kkkwwwwkkk..', '.kmmmmwwmmmmk.', '.kmmmmmmmmmmk.', '.kskmyyyymksk.', '...kmyyyymk...', '...kmmmmmmk...', '...kkk..kkk...'];
ARTE.estandarte_brasa = ['.yy.......', '.yykkkkkkk', '.mkrrrrrrk', '.mkrrrrrrk', '.mkrryyrrk', '.mkryyyyrk', '.mkrryyrrk', '.mkrrrrrrk', '.mkrrrrrrk', '.mkrrkkrrk', '.mkrk..krk', '.mkk....kk', '.mk.......', '.mk.......', '.mk.......', '.mk.......', 'kmmk......', 'kkkk......'];
ARTE.estandarte_pacto = ['.yy.......', '.yykkkkkkk', '.mkvvvvvvk', '.mkvvvvvvk', '.mkvvwwvvk', '.mkvwwwwvk', '.mkvvwwvvk', '.mkvvvvvvk', '.mkvvvvvvk', '.mkvvkkvvk', '.mkvk..kvk', '.mkk....kk', '.mk.......', '.mk.......', '.mk.......', '.mk.......', 'kmmk......', 'kkkk......'];
ARTE.fogo1 = ['....o.....', '...oo.o...', '..ooyoo...', '..oyyyoo..', '..oyywyo..', '.kkkkkkkk.', '.kqppppqk.', '..kqqqqk..', '...kqqk...', '...kqqk...', '..kqqqqk..', '..kkkkkk..'];
ARTE.fogo2 = ['......o...', '...o.oo...', '...ooyoo..', '..ooyyyo..', '..oywyyo..', '.kkkkkkkk.', '.kqppppqk.', '..kqqqqk..', '...kqqk...', '...kqqk...', '..kqqqqk..', '..kkkkkk..'];
ARTE.cinza1 = ['....v.....', '...vv.v...', '..vvzvv...', '..vzzzvv..', '..vzzwzv..', '.kkkkkkkk.', '.kqppppqk.', '..kqqqqk..', '...kqqk...', '...kqqk...', '..kqqqqk..', '..kkkkkk..'];
ARTE.cinza2 = ['......v...', '...v.vv...', '...vvzvv..', '..vvzzzv..', '..vzwzzv..', '.kkkkkkkk.', '.kqppppqk.', '..kqqqqk..', '...kqqk...', '...kqqk...', '..kqqqqk..', '..kkkkkk..'];
ARTE.arco = ['......kkkkkk......', '....kknnnnnnkk....', '...knnppppppnnk...', '..knppqkkkkqppnk..', '..kpqkk....kkqpk..', '.knpk........kpnk.', '.kppk........kppk.', '.knpk........kpnk.', '.kpqk........kqpk.', '.kzpk........kpzk.', '.kppk........kppk.', '.kpqk........kqpk.', '.knpk........kpnk.', '.kppk........kppk.', '.kpqk........kqpk.', '.knpk........kpnk.', '.kppk........kppk.', 'knnppk......kppnnk', 'kppqqk......kqqppk', 'kqqqqk......kqqqqk', 'kkkkkk......kkkkkk'];
ARTE.barraca = ['..........kk..........', '.......kkkrrkkk.......', '....kkkrrwwwwrrkkk....', '..kkrrrwwrrrrwwrrrkk..', '.krrrwwwrrrrrrwwwrrrk.', 'krrwwwrrrwwwwrrrwwwrrk', 'kkkkkkkkkkkkkkkkkkkkkk', '.km................mk.', '.km................mk.', '.km................mk.', '.km................mk.', '.kmkkkkkkkkkkkkkkkkmk.', '.kmbbbbbbbbbbbbbbbbmk.', '.kkkkkkkkkkkkkkkkkkkk.'];
ARTE.muro = ['kkkkkkkkkkkkkkkk', 'knnnnnnkknnnnnnk', 'kppppppkkppppppk', 'kppppppkkppppppk', 'kqqqqqqkkqqqqqqk', 'kkkkkkkkkkkkkkkk', 'nnnkknnnnnnkknnn', 'pppkkppppppkkppp', 'pppkkppppppkkppp', 'qqqkkqqqqqqkkqqq', 'kkkkkkkkkkkkkkkk', 'knnnnnnkknnnnnnk', 'kppppppkkppppppk', 'kppppppkkppppppk', 'kqqqqqqkkqqqqqqk', 'kkkkkkkkkkkkkkkk'];
ARTE.lapide = ['....kkkkkk....', '...knnnnnnk...', '..knpppppppk..', '..kpppkkpppk..', '..kppkkkkppk..', '..kpppkkpppk..', '..kpppkkpppk..', '..kppppppppk..', '..kpqqppqqpk..', '..kpppppppqk..', '..kqqqqqqqqk..', '.kkkkkkkkkkkk.', 'kaakkqqqqkkaak', '.kkkkkkkkkkkk.'];
ARTE.ossos = ['.nn....nn.', 'nnnnnnnnnn', '.nn....nn.', '...knnk...', '..knkknk..', '...knnk...'];
ARTE.tufo = ['.a...a..', '.a.a.a.a', '..aaaaa.', '...aaa..'];
ARTE.moeda = ['.kkkk.', 'kyyyyk', 'kywyyk', 'kyywyk', 'kyyyyk', '.kkkk.'];
const IMAGENS = {};
for (const nome in ARTE) {
  const img = document.createElement('canvas');
  img.width = ARTE[nome][0].length;
  img.height = ARTE[nome].length;
  const c = img.getContext('2d');
  ARTE[nome].forEach((linha, y) => [...linha].forEach((letra, x) => {
    if (CORES[letra]) { c.fillStyle = CORES[letra]; c.fillRect(x, y, 1, 1); }
  }));
  IMAGENS[nome] = img;
}
function sprite(nome, x, y, escala = IMAGENS[nome].escala || 3) {   // desenha centralizado em x, y
  const img = IMAGENS[nome], l = img.width * escala, a = img.height * escala;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, Math.round(x - l / 2), Math.round(y - a / 2), l, a);
}
