# Cinzas de Orvhal

## Chefe semanal (Forjador da Corrente)
- Aparece no altar da Chama, no Campo, todo sábado às 21h30, por até 30 minutos. Dia e hora mudam pelo bot: `/horamundial sabado 21:30`.
- Números da luta e prêmios: começo de `src/mundial.js` (vida por participante, golpes, prêmio). Desenho, placar e janela: `public/js/40-mundial.js`.
- Ataques em área: martelada, brasas, correntes cruzadas, onda de choque (lança todos para fora da trégua, `FORA` em `src/mundial.js`), bigorna do céu e, abaixo de metade da vida, a fornalha.
- Correntes cruzadas: 5 faixas saem do chão, com corredores livres entre elas. Bigorna do céu (círculo azul): quem está dentro divide o golpe; com o círculo vazio, todos na zona sofrem. Elos vivos: 2 a 6 ajudantes quando a vida dele passa de 75%, 50% e 25%; enquanto houver um de pé, ele só leva metade do dano, e derrubá-los conta para o prêmio. Números em `CORRENTES`, `BIGORNA` e `ELOS`, em `src/mundial.js`.
- Desenho dos golpes, avisos, elos e queda: `public/js/44-forjador.js`, com `public/forjador-efeitos.png` (4 quadros por linha; tabela `QUADROS`). O corpo dele é `public/monstro-forjador.png` (quadros de 208 x 188: andar, parado, martelada, fogo + corrente, fornalha + queda).
- A força é parecida para todos os níveis. Perto dele há trégua entre as nações (`tregua`, em `src/mapa.js` e `40-mundial.js`) e quem cai não perde XP.
- A luta e os prêmios ficam nas tabelas `chefe_mundial` e `chefe_dano`: se o servidor reiniciar, a luta continua; quem caiu da conexão recebe o prêmio ao voltar.
- No Render gratuito, o servidor precisa estar acordado por volta de 21h25 para o aviso sair. Se acordar depois, o chefe ainda aparece até 22h.
- A zona de trégua vai até 680 do altar (`/zonachefe 400 a 900`). Ele anda por ela toda: persegue o herói mais perto, dá a volta na cripta e passeia quando não há ninguém (`mover`, `andar` e `ronda`, em `src/mundial.js`).
- Admin: `/zonachefe`, `/mundial`, `/mundial teste 10`, `/mundial valendo 30`, `/mundial parar`, `/horamundial`, `/vidamundial`, `/golpemundial nome` (escolhe o próximo golpe) e `/golpesnovos ligar|desligar`.

## Primeiros passos, crônicas e convite
- Textos, metas e prêmios: `public/jornada.js`. Regras: `src/jornada.js` e `src/convites.js`. Tela: `public/js/47-jornada.js`.
- Primeiros passos: 7 tarefas com seta e prêmio, só para conta nova (abaixo do nível 5 e sem capítulo da história concluído). O jogador pode pular. As telas de texto ficaram em Menu → Ajuda.
- Crônicas: 8 histórias, uma por semana, que se repetem na ordem. As partes abrem na segunda, na quarta e na sexta; quem chega depois faz todas até domingo. A partir do nível 3. O prêmio acompanha o nível.
- Para escrever uma crônica nova, acrescente um item no fim de `CRONICAS` (não mude a ordem das que já existem).
- Convite: cada conta tem um link do bot. Vale para quem nunca abriu o jogo; quando a pessoa chega ao nível 5, os dois ganham (até 10 amigos por conta).
- Tabelas `jornadas`, `padrinhos` e `convites` (criadas sozinhas), no backup. O `/resetgeral` zera as crônicas e os convites contados; os links continuam valendo.
- Admin: `/jornada nick`, `/passo nick 1 a 8`, `/pularparte nick`, `/cronica [1 a 8|auto|livre|normal]`, `/avisocronica ligar|desligar|testar`, `/convites`.

