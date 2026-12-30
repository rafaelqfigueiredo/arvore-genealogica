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

- **Árvore**: uma só vista, vertical, com os dois lados: o materno (a partir da avó materna) à esquerda e o paterno (a partir da avó paterna, viva, que
  fica fora) à direita, com as gerações a subir. Roda do rato para subir e descer, Ctrl + roda ou dois dedos para o zoom, arrastar para mover, clicar numa pessoa para a ficha.
- **Documentos**: todos os assentos lidos, filtráveis por lado, tipo e texto da transcrição.
- **Pesquisa**: o que falta, onde já se procurou sem resultado e os livros consultados.
- **Sobre**: rótulos (documentado, provável, hipótese, informação, não sei), privacidade e fontes.

Cada pessoa tem o número de Sosa do seu lado: o pai de n é 2n e a mãe 2n+1.

## Editar

Os dados estão todos em `dados.js` (pessoas, parentes, documentos com legenda e transcrição, pesquisa).
As imagens estão em `imagens/` (tamanho para web) e `imagens/mini/` (miniaturas).
Para acrescentar um documento: juntar a imagem às duas pastas e uma entrada em `documentos`
com o mesmo formato das outras; as pessoas citadas vão pelo `id` (por exemplo `m6`, `p12`).

## Privacidade e imagens

- Pessoas vivas não aparecem, nem dados delas. Nas transcrições do século XX omitem-se os nomes de
  funcionários do registo civil e de pessoas nascidas há menos de 110 anos sem óbito lido.
- As imagens são reproduções de livros paroquiais do Arquivo Nacional da Torre do Tombo e dos
  Arquivos Distritais do Porto e de Faro, consultados no DigitArq. A reutilização está sujeita às
  condições desses arquivos (Despacho n.º 6852/2015); para uso privado e de estudo não há custo,
  mas uma publicação pede autorização.
- Se alguém aqui referido, ou um familiar, pedir uma correção ou que um nome saia, basta editar
  `dados.js` e voltar a publicar.
