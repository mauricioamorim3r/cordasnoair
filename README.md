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