## Conquistas e títulos
- Menu → Conquistas. A lista, as metas e os títulos ficam em `public/conquistas.js`. Não mude a `chave` de uma que já existe.
- Cada conquista libera um título, que aparece sobre o herói no mapa e ao lado do nome no chat. É só enfeite: não muda a força.
- Contagem: `src/conquistas.js` (`contar` é chamado pelo combate, masmorra, guerra, forja, missões e chefe semanal). Nível, história, itens lendários e conjuntos saem do progresso que a conta já tem.
- Fica na tabela `conquistas` (criada sozinha), entra no backup e é zerada pelo `/resetgeral`. Tela: `public/js/45-conquistas.js`.
- Admin: `/conquistas nick`, `/darconquista nick número|todas`, `/tirarconquista nick número|todas`.

## Morte
Quem cai fica no lugar, fora do combate, e vê a tela de morte: **Voltar à base** (grátis). O botão **Reviver aqui** está desligado, reservado para o VIP com diamantes. Admin: `/reviver nick`.

## Conexão, velocidade e banco
- Cada conta tem uma conexão só: abrir em outro lugar fecha a primeira (`naVez`, em `server.js`). As gravações de uma conta vão em fila (`salvar`, em `src/banco.js`).
- Velocidade: `RITMO` e `RESERVA`, em `server.js`. Se a velocidade do herói mudar, mude `RITMO` também.
- Se o banco falhar quando o servidor liga, ele tenta de novo sozinho (`preparar`, em `src/banco.js`).
- O login do Telegram vale 24 h. Depois disso, a tela pede para abrir o jogo de novo, em vez de entrar como visitante.
- Admin: `/saude` mostra o banco, o tempo ligado e quem tentou andar rápido demais.

## Ritmo até o nível 50
- `/ritmo` mostra e `/ritmo 60` muda as horas estimadas de caça até o nível 50 (7 a 300). Começa em 60. O nível e a porcentagem da barra de cada jogador não mudam. Código: `src/ritmo.js`.

## Backup e restauração
- Uma vez por dia, na primeira vez em que o servidor está acordado, o bot manda ao dono o arquivo de backup. `/backupauto desligar` para.
- Para restaurar: envie o arquivo .json ao bot, confira o resumo e mande `/restaurar código`. Antes de trocar, o bot manda um backup do estado atual. Ou tudo volta, ou nada muda.
- Banidos, silenciados, moderadores, bloqueios e denúncias só são restaurados se estiverem vazios (banco novo). Código: `src/backup.js`. Tabela nova? Acrescente em `PROGRESSO` ou `MODERACAO`.

## Troca de classe
- Só depois de 8 segundos sem levar dano, para ninguém fugir da morte. Quem caiu pode trocar. Regra: `esperaTroca`, em `src/estado.js`.
- Admin: `/esperatroca 8` muda os segundos (0 a 30), `/esperatroca 0` desliga.

## Proteção de iniciantes
- Até o nível 10 ninguém ataca nem é atacado por rivais. Não vale perto da Chama nem para quem a carrega. Regra: `protegido`, em `src/combate.js`; desenho e avisos: `public/js/42-protecao.js`.
- Admin: `/protecao 10` muda o nível, `/protecao 0` desliga.

## Visitantes
- Só entra quem abre pelo Telegram. `/visitantes permitir` libera o navegador, `/visitantes bloquear` fecha de novo (o padrão).
- No PC, com `npm start` e sem o token do bot, continua dando para testar sem conta.

## Internet
- O servidor manda a cada jogador só o que mudou: `src/rede.js`. A tela remonta tudo em `juntar` (`public/js/12-online.js`). Um campo novo no estado funciona sem mudar nada nos dois.
- Imagens e códigos vão comprimidos e só são baixados de novo quando mudam: `src/arquivos.js`.

## Controles e ataque
- O ataque é manual: Espaço no PC, botão redondo no celular. Segurar continua atacando. Tela: `public/js/43-controles.js`; servidor: `pedirAtaque` e `atacar`, em `src/combate.js`. O golpe acerta o alvo escolhido, se estiver ao alcance; senão, o inimigo mais perto.
- Alvo: Tab troca entre os inimigos da tela, do mais perto ao mais longe; clicar ou tocar em um inimigo escolhe, e tocar de novo (ou Esc) desmarca. No celular há o botão Alvo. Marca dourada = escolhido; marca branca = quem está sendo atacado sem escolha. Tela: `public/js/48-alvo.js`; servidor: `src/alvo.js`.
- Alcance da espada: 85 (`/alcanceespada`). O arco do corte acompanha: `quadroDoArco`, em `public/js/35-herois.js`.
- PC: setas ou WASD andam, 1 a 4 usam as habilidades e 5 bebe a poção.
- Celular: o joystick aparece onde o dedo encosta (`toque`, em `public/js/01-base.js`). Um dedo anda e os outros usam os botões.
- Habilidades e poção agem quando o dedo encosta: `aoTocar`, em `public/js/01-base.js`.

