# Árvore genealógica — lados materno e paterno

Página web que mostra a árvore dos dois lados da família e, para cada documento paroquial lido,
a imagem como evidência, uma legenda e a transcrição em texto. Funciona sem servidor e sem internet
(só as ligações para o DigitArq precisam de rede).

## Abrir

- No computador: abrir `index.html` num navegador (duplo clique).
- Para partilhar por ficheiro: enviar a pasta inteira (ou um zip dela); quem a recebe abre `index.html`.
- Para partilhar por endereço, no GitHub Pages: criar um repositório, pôr lá o conteúdo desta pasta
  (com `index.html` na raiz), e em **Settings → Pages** escolher *Deploy from a branch*, o ramo `main`
  e a pasta `/ (root)`. O endereço fica `https://<conta>.github.io/<repositório>/`.
  Um repositório público fica visível para qualquer pessoa; para o restringir é preciso uma conta paga.

## O que há em cada parte

- **Árvore**: uma só vista com os dois lados, o materno (a partir da avó materna) e o paterno, este em dois blocos:
  o da avó paterna (`lado: "paterno"`) e o do avô paterno (`lado: "avopaterno"`), cada um numerado a partir dele.
  Abre na horizontal, da esquerda para a direita, com o lado materno por cima dos paternos; o botão **Vertical** mostra-a
  de baixo para cima, com os lados lado a lado, e a escolha fica guardada no navegador. Também se abre por endereço:
  `#/arvore/horizontal` ou `#/arvore/vertical`. Roda do rato para percorrer, Ctrl + roda ou dois dedos para o zoom,
  arrastar para mover, clicar numa pessoa para a ficha.
  O menu **Família** mostra só uma parte da árvore: um lado inteiro, ou o ramo de uma pessoa até à 4.ª geração do seu
  lado (ela, os seus antepassados e os irmãos e parentes de cada um). O menu agrupa essas pessoas por lado e geração e
  diz quantas pessoas tem cada ramo. Abrir a ficha de alguém fora da família escolhida volta a mostrar a árvore inteira.
  Cada irmão ou outro parente tem a sua caixa tracejada na mesma geração, encostada à pessoa e ligada por um traço
  interrompido; um irmão com os mesmos pais (`mesmosPais`) liga-se, por linha contínua, aos pais dessa pessoa, e um
  casal entre parentes fica ligado por uma linha contínua ao lado das duas caixas. Clicar numa
  delas abre a ficha da pessoa nesse grupo. Os membros de cada grupo estão em `membros` no `dados.js`.
- **Documentos**: todos os assentos lidos, filtráveis por lado, tipo e texto da transcrição.
- **Pesquisa**: o que falta, onde já se procurou sem resultado e os livros consultados.
- **Sobre**: rótulos (documentado, provável, hipótese, informação, não sei), pessoas vivas e fontes.

Cada pessoa tem o número de Sosa do seu lado: o pai de n é 2n e a mãe 2n+1.

## Editar

Os dados estão todos em `dados.js` (pessoas, parentes, documentos com legenda e transcrição, pesquisa).
As imagens estão em `imagens/` (tamanho para web) e `imagens/mini/` (miniaturas).
Para acrescentar um documento: juntar a imagem às duas pastas e uma entrada em `documentos`
com o mesmo formato das outras; as pessoas citadas vão pelo `id` (por exemplo `m6`, `p12`).

## Pessoas vivas e imagens

- As pessoas vivas aparecem. O que se sabe delas vem da família e está marcado como informação, porque os
  registos civis com menos de 100 anos não estão em linha. Nas transcrições não se copiaram os nomes de
  alguns párocos e funcionários do registo civil.
- As imagens são reproduções de livros paroquiais do Arquivo Nacional da Torre do Tombo e dos
  Arquivos Distritais do Porto, de Faro e de Viseu, consultados no DigitArq. A reutilização está sujeita às
  condições desses arquivos (Despacho n.º 6852/2015); para uso privado e de estudo não há custo,
  mas uma publicação pede autorização.
- Se alguém aqui referido, ou um familiar, pedir uma correção ou que um nome saia, basta editar
  `dados.js` e voltar a publicar.
