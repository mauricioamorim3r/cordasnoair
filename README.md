# Cordas no ar

Corda virtual em realidade aumentada: faça pinça com as duas mãos para esticar a corda e passe o indicador através dela para tocar. Rastreamento das mãos com MediaPipe e som de corda por síntese Karplus-Strong.

Abra em: https://mauricioamorim3r.github.io/cordasnoair/

- Como levar para outro computador ou celular, instalar e resolver problemas: [LEIA-ME.txt](LEIA-ME.txt)
- QR com o link do app: [qr-cordas-no-ar.png](qr-cordas-no-ar.png)

## Versão oficial

A versão oficial é o `index.html` da branch `main` deste repositório, que é o que está publicado no link acima. Cópias soltas do app em outras pastas (por exemplo `index.html` de 20 KB ou 39 KB, ou o pacote `.zip`) são versões antigas ou cópias desta: todas estão no histórico de commits.

## Universo na mão

Outra experiência, na pasta [`universo/`](universo/), que fica em https://mauricioamorim3r.github.io/cordasnoair/universo/

- Mão aberta e parada: começa o big bang, que em 10 segundos vira um sol na palma.
- Mão fechada: larga no ar o astro que acabou de nascer.
- Mover: feche a mão (ou junte polegar e indicador) sobre o astro, leve e abra. Na tela, arraste.
- Redimensionar: com o astro numa mão fechada, feche a outra e afaste ou aproxime. Na tela, dois dedos ou a roda do mouse.
- O astro largado fica preso ao lugar real: a câmera reconhece o ambiente (`ancora.js`) e o giroscópio ajuda. Precisa de um fundo com detalhes; o lugar não é guardado ao fechar a página.
- Indicador apontado para o menu do alto: escolhe sol, lua, planeta, estrela ou buraco negro.
- O buraco negro puxa e engole o que estiver perto dele.
- Sem câmera: pressione e segure na tela para criar.

Imagens e sons são gerados na hora (`shaders.js` e `som.js`); gestos e cena ficam em `cena.js`.

## Caça no ar

Jogo de tiro vertical em que a mão pilota um avião da Força Aérea Brasileira. Fica na pasta [`caca/`](caca/), em https://mauricioamorim3r.github.io/cordasnoair/caca/

- Apoie o celular de pé, com a câmera da frente vendo a sua mão. A palma leva o avião, que atira sozinho.
- Fechar a mão solta o especial. Pode ser a outra mão, para não tirar o avião do lugar.
- Tirar a mão da imagem pausa; ao voltar, o jogo continua.
- No hangar, a mão para os lados escolhe o avião e fechar a mão decola: F-39E Gripen (mísseis que perseguem), F-5EM Tiger (tiro em leque) e A-29 Super Tucano (tiro mais forte, avião mais lento).
- Cinco fases com chefe: Rio de Janeiro, São Paulo, Praias do Nordeste, Amazônia e Brasília, com pontos conhecidos de cada lugar. Níveis Recruta e Veterano.
- O avião aguenta dois acertos e é destruído no terceiro. A barra abaixo das vidas mostra quantos faltam; ela volta cheia no avião seguinte e a cada fase.
- Cada avião começa com um tiro simples e tem quatro tipos de tiro. Cada item "TIRO", que paira na tela, libera o seguinte. Ao ser destruído, o avião perde todos.
- "ESP" dá mais um especial e a estrela vale pontos.
- Na pausa, "Movimento da mão" regula quanto a mão precisa andar.
- Sem câmera: arraste na tela e toque com um segundo dedo para o especial. No teclado: setas, espaço e P.

Os três aviões e os pontos conhecidos são imagens renderizadas no Blender, em `arte/`. O chão, os inimigos, a música e os sons são gerados por código: `cenario.js`, `modelos.js`, `efeitos.js` e `som.js`. As regras ficam em `jogo.js` e a leitura da mão em `maos.js`, que usa o filtro de `brinquedos/maos.js`. Jogo de fã, sem vínculo com a FAB.

Para refazer as imagens, com Node, Playwright e o módulo `bpy` do Blender, dentro de `caca/blender/`:

```
node pinta.js tex
python avioes.py tex quadros && python junta.py quadros ../arte
python marcos.py pontos && python juntam.py pontos ../arte
```

## Brinquedo no ar

Desenhe um brinquedo à mão livre e ele vira um objeto 3D pintado e animado, que anda no lugar visto pela câmera. Fica na pasta [`brinquedos/`](brinquedos/), em https://mauricioamorim3r.github.io/cordasnoair/brinquedos/

- Desenhar no ar: junte indicador e polegar uma vez para ligar o lápis, desenhe com a ponta do indicador e junte de novo para desligar. O dedo na tela também desenha.
- Apagar: acene com 3 dedos sobre o traço.
- Preparar (opcional): informe a altura, mostre as mãos e mapeie a superfície antes de brincar. A altura e as medidas da mão ficam só no aparelho.
- Reconhece 18 desenhos: carrinho, caminhonete, ônibus, trem, avião, helicóptero, barco, disco voador, boneco, boneco de neve, ursinho, cachorro, gato, coelho, pato, cavalo, bola e caixa surpresa. O que ele não reconhece vira uma "invenção", com o volume do próprio traço. Se errar, toque em outra opção.
- Depois de pronto, o brinquedo fica parado e só se move com o seu comando.
- Dirigir: alavanca, botão de ação, subir e descer para o que voa, ou "Anda sozinho". No teclado: setas, espaço, E e Q. Arraste para levar a outro lugar; dois dedos mudam o tamanho.
- O brinquedo bate em objetos, empurra outros brinquedos e cai ao passar da borda.

Três modos:

| Modo | Onde | Superfície e borda |
|---|---|---|
| Lugar real | Chrome no Android com realidade aumentada (ARCore) | Planos e profundidade medidos pelo aparelho |
| Câmera comum | Qualquer navegador com câmera | Estimadas de uma imagem; toque na mesa para medir. Baixa 27 MB na primeira vez |
| Mesa virtual | Qualquer navegador | Mesa desenhada, sem câmera |

A imagem da câmera é processada no aparelho e não é enviada.

Arquivos: `app.js` (telas, traço, controles e câmera), `reconhecer.js` com `rede.json` e `rede.bin` (reconhecedor), `brinquedos.js` (modelos), `materiais.js` (pintura, pelo, tecido, madeira e metal), `maos.js` (gestos da mão), `fisica.js`, `ambiente.js` e `olho3d.js` (superfícies), `som.js`.

Créditos: reconhecedor treinado com [Quick, Draw!](https://github.com/googlecreativelab/quickdraw-dataset) (Google, CC BY 4.0); profundidade com Depth Anything V2 Small (Apache 2.0); mãos com MediaPipe (Apache 2.0); three.js (MIT).