## Força dos monstros do Campo
- Perto das bases os Cinzentos são fracos (40 de vida, 7 de dano). Longe, chegam a 140 de vida e 16 de dano, e o XP e o ouro chegam ao dobro (perto do que as Criptas pagam). O chefe tem 600 de vida. Números: `CAMPO_FORTE`, em `src/monstros.js`.
- Admin: `/forcacampo` mostra e `/forcacampo 150` muda a força extra (0 a 300; 0 volta ao jeito antigo). `/premiocampo 200` muda o XP e o ouro dos mais fortes (100 a 350).

## Testar no PC
- `npm start` e abra `http://localhost:3000`. Os comandos de admin são digitados no próprio terminal (ex.: `/mundial teste 10`).
- Sem banco no PC, funcionam só `/ajuda`, `/online`, `/anunciar`, `/guerra`, `/chefes`, `/renascer`, `/mundial`, `/forcacampo`, `/premiocampo`, `/zonachefe`, `/golpemundial`, `/golpesnovos` e os poderes do dono (`/deus`, `/invisivel`, `/dano`, `/poderes`, `/teleporte`); o progresso não é salvo.

## Ranking das nações
- Menu → Ranking → Nações. A semana vai de segunda a domingo. Pontos em `PONTOS`, no começo de `src/pontos.js`; ficam na tabela `pontos_nacoes`.
- A nação campeã ganha +5% de XP e ouro dos monstros na semana seguinte (`/bonusnacao`, 0 desliga). `/pontosnacao` mostra ou ajusta.

## Chefe do Campo
- Volta 5 minutos depois de cair, em um ponto sorteado do mapa. Mude com `/tempochefe minutos`; `/renascer campo` traz na hora.
- A lápide e o contador ficam em `public/js/39-lapide.js`. Se o servidor reiniciar, o chefe volta na hora.

## História
- Textos, metas e prêmios dos 10 capítulos: `public/historia.js`. As regras ficam em `src/historia.js`, a tela em `public/js/38-historia.js`.
- Desenhos dos 10 personagens: `public/js/37-personagens.js`. Eles ficam no meio da base (`PERSONAGEM`, em `src/mapa.js` e `38-historia.js`).
- O progresso é por conta e fica na tabela `historias` (criada sozinha). Não muda missões nem portais.
- Admin: `/historia nick`, `/capitulo nick 1 a 11`, `/pularetapa nick`.

## Monstros animados e tamanho dos chefes
- Cinzento, Esqueleto, Espectro, Chefe do Campo e Rei das Criptas andam e atacam em `public/js/36-monstros.js`.
- Chefes têm 1/4 a mais que a altura do herói: `ALTURA_CHEFE`, em `public/js/06-desenho-mundo.js`. É só visual.

## Objetos do Campo
- `public/campo.png`: duas árvores, a pedra e a flor (4 desenhos de 54 x 65). O balanço do vento e as folhas caindo estão em `CAMPO`, `VENTO` e `folhasNoVento`, em `public/js/21-visual.js`. É só visual: o que bloqueia o caminho não muda.
- `public/monstro-cinzento.png` e `public/monstro-chefe.png`: Cinzento e Demônio da Brasa (quadros de 146 x 116; linhas: andando, parado, atacando). Tempos e posição dos pés em `FOLHA_MONSTRO`, em `public/js/36-monstros.js`. É só visual: vida, dano e alcance não mudam.
- Em todos os mapas, a árvore cobre quem está atrás dela (herói, jogadores, monstros e chefes) e fica meio transparente ali: `arvoresNaFrente` e `ARVORE_CLARA`, em `public/js/21-visual.js`. A ordem dos desenhos está em `desenharMonstros`, em `public/js/06-desenho-mundo.js`.

