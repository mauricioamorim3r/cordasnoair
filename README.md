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
- Mão fechada: larga o astro no ar. Mão aberta e parada sobre um astro: ele volta para a mão.
- Indicador apontado para o menu do alto: escolhe sol, lua, planeta, estrela ou buraco negro.
- Astro largado sobre um buraco negro é engolido.
- Sem câmera: pressione e segure na tela para criar, arraste para mover.

Imagens e sons são gerados na hora (`shaders.js` e `som.js`); gestos e cena ficam em `cena.js`.