## Heróis animados
- Uma imagem por classe e nação: `public/guerreiro-brasa.png`, `guerreiro-pacto.png`, `mago-brasa.png` e `mago-pacto.png`. O Pacto usa o mesmo desenho da Brasa com outras cores.
- Cada imagem tem 8 colunas e 5 linhas: andando, parado, atacando parado, só o corpo atacando e só as pernas andando.
- Em `public/js/35-herois.js`: tamanho dos quadros e tempo do golpe em `ARTE_NOVA`, velocidade dos passos em `TEMPO_PASSO`, bola de fogo em `DISPARO_EM` e `VOO_DISPARO`. O desenho por código só aparece enquanto a imagem carrega.
- Retratos da escolha de classe: `public/retratos.png` (guerreiro e mago da Brasa, guerreiro e mago do Pacto), pintados em `pintarRetratos`, em `public/js/21-visual.js`.

## Onde mexer
| Quero mudar... | Arquivo |
|---|---|
| Vida e força dos monstros, preços, missões, recarga | src/regras.js (preços e habilidades também aparecem em public/js/08 e 11) |
| Tamanho do mapa e bases | src/mapa.js e public/js/01 e 05 (os valores precisam ser iguais) |
| Movimento e surgimento dos monstros | src/monstros.js |
| Combate, duelos e habilidades | src/combate.js |
| Itens e baú | src/itens.js |
| Banco de dados | src/banco.js |
| Bot do Telegram | src/telegram.js |
| Desenhos | public/js/02-arte.js |
| Aparência da tela | public/estilo.css |

## Publicar
Envie as mudanças ao GitHub; o Render atualiza sozinho. Faça backup no Neon antes de mudanças grandes.
Nunca coloque o token do bot nem o endereço do banco nos arquivos.

## Moderação do chat
- Palavras proibidas: lista `PROIBIDAS` em `src/moderacao.js`.
- Jogadores tocam numa mensagem para **bloquear** ou **denunciar**. Três denunciantes diferentes em 1 hora silenciam a pessoa por 1 hora.
- Denúncias ficam na tabela `denuncias` do Neon.
- Para recebê-las no Telegram: mande `/meuid` ao bot e coloque o número em `ADMIN_ID` (Render → Environment).
- Comandos do administrador: `/silenciar número` (24 h, ou `/silenciar número 48`) e `/liberar número`.

## Grupos
- Menu → Grupo: um cria e passa o código; os outros (mesma nação) entram. Até 4 (`MAXIMO` em `src/grupo.js`).
- Companheiros por perto ganham metade do XP e do ouro, contam a missão e têm direito ao baú. A Cura do mago também os cura.

## Masmorra
- Menu → Masmorra, no portal verde. Dificuldade no começo de `src/masmorra.js`: `MINIMO` (jogadores), `VIDAS`, `GOLPES` (resistência), `DANO` e os tempos antes da fúria.
- Árvores: a regra de onde nascem é `temArvore`, igual em `src/mapa.js` e `public/js/01-base.js` (mude nos dois).

## Chat e convites
- Botão 💬: canais Global, Grupo e Privado. Tocar num nome: convidar, mensagem privada, bloquear ou denunciar. Regras em `src/chat.js`; a tela em `public/js/18-moderacao.js`.
- O baú do dia não se perde: quem sai da sala, troca de classe ou perde a conexão antes de abrir recebe na hora (`guardarBau`, em `src/itens.js`).
- Entrada da masmorra: `PORTAL_MASMORRA` em `src/mapa.js` (o desenho está em `public/js/03-cenario.js`).

## Ataques dos chefes
Tabela `CHEFES` em `src/monstros.js`: dano, tamanho, tempo de aviso e intervalo de cada habilidade.

## Ícones e janelas
Os desenhos dos ícones estão em `public/js/22-interface.js` (cada letra é um ponto colorido). O visual das janelas está no fim de `public/estilo.css`.

## Guerra das 21h
Horário, duração, pontos e prêmios ficam no começo de `src/guerra.js`. Para testar a qualquer hora, mande `/guerra 5` ao bot (só funciona com o seu número em `ADMIN_ID`).
O bot avisa os jogadores a partir das 20h55; `/testaraviso` manda o aviso só para você. No Render gratuito, o servidor precisa ser acordado antes (por exemplo, com o cron-job.org às 20h40 e 20h50).

## Ermo Gelado
Terceira região: números dos monstros em `src/regras.js`; desenho em `public/js/25-ermo.js`.

## Raros, fragmentos e recompensa diária
Chances, preços e prêmios em `src/raros.js` (a tela repete preços e prêmios em `public/js/26-raros.js`: mude os dois).

## Mapas, monstros, missões, níveis e preços
Tudo em `public/mapas.js`, usado pelo servidor e pela tela. Desenho dos monstros em `public/js/25-ermo.js`, `27-cidadela.js`; poderes dos chefes em `src/monstros.js` (lista `CHEFES`, pela chave do mapa).

## Comandos de administrador
Ficam em `src/admin.js` (lista `COMANDOS`). Mande `/ajuda` ao bot. Só funcionam para o número em `ADMIN_ID`.

## Poderes do dono
- `/deus`: não leva dano. `/invisivel`: os jogadores não veem e os monstros não atacam. `/dano 10`: multiplica o dano (1 = normal). `/teleporte jogador`: vai até ele, em qualquer mapa (menos masmorra). `/poderes desligar`: volta ao normal.
- Só para o `ADMIN_ID`; moderadores não têm. Ficam ligados até desligar ou o servidor reiniciar (`src/poderes.js`, tela em `public/js/46-poderes.js`).
- Com um poder ligado ele não luta com rivais, não conta na guerra e não soma pontos nem prêmio no Forjador.

## Mapas 5 e 6, coordenadas e comando /ir
- Pântano dos Afogados (nível 20) e Deserto de Vidro (nível 25). Desenhos em `public/js/28-pantano-deserto.js`.
- O minimapa mostra as coordenadas x,y e o nome do mapa (`public/js/29-localizacao.js`).
- `/ir número x y` leva quem está jogando a um ponto do mapa; `/online` mostra onde cada um está.

## Moderadores
- O dono nomeia com `/moderador nick`, remove com `/tirarmoderador nick` e lista com `/moderadores`.
- O moderador usa: /ajuda, /online, /jogadores, /denuncias, /silenciar, /liberar, /expulsar e /ir (só em si mesmo, fora da guerra).
- Os comandos aceitam o nick do jogador no lugar do número.

## Mapas 7 e 8
- Floresta Sangrenta (nível 30) e Minas Abissais (nível 35). Desenhos em `public/js/30-floresta-minas.js`.

## Mapas 9 e 10
- Ilhas do Céu Partido (nível 40) e O Coração do Sol (nível 45). Desenhos em `public/js/31-ceu-coracao.js`.
- A lista de missões mostra só as regiões já alcançadas.

## Habilidades evoluídas
- Níveis 20, 30 e 40. Nomes e descrições em `public/mapas.js` (EVOLUCOES); os números em `src/combate.js`.
- `/recarregar nick` zera a recarga das habilidades e enche a vida.

## Reset geral (fase beta)
- `/resetgeral` mostra o aviso e um código. `/resetgeral código` envia um backup e zera o progresso de todos. Só o dono pode usar.
- Mantém nicks, moderadores, banidos, silenciados, bloqueios, denúncias e ajustes.

## Materiais e forja
- Monstros comuns deixam cair um material próprio (40%, `/chancematerial`). Nomes, faixas, preços e custos da forja ficam em `public/mapas.js`.
- A forja pede fragmentos, ouro e materiais; o Mercador compra o que sobrar. `/darmaterial` dá materiais.

## Equipamentos e Mochila
- Menu → Equipamentos mostra o que está em uso; Menu → Mochila mostra o que está guardado e os recursos.
- Quatro espaços (arma, armadura, elmo, amuleto) e mochila de 30. Cada classe tem os seus itens.
- Desmontar só no Ferreiro, pagando ouro. Valores em `public/mapas.js` (seção itens).
- Itens raros que o jogador já tinha viram itens equipados (coluna `mochila` da tabela `fichas`).
- Admin: `/inventario nick`, `/daritem`, `/tiraritem`, `/raro`.

## Masmorras e conjuntos
- Três masmorras novas (Cidadela 15, Floresta 30, Coração 45). Dados em `public/mapas.js` (MASMORRAS e CONJUNTOS).
- Peça de conjunto: 2% por vitória. Mude pelo bot com `/chanceconjunto`. `/darconjunto` dá peças.
