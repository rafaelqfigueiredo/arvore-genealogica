(function () {
  'use strict';
  var D = window.DADOS;
  var SVGNS = 'http://www.w3.org/2000/svg';

  var ESTADOS = [
    ['documentado', 'documentado', 'lido num assento, em imagem'],
    ['provável', 'provavel', 'os dados batem, mas o assento não o diz por inteiro'],
    ['hipótese', 'hipotese', 'pista por confirmar'],
    ['informação', 'informacao', 'memória da família, sem assento lido'],
    ['não sei', 'naosei', 'por encontrar']
  ];
  var CLASSE = {};
  ESTADOS.forEach(function (e) { CLASSE[e[0]] = e[1]; });
  CLASSE['bloqueado'] = 'bloqueado';
  CLASSE['descartado'] = 'descartado';
  var COR = { documentado: '#2f7d4f', provavel: '#2b62a8', hipotese: '#b0700a', informacao: '#7a3fa0', naosei: '#7d7d7d' };

  // O avô paterno não é antepassado da avó paterna, por isso tem um lado próprio, numerado a partir dele.
  var NOME_LADO = { materno: 'materno', paterno: 'paterno (avó)', avopaterno: 'paterno (avô)' };
  var pessoas = {}, porLado = { materno: {}, paterno: {}, avopaterno: {} };
  D.pessoas.forEach(function (p) { pessoas[p.id] = p; porLado[p.lado][p.sosa] = p; });
  var docs = {};
  D.documentos.forEach(function (d) { docs[d.id] = d; });
  var docsDe = {};
  D.documentos.forEach(function (d) {
    d.pessoas.forEach(function (id) { (docsDe[id] = docsDe[id] || []).push(d); });
  });
  var parentesDe = {}, parentes = {}, gruposNaArvore = {};
  D.parentes.forEach(function (r) {
    parentes[r.id] = r;
    r.ancora.forEach(function (id) { (parentesDe[id] = parentesDe[id] || []).push(r); });
    // Na árvore, cada grupo fica junto da primeira âncora: é a pessoa da linha direta a quem a «relacao» se refere.
    (gruposNaArvore[r.ancora[0]] = gruposNaArvore[r.ancora[0]] || []).push(r);
  });
  var docsDeParente = {};
  D.documentos.forEach(function (d) {
    d.parentes.forEach(function (id) { (docsDeParente[id] = docsDeParente[id] || []).push(d); });
  });

  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function rotulo(estado) {
    return '<span class="rotulo ' + (CLASSE[estado] || 'naosei') + '">' + esc(estado) + '</span>';
  }
  // Um parágrafo pode começar por um ou mais rótulos entre parênteses retos: «[provável, forte] …».
  function paragrafo(t) {
    var html = esc(t).replace(/\[(documentado|provável(?:, forte)?|hipótese(?: fraca)?|não sei|informação|bloqueado|descartado)\]/g, function (m, r) {
      var base = r.split(/[ ,]/)[0];
      if (r.indexOf('não sei') === 0) base = 'não sei';
      return '<span class="rotulo ' + (CLASSE[base] || 'naosei') + '">' + r + '</span>';
    });
    return '<p>' + html + '</p>';
  }
  function geracao(sosa) { return Math.floor(Math.log2(sosa)); }
  function imagem(f, mini) { return 'imagens/' + (mini ? 'mini/' : '') + f; }

  // ---------------- Navegação por endereço (#/…) ----------------
  var ORIENTACOES = ['horizontal', 'vertical'];
  // familia: '' mostra a árvore inteira; o nome de um lado mostra só esse lado; o id de uma pessoa mostra o ramo dela
  // (a pessoa e os seus antepassados, com os irmãos e parentes de cada um).
  var estado = { sel: null, orient: 'horizontal', familia: '' };
  try { if (ORIENTACOES.indexOf(localStorage.getItem('arvore-orientacao')) >= 0) estado.orient = localStorage.getItem('arvore-orientacao'); } catch (e) {}
  function ir(h) { if (location.hash !== h) location.hash = h; else rota(); }
  window.addEventListener('hashchange', rota);

  function mostrarVista(nome) {
    $$('.vista').forEach(function (v) { v.hidden = v.id !== 'vista-' + nome; });
    $$('.abas a').forEach(function (a) {
      if (a.getAttribute('data-aba') === nome) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  var vistaAnterior = '#/arvore';
  function rota() {
    var partes = location.hash.replace(/^#\/?/, '').split('/');
    var r = partes[0] || 'arvore';
    if (r !== 'doc') fecharVisor(true);
    if (r === 'arvore') {
      if (ORIENTACOES.indexOf(partes[1]) >= 0) estado.orient = partes[1];
      estado.sel = null; estado.selParente = null; estado.selMembro = null;
      mostrarVista('arvore'); desenharArvore(true); fecharPainel();
      vistaAnterior = location.hash;
    } else if (r === 'pessoa' && pessoas[partes[1]]) {
      var p = pessoas[partes[1]];
      var mudou = !arvoreDesenhada;
      if (!naFamilia(p)) { escolherFamilia(''); mudou = true; }
      estado.sel = p.id;
      estado.selParente = parentes[partes[2]] && gruposNaArvore[p.id] && gruposNaArvore[p.id].indexOf(parentes[partes[2]]) >= 0 ? partes[2] : null;
      // A caixa clicada é um membro do grupo; sem número na rota fica escolhido o primeiro.
      var im = parseInt(partes[3], 10);
      estado.selMembro = estado.selParente ? estado.selParente + ':' + (im >= 0 && im < parentes[estado.selParente].membros.length ? im : 0) : null;
      mostrarVista('arvore');
      desenharArvore(mudou);
      abrirPainel(p);
      centrarEm(estado.selMembro || p.id);
      if (estado.selParente) {
        var bloco = document.getElementById('parente-' + estado.selParente);
        if (bloco) { bloco.classList.add('destaque'); bloco.scrollIntoView({ block: 'start' }); }
      }
      vistaAnterior = location.hash;
    } else if (r === 'documentos') {
      mostrarVista('documentos'); desenharDocs(); vistaAnterior = location.hash;
    } else if (r === 'doc' && docs[partes[1]]) {
      if (!$('.vista:not([hidden])')) { mostrarVista('documentos'); desenharDocs(); vistaAnterior = '#/documentos'; }
      abrirVisor(docs[partes[1]], parseInt(partes[2] || '0', 10) || 0);
    } else if (r === 'pesquisa') {
      mostrarVista('pesquisa'); desenharPesquisa(); vistaAnterior = location.hash;
    } else if (r === 'sobre') {
      mostrarVista('sobre'); desenharSobre(); vistaAnterior = location.hash;
    } else {
      ir('#/arvore');
    }
  }

  // ---------------- Árvore ----------------
  // LINHA é o afastamento mínimo entre irmãos no eixo em que a geração se espalha: na horizontal é a altura
  // de uma linha; na vertical, a largura de um nó mais a folga.
  var GEOMETRIA = { horizontal: { larg: 212, alt: 52, linha: 62 }, vertical: { larg: 156, alt: 62, linha: 168 } };
  var LARG, ALT, LINHA, FILA = 120, COL = 252, MARGEM = 40, TOPO = 40, ESPACO = 120, ESPACO_H = 90;
  var svg = $('#arvore');
  var camada, vista = { x: 0, y: 0, k: 1 }, limites = null, posicoes = {}, posParentes = {}, blocosDesenhados = [], arvoreDesenhada = false;
  var TITULOS = ['avós', 'bisavós', 'trisavós', 'tetravós', 'pentavós', 'hexavós', 'heptavós', 'octavós', 'eneavós', 'decavós', 'undecavós', 'duodecavós'];

  function criar(tag, attrs, pai) {
    var el = document.createElementNS(SVGNS, tag);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    if (pai) pai.appendChild(el);
    return el;
  }
  // Os textos SVG não quebram linha: encurta-se até caberem na largura dada, medida no próprio desenho.
  function encaixar(el, t, larg) {
    el.textContent = t;
    if (el.getComputedTextLength() <= larg) return;
    var n = t.length;
    while (n > 4) { n--; el.textContent = t.slice(0, n).trim() + '…'; if (el.getComputedTextLength() <= larg) return; }
  }

  // O nome ocupa até duas linhas: as palavras que cabem vão para a primeira e o resto, encurtado, para a segunda.
  function quebrar(el1, el2, t, larg) {
    el1.textContent = t;
    if (el1.getComputedTextLength() <= larg) { el1.setAttribute('y', 26); return; }
    var pal = t.split(' '), n = pal.length - 1;
    while (n > 1) { el1.textContent = pal.slice(0, n).join(' '); if (el1.getComputedTextLength() <= larg) break; n--; }
    if (n < 1) n = 1;
    encaixar(el1, pal.slice(0, n).join(' '), larg);
    encaixar(el2, pal.slice(n).join(' '), larg);
  }

  var LADOS = ['materno', 'paterno', 'avopaterno'].filter(function (l) { return porLado[l][1]; });

  // ---------------- Filtro por família ----------------
  // Cada ramo começa numa pessoa até à 4.ª geração do seu lado (n.º de 2 a 15) que tenha pelo menos um dos pais
  // na árvore; mais fundo a lista ficaria longa demais para um menu.
  var MAX_SOSA_RAMO = 15;
  function antepassados(mapa, n) { return mapa[n] ? 1 + antepassados(mapa, 2 * n) + antepassados(mapa, 2 * n + 1) : 0; }
  function naFamilia(p) {
    var f = estado.familia;
    if (!f) return true;
    if (porLado[f]) return p.lado === f;
    var r = pessoas[f];
    if (p.lado !== r.lado) return false;
    var s = p.sosa;
    while (s > r.sosa) s = Math.floor(s / 2);
    return s === r.sosa;
  }
  // Blocos a desenhar: cada um é um lado e o n.º da pessoa onde começa.
  function blocosDaFamilia() {
    var f = estado.familia;
    if (!f) return LADOS.map(function (l) { return { lado: l, raiz: 1 }; });
    if (porLado[f]) return [{ lado: f, raiz: 1 }];
    return [{ lado: pessoas[f].lado, raiz: pessoas[f].sosa }];
  }
  var selFamilia = $('#filtro-familia');
  (function () {
    var h = '<option value="">Todas as famílias · ' + D.pessoas.length + ' pessoas</option>';
    // Um grupo por geração de cada lado, para o nome do grupo dizer onde a pessoa está sem recuos no texto.
    LADOS.forEach(function (lado) {
      var mapa = porLado[lado];
      h += '<optgroup label="Lado ' + NOME_LADO[lado] + '">';
      h += '<option value="' + lado + '">Todo o lado ' + NOME_LADO[lado] + ' · ' + antepassados(mapa, 1) + ' pessoas</option>';
      h += '</optgroup>';
      for (var g = 1; Math.pow(2, g) <= MAX_SOSA_RAMO; g++) {
        var linhas = '';
        for (var n = Math.pow(2, g); n < Math.pow(2, g + 1); n++) {
          if (mapa[n] && (mapa[2 * n] || mapa[2 * n + 1])) {
            linhas += '<option value="' + mapa[n].id + '">' + esc(mapa[n].nome) + ' · ' + antepassados(mapa, n) + ' pessoas</option>';
          }
        }
        if (linhas) h += '<optgroup label="Lado ' + NOME_LADO[lado] + ' · ' + TITULOS[g] + '">' + linhas + '</optgroup>';
      }
    });
    selFamilia.innerHTML = h;
  })();
  function escolherFamilia(f) {
    estado.familia = f;
    selFamilia.value = f;
    selFamilia.parentNode.classList.toggle('ativo', !!f);
  }
  selFamilia.addEventListener('change', function () {
    escolherFamilia(selFamilia.value);
    if (estado.sel && !naFamilia(pessoas[estado.sel])) { ir('#/arvore/' + estado.orient); return; }
    desenharArvore(true);
    if (estado.sel) centrarEm(estado.selMembro || estado.sel);
  });

  function desenharArvore(reajustar) {
    var horiz = estado.orient === 'horizontal', geo = GEOMETRIA[estado.orient];
    LARG = geo.larg; ALT = geo.alt; LINHA = geo.linha;
    posicoes = {}; posParentes = {};
    var vis = blocosDaFamilia();
    // A primeira coluna (ou a fila de baixo) é a geração da pessoa onde o ramo começa.
    var minG = Math.min.apply(null, vis.map(function (b) { return geracao(b.raiz); }));
    var maxG = 0, blocos = [];
    // Disposição compacta (Reingold–Tilford): cada geração tem a sua coluna, por isso um ramo curto pode
    // ficar à altura de um ramo comprido do vizinho. Junta-se o ramo do pai e o da mãe com o mínimo de
    // afastamento que, em cada coluna comum, deixa uma linha entre eles; a pessoa fica a meio dos pais.
    function ramo(n, mapa) {
      var g = geracao(n); if (g > maxG) maxG = g;
      var r = { nos: [[n, 0]], cima: {}, baixo: {} };
      r.cima[g] = 0; r.baixo[g] = 0;
      // Cada irmão ou parente tem a sua caixa na geração da sua pessoa, empilhada do lado de fora do casal
      // (antes de um pai, depois de uma mãe ou da avó), para o casal continuar junto. As caixas contam no
      // contorno da geração, por isso a junção dos ramos abre-lhes espaço. Dos dois lados leem-se pela ordem
      // dos dados, de cima para baixo (ou da esquerda para a direita na vertical).
      var grupos = gruposNaArvore[mapa[n].id] || [], k = 0;
      var total = grupos.reduce(function (s, rp) { return s + rp.membros.length; }, 0);
      grupos.forEach(function (rp) {
        rp.membros.forEach(function (m, i) {
          var o = n % 2 ? LINHA * ++k : -LINHA * (total - k++);
          r.nos.push([n, o, rp.id + ':' + i]);
          r.cima[g] = Math.min(r.cima[g], o); r.baixo[g] = Math.max(r.baixo[g], o);
        });
      });
      var pai = mapa[2 * n] ? ramo(2 * n, mapa) : null, mae = mapa[2 * n + 1] ? ramo(2 * n + 1, mapa) : null;
      if (pai && mae) {
        var d = LINHA;
        Object.keys(pai.baixo).forEach(function (k) { if (k in mae.cima) d = Math.max(d, pai.baixo[k] - mae.cima[k] + LINHA); });
        juntar(r, pai, -d / 2); juntar(r, mae, d / 2);
      } else if (pai || mae) {
        juntar(r, pai || mae, 0);
      }
      return r;
    }
    function juntar(r, sub, dy) {
      sub.nos.forEach(function (x) { r.nos.push([x[0], x[1] + dy, x[2]]); });
      Object.keys(sub.cima).forEach(function (k) {
        r.cima[k] = k in r.cima ? Math.min(r.cima[k], sub.cima[k] + dy) : sub.cima[k] + dy;
        r.baixo[k] = k in r.baixo ? Math.max(r.baixo[k], sub.baixo[k] + dy) : sub.baixo[k] + dy;
      });
    }
    // Árvore horizontal: cada geração é uma coluna, com as avós à esquerda e os antepassados para a direita;
    // o lado materno fica em cima e o paterno por baixo.
    if (horiz) {
      var topoBloco = TOPO + 34;
      vis.forEach(function (v) {
        var lado = v.lado, mapa = porLado[lado], tudo = ramo(v.raiz, mapa);
        var cima = Math.min.apply(null, tudo.nos.map(function (x) { return x[1]; }));
        var baixo = Math.max.apply(null, tudo.nos.map(function (x) { return x[1]; }));
        tudo.nos.forEach(function (x) {
          var a = { x: MARGEM + (geracao(x[0]) - minG) * COL, y: topoBloco + x[1] - cima, g: geracao(x[0]), n: x[0] };
          if (x[2]) { a.ancora = mapa[x[0]].id; a.rid = x[2].split(':')[0]; a.i = +x[2].split(':')[1]; posParentes[x[2]] = a; } else posicoes[mapa[x[0]].id] = a;
        });
        blocos.push({ lado: lado, raiz: v.raiz, topo: topoBloco });
        topoBloco += baixo - cima + ALT + ESPACO_H;
      });
    }
    // Árvore vertical: cada geração é uma fila, com as avós em baixo e os antepassados a subir. Os dois
    // lados partilham a mesma tela, o materno à esquerda e o paterno à direita, e cada um fica
    // centrado sobre a sua avó.
    var desloc = MARGEM;
    if (!horiz) vis.forEach(function (v) {
      var lado = v.lado, mapa = porLado[lado], tudo = ramo(v.raiz, mapa);
      var esq = Math.min.apply(null, tudo.nos.map(function (x) { return x[1]; }));
      var dir = Math.max.apply(null, tudo.nos.map(function (x) { return x[1]; }));
      tudo.nos.forEach(function (x) {
        var a = { x: desloc + x[1] - esq, g: geracao(x[0]), n: x[0] };
        if (x[2]) { a.ancora = mapa[x[0]].id; a.rid = x[2].split(':')[0]; a.i = +x[2].split(':')[1]; posParentes[x[2]] = a; } else posicoes[mapa[x[0]].id] = a;
      });
      blocos.push({ lado: lado, raiz: v.raiz, x: desloc - esq, ini: desloc });
      desloc += dir - esq + LARG + ESPACO;
    });
    if (!horiz) [posicoes, posParentes].forEach(function (m) {
      Object.keys(m).forEach(function (id) { m[id].y = TOPO + (maxG - m[id].g) * FILA; });
    });
    var chao = TOPO + (maxG - minG) * FILA + ALT;
    svg.innerHTML = '';
    camada = criar('g', {}, svg);
    for (var g = minG; g <= maxG; g++) {
      var t = criar('text', horiz ? { x: MARGEM + (g - minG) * COL, y: 18, 'class': 'col-titulo' } : { x: MARGEM, y: TOPO + (maxG - g) * FILA - 12, 'class': 'col-titulo' }, camada);
      t.textContent = 'Geração ' + (g + 1) + ' · ' + (TITULOS[g] || '');
    }
    blocos.forEach(function (b) {
      var pr = porLado[b.lado][b.raiz], raiz = posicoes[pr.id];
      var t = criar('text', horiz ? { x: MARGEM, y: b.topo - 14, 'class': 'lado-titulo ' + b.lado }
        : { x: raiz.x + LARG / 2, y: chao + 30, 'class': 'lado-titulo ' + b.lado, 'text-anchor': 'middle' }, camada);
      t.textContent = b.raiz === 1 ? 'Lado ' + NOME_LADO[b.lado] : 'Ramo de ' + pr.nome + ' · lado ' + NOME_LADO[b.lado];
    });
    blocosDesenhados = blocos;
    var linhaDireta = {};
    if (estado.sel && pessoas[estado.sel]) {
      var mapaSel = porLado[pessoas[estado.sel].lado];
      for (var s = pessoas[estado.sel].sosa; s >= 1; s = Math.floor(s / 2)) if (mapaSel[s]) linhaDireta[mapaSel[s].id] = true;
    }
    var ramos = criar('g', {}, camada);
    Object.keys(posicoes).forEach(function (id) {
      var p = pessoas[id], a = posicoes[id];
      var mapa = porLado[p.lado];
      // A pessoa onde o bloco começa não tem filho desenhado.
      var filho = p.sosa > 1 && posicoes[mapa[Math.floor(p.sosa / 2)].id];
      if (!filho) return;
      var d;
      if (horiz) {
        var hx1 = filho.x + LARG, hy1 = filho.y + ALT / 2, hx2 = a.x, hy2 = a.y + ALT / 2, xm = hx1 + (hx2 - hx1) / 2;
        d = 'M' + hx1 + ',' + hy1 + 'H' + xm + 'V' + hy2 + 'H' + hx2;
      } else {
        var x1 = filho.x + LARG / 2, y1 = filho.y, x2 = a.x + LARG / 2, y2 = a.y + ALT, ym = y2 + (y1 - y2) / 2;
        d = 'M' + x1 + ',' + y1 + 'V' + ym + 'H' + x2 + 'V' + y2;
      }
      criar('path', { d: d, 'class': 'ramo' + (linhaDireta[id] && linhaDireta[mapa[Math.floor(p.sosa / 2)].id] ? ' linha' : '') }, ramos);
    });
    // Cada parente liga-se à sua pessoa por um traço interrompido do lado dos filhos (à esquerda na horizontal,
    // por baixo na vertical), que não se confunde com as linhas contínuas da ascendência. Um irmão marcado com
    // «mesmosPais» liga-se antes, por linha contínua, ao ponto onde a sua pessoa se junta aos pais. O cônjuge de
    // um parente («casadoCom») liga-se à caixa ao lado por uma linha de casal, do lado dos filhos, para não
    // cruzar a linha dos pais.
    Object.keys(posParentes).forEach(function (chave) {
      var a = posParentes[chave], b = posicoes[a.ancora], d, r = parentes[a.rid], m = r.membros[a.i];
      var c = r.casadoCom && posParentes[r.casadoCom + ':0'];
      if (c) {
        if (horiz) {
          d = 'M' + a.x + ',' + (a.y + ALT / 2) + 'H' + (a.x - 12) + 'V' + (c.y + ALT / 2) + 'H' + c.x;
        } else {
          d = 'M' + (a.x + LARG / 2) + ',' + (a.y + ALT) + 'V' + (a.y + ALT + 12) + 'H' + (c.x + LARG / 2) + 'V' + (c.y + ALT);
        }
        criar('path', { d: d, 'class': 'ramo-casal' }, ramos);
        return;
      }
      var mapaR = porLado[r.lado], nb = pessoas[a.ancora].sosa;
      var pais = m.mesmosPais && (posicoes[(mapaR[2 * nb] || {}).id] || posicoes[(mapaR[2 * nb + 1] || {}).id]);
      if (pais) {
        // Os mesmos pontos que a ligação da pessoa aos pais, no desenho da ascendência acima.
        if (horiz) {
          var xm = b.x + LARG + (pais.x - b.x - LARG) / 2;
          d = 'M' + (a.x + LARG) + ',' + (a.y + ALT / 2) + 'H' + xm + 'V' + (b.y + ALT / 2);
        } else {
          var ym = pais.y + ALT + (b.y - pais.y - ALT) / 2;
          d = 'M' + (a.x + LARG / 2) + ',' + a.y + 'V' + ym + 'H' + (b.x + LARG / 2);
        }
        criar('path', { d: d, 'class': 'ramo' }, ramos);
        return;
      }
      if (horiz) {
        var yb = b.y + ALT / 2 + (a.y > b.y ? 1 : -1) * (ALT / 2 - 10);
        d = 'M' + b.x + ',' + yb + 'H' + (b.x - 9) + 'V' + (a.y + ALT / 2) + 'H' + a.x;
      } else {
        var xb = b.x + LARG / 2 + (a.x > b.x ? 1 : -1) * (LARG / 2 - 14);
        d = 'M' + xb + ',' + (b.y + ALT) + 'V' + (b.y + ALT + 9) + 'H' + (a.x + LARG / 2) + 'V' + (a.y + ALT);
      }
      criar('path', { d: d, 'class': 'ramo-parente' }, ramos);
    });
    var largura = 0, altura = 0;
    Object.keys(posParentes).forEach(function (chave) {
      var a = posParentes[chave], m = parentes[a.rid].membros[a.i], est = m.estado || parentes[a.rid].estado;
      largura = Math.max(largura, a.x + LARG); altura = Math.max(altura, a.y + ALT);
      var nd = m.docs.length, info = (m.anos ? m.anos + ' · ' : '') + m.relacao;
      var g = criar('g', { 'class': 'no-parente ' + (CLASSE[est] || '') + (chave === estado.selMembro ? ' sel' : ''),
        transform: 'translate(' + a.x + ',' + a.y + ')', tabindex: '0', role: 'treeitem',
        'aria-label': m.nome + ', ' + info + ', ' + est + ', ' + nd + ' documentos',
        'data-ancora': a.ancora, 'data-parente': a.rid, 'data-membro': a.i }, camada);
      criar('rect', { 'class': 'caixa', width: LARG, height: ALT, rx: 7 }, g);
      criar('rect', { x: 0, y: 0, width: 6, height: ALT, rx: 3, fill: COR[CLASSE[est]] || '#999' }, g);
      if (horiz) {
        encaixar(criar('text', { x: 14, y: 21, 'class': 'nome' }, g), m.nome, LARG - 22);
      } else {
        var nome = criar('text', { x: 14, y: 20, 'class': 'nome' }, g);
        var nome2 = criar('text', { x: 14, y: 34, 'class': 'nome' }, g);
        quebrar(nome, nome2, m.nome, LARG - 22);
      }
      encaixar(criar('text', { x: 14, y: horiz ? 39 : 51, 'class': 'info' }, g), info, LARG - (nd ? 54 : 22));
      if (nd) {
        var dd = criar('text', { x: LARG - 8, y: horiz ? 41 : 51, 'class': 'ndocs', 'text-anchor': 'end' }, g);
        dd.textContent = '▤ ' + nd;
      }
      var tt = criar('title', {}, g); tt.textContent = m.nome + ' — ' + info + ' (' + est + ')';
    });
    Object.keys(posicoes).forEach(function (id) {
      var p = pessoas[id], a = posicoes[id];
      largura = Math.max(largura, a.x + LARG); altura = Math.max(altura, a.y + ALT);
      var cls = 'no ' + (CLASSE[p.estado] || '') + (id === estado.sel ? ' sel' : '') + (linhaDireta[id] ? ' linha' : '');
      var nd = (docsDe[id] || []).length;
      var g = criar('g', { 'class': cls, transform: 'translate(' + a.x + ',' + a.y + ')', tabindex: '0', role: 'treeitem',
        'aria-label': p.nome + (p.anos ? ', ' + p.anos : '') + ', ' + p.estado + ', ' + nd + ' documentos', 'data-id': id }, camada);
      criar('rect', { 'class': 'caixa', width: LARG, height: ALT, rx: 7 }, g);
      criar('rect', { x: 0, y: 0, width: 6, height: ALT, rx: 3, fill: COR[CLASSE[p.estado]] || '#999' }, g);
      if (horiz) {
        encaixar(criar('text', { x: 14, y: 21, 'class': 'nome' }, g), p.nome, LARG - 46);
      } else {
        var nome = criar('text', { x: 14, y: 20, 'class': 'nome' }, g);
        var nome2 = criar('text', { x: 14, y: 34, 'class': 'nome' }, g);
        quebrar(nome, nome2, p.nome, LARG - 40);
      }
      var info = criar('text', { x: 14, y: horiz ? 39 : 51, 'class': 'info' }, g);
      encaixar(info, [p.anos, p.lugar && p.lugar.split(/[;(]/)[0].trim()].filter(Boolean).join(' · '), LARG - (nd ? 54 : 22));
      var so = criar('text', { x: LARG - 8, y: 15, 'class': 'sosa', 'text-anchor': 'end' }, g);
      so.textContent = p.sosa;
      if (nd) {
        var dd = criar('text', { x: LARG - 8, y: horiz ? 41 : 51, 'class': 'ndocs', 'text-anchor': 'end' }, g);
        dd.textContent = '▤ ' + nd;
      }
      var tt = criar('title', {}, g); tt.textContent = p.nome + (p.anos ? ' (' + p.anos + ')' : '') + ' — ' + p.estado;
    });
    limites = { w: largura + MARGEM, h: horiz ? altura + MARGEM : chao + 56 };
    arvoreDesenhada = true;
    $$('[data-orient]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-orient') === estado.orient ? 'true' : 'false'); });
    if (reajustar) inicial(); else aplicar();
  }
  $$('[data-orient]').forEach(function (b) {
    b.addEventListener('click', function () {
      estado.orient = b.getAttribute('data-orient');
      try { localStorage.setItem('arvore-orientacao', estado.orient); } catch (e) {}
      desenharArvore(!estado.sel);
      if (estado.sel) centrarEm(estado.selMembro || estado.sel);
    });
  });

  // Ao abrir, a árvore inteira ficaria ilegível. Na horizontal mostram-se as quatro primeiras gerações do primeiro
  // bloco (o lado materno, ou a família escolhida) se couberem legíveis, senão o início desse bloco. Na vertical
  // mostra-se o fundo da árvore, com as pessoas onde os blocos começam. A roda do rato percorre o resto e
  // «Ver tudo» mostra a árvore inteira.
  function inicial() {
    var r = svg.getBoundingClientRect();
    if (!r.width || !limites) return;
    if (estado.orient === 'horizontal') {
      var y0 = Infinity, y1 = -Infinity, x1 = 0;
      var b0 = blocosDesenhados[0], g0 = geracao(b0.raiz), primeiro = [];
      Object.keys(posicoes).forEach(function (id) { if (pessoas[id].lado === b0.lado) primeiro.push(posicoes[id]); });
      Object.keys(posParentes).forEach(function (id) { if (parentes[posParentes[id].rid].lado === b0.lado) primeiro.push(posParentes[id]); });
      primeiro.forEach(function (a) {
        // Deeper generations can sit above the first four, so the side title is placed from all of them.
        y0 = Math.min(y0, a.y);
        if (a.g <= g0 + 3) { y1 = Math.max(y1, a.y + ALT); x1 = Math.max(x1, a.x + LARG); }
      });
      y0 -= 34;
      var kh = Math.min((r.width - 24) / x1, (r.height - 24) / (y1 - y0), 1);
      vista.k = Math.max(kh, 0.65);
      vista.x = 12;
      if (kh >= 0.65) vista.y = 12 - y0 * vista.k;
      else vista.y = Math.min(12 - y0 * vista.k, r.height / 2 - (posicoes[porLado[b0.lado][b0.raiz].id].y + ALT / 2) * vista.k);
      aplicar();
      return;
    }
    // Com os três lados, a vista começa nas duas avós; o bloco do avô paterno fica à direita, ao alcance da roda.
    var bu = blocosDesenhados[Math.min(1, blocosDesenhados.length - 1)];
    var m = posicoes[porLado[blocosDesenhados[0].lado][blocosDesenhados[0].raiz].id], p = posicoes[porLado[bu.lado][bu.raiz].id];
    var k = Math.min(1, Math.max(0.3, (r.width - 2 * MARGEM) / (p.x + LARG - m.x)));
    vista.k = k;
    vista.x = r.width / 2 - ((m.x + p.x + LARG) / 2) * k;
    vista.y = r.height - limites.h * k;
    aplicar();
  }

  function aplicar() { if (camada) camada.setAttribute('transform', 'translate(' + vista.x + ',' + vista.y + ') scale(' + vista.k + ')'); }
  function ajustar() {
    var r = svg.getBoundingClientRect();
    if (!r.width || !limites) return;
    var k = Math.min(r.width / limites.w, r.height / limites.h, 1.1);
    k = Math.max(k, 0.08);
    vista.k = k; vista.x = (r.width - limites.w * k) / 2; vista.y = Math.max(0, (r.height - limites.h * k) / 2);
    aplicar();
  }
  function zoomEm(f, cx, cy) {
    var r = svg.getBoundingClientRect();
    if (cx == null) { cx = r.width / 2; cy = r.height / 2; }
    var k = Math.min(3, Math.max(0.08, vista.k * f));
    vista.x = cx - (cx - vista.x) * (k / vista.k); vista.y = cy - (cy - vista.y) * (k / vista.k); vista.k = k;
    aplicar();
  }
  function centrarEm(id) {
    var a = posicoes[id] || posParentes[id]; if (!a) return;
    var r = svg.getBoundingClientRect();
    var painelAberto = !$('#painel').hidden && r.width > 640;
    var largUtil = painelAberto ? r.width - Math.min(420, r.width) : r.width;
    var altUtil = (!$('#painel').hidden && r.width <= 640) ? r.height * 0.38 : r.height;
    if (vista.k < 0.7) vista.k = 0.85;
    vista.x = largUtil / 2 - (a.x + LARG / 2) * vista.k;
    vista.y = altUtil / 2 - (a.y + ALT / 2) * vista.k;
    aplicar();
  }

  // Arrastar, roda do rato e pinça com dois dedos.
  var ponteiros = {}, arrasto = null, moveu = false;
  svg.addEventListener('pointerdown', function (e) {
    ponteiros[e.pointerId] = { x: e.clientX, y: e.clientY };
    moveu = false;
    arrasto = { x: e.clientX, y: e.clientY, vx: vista.x, vy: vista.y };
    svg.classList.add('agarrado');
  });
  window.addEventListener('pointermove', function (e) {
    if (!ponteiros[e.pointerId]) return;
    var ids = Object.keys(ponteiros);
    if (ids.length === 2) {
      var o = ponteiros[ids[0] == e.pointerId ? ids[1] : ids[0]];
      var antes = Math.hypot(ponteiros[e.pointerId].x - o.x, ponteiros[e.pointerId].y - o.y);
      var depois = Math.hypot(e.clientX - o.x, e.clientY - o.y);
      var r = svg.getBoundingClientRect();
      if (antes > 0) zoomEm(depois / antes, (e.clientX + o.x) / 2 - r.left, (e.clientY + o.y) / 2 - r.top);
      ponteiros[e.pointerId] = { x: e.clientX, y: e.clientY };
      moveu = true; arrasto = null;
      return;
    }
    ponteiros[e.pointerId] = { x: e.clientX, y: e.clientY };
    if (!arrasto) return;
    var dx = e.clientX - arrasto.x, dy = e.clientY - arrasto.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) moveu = true;
    if (moveu) { vista.x = arrasto.vx + dx; vista.y = arrasto.vy + dy; aplicar(); }
  });
  function soltar(e) {
    delete ponteiros[e.pointerId];
    if (!Object.keys(ponteiros).length) { arrasto = null; svg.classList.remove('agarrado'); }
  }
  window.addEventListener('pointerup', soltar);
  window.addEventListener('pointercancel', soltar);
  svg.addEventListener('wheel', function (e) {
    e.preventDefault();
    var r = svg.getBoundingClientRect();
    if (e.ctrlKey || e.metaKey) { zoomEm(Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top); return; }
    // Não deixa a árvore sair toda do ecrã: o topo e o fundo ficam sempre ao alcance.
    var alto = limites.h * vista.k;
    vista.y = Math.min(80, Math.max(r.height - alto - 80, vista.y - e.deltaY));
    vista.x -= e.deltaX;
    aplicar();
  }, { passive: false });
  svg.addEventListener('click', function (e) {
    if (moveu) return;
    var g = e.target.closest && e.target.closest('.no');
    if (g) ir('#/pessoa/' + g.getAttribute('data-id'));
    var gp = e.target.closest && e.target.closest('.no-parente');
    if (gp) ir('#/pessoa/' + gp.getAttribute('data-ancora') + '/' + gp.getAttribute('data-parente') + '/' + gp.getAttribute('data-membro'));
  });
  svg.addEventListener('keydown', function (e) {
    var g = e.target.closest && e.target.closest('.no');
    if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); ir('#/pessoa/' + g.getAttribute('data-id')); }
    var gp = e.target.closest && e.target.closest('.no-parente');
    if (gp && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); ir('#/pessoa/' + gp.getAttribute('data-ancora') + '/' + gp.getAttribute('data-parente') + '/' + gp.getAttribute('data-membro')); }
  });
  $$('[data-zoom]').forEach(function (b) {
    b.addEventListener('click', function () {
      var z = b.getAttribute('data-zoom');
      if (z === 'mais') zoomEm(1.25); else if (z === 'menos') zoomEm(0.8); else ajustar();
    });
  });
  window.addEventListener('resize', function () { if (!$('#vista-arvore').hidden) aplicar(); });

  // Procura de pessoas
  var dl = $('#lista-pessoas'), porNome = {};
  D.pessoas.forEach(function (p) {
    var rotuloP = p.nome + (p.anos ? ' (' + p.anos + ')' : '') + ' — ' + NOME_LADO[p.lado] + ', n.º ' + p.sosa;
    porNome[rotuloP] = p.id;
    var o = document.createElement('option'); o.value = rotuloP; dl.appendChild(o);
  });
  $('#procura-pessoa').addEventListener('change', function () {
    var id = porNome[this.value];
    if (id) { this.value = ''; ir('#/pessoa/' + id); }
  });

  // ---------------- Ficha da pessoa ----------------
  function fecharPainel() { $('#painel').hidden = true; }
  function botaoPessoa(id) {
    var p = pessoas[id];
    return '<button type="button" data-pessoa="' + id + '">' + esc(p.nome) + '</button>' + (p.anos ? ' <span class="chip">' + esc(p.anos) + '</span>' : '');
  }
  function miniDoc(d) {
    var im = d.imagens[0];
    return '<button type="button" class="mini-doc" data-doc="' + d.id + '"><img src="' + imagem(im.f, true) + '" alt="" loading="lazy">' +
      '<span><span class="t">' + esc(d.titulo) + '</span><br><span class="d">' + esc(d.data) + ' · ' + esc(d.local) + '</span> ' + (d.estado !== 'documentado' ? rotulo(d.estado) : '') + '</span></button>';
  }
  function abrirPainel(p) {
    var mapa = porLado[p.lado];
    var h = '<button type="button" class="fechar" aria-label="Fechar ficha">×</button>';
    h += '<h2>' + esc(p.nome) + '</h2>';
    if (p.aka) h += '<p class="aka">Também: ' + esc(p.aka) + '</p>';
    h += '<div class="meta">' + rotulo(p.estado) + '<span class="chip">Lado ' + NOME_LADO[p.lado] + '</span><span class="chip">N.º ' + p.sosa + '</span>' +
      (p.anos ? '<span class="chip">' + esc(p.anos) + '</span>' : '') + (p.lugar ? '<span class="chip">' + esc(p.lugar) + '</span>' : '') + '</div>';
    h += p.texto.map(paragrafo).join('');
    var fam = [];
    if (mapa[2 * p.sosa]) fam.push(['Pai', mapa[2 * p.sosa].id]);
    if (mapa[2 * p.sosa + 1]) fam.push(['Mãe', mapa[2 * p.sosa + 1].id]);
    if (p.sosa > 1) {
      var conj = mapa[p.sosa % 2 ? p.sosa - 1 : p.sosa + 1];
      if (conj) fam.push([p.sosa % 2 ? 'Marido' : 'Mulher', conj.id]);
      var filho = mapa[Math.floor(p.sosa / 2)];
      if (filho) fam.push(['Filho(a)', filho.id]);
    }
    if (fam.length) {
      h += '<h3>Família na linha direta</h3><ul class="familia">' + fam.map(function (f) {
        return '<li><span class="rel">' + f[0] + '</span><span>' + botaoPessoa(f[1]) + '</span></li>';
      }).join('') + '</ul>';
    }
    var par = parentesDe[p.id] || [];
    if (par.length) {
      h += '<h3>Irmãos e outros parentes</h3>' + par.map(function (r) {
        var ds = docsDeParente[r.id] || [];
        return '<div class="parente" id="parente-' + r.id + '"><strong>' + esc(r.nome) + '</strong><span class="rel">' + esc(r.relacao) + '</span> ' +
          (r.estado !== 'documentado' ? rotulo(r.estado) : '') + '<p>' + esc(r.texto) + '</p>' +
          (ds.length ? '<p>' + ds.map(function (d) { return '<button type="button" class="ligacao" data-doc="' + d.id + '">' + esc(d.titulo) + '</button>'; }).join(' · ') + '</p>' : '') + '</div>';
      }).join('');
    }
    var ds = (docsDe[p.id] || []).slice().sort(function (a, b) { return a.ano - b.ano; });
    h += '<h3>Documentos onde aparece (' + ds.length + ')</h3>' + (ds.length ? '<div class="lista-docs">' + ds.map(miniDoc).join('') + '</div>' : '<p class="aka">Ainda nenhum documento lido.</p>');
    var painel = $('#painel');
    painel.innerHTML = h; painel.hidden = false; painel.scrollTop = 0;
  }
  $('#painel').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('fechar')) { ir('#/arvore/' + estado.orient); return; }
    if (b.hasAttribute('data-pessoa')) ir('#/pessoa/' + b.getAttribute('data-pessoa'));
    if (b.hasAttribute('data-doc')) ir('#/doc/' + b.getAttribute('data-doc'));
  });

  // ---------------- Visor de documento ----------------
  var visor = $('#visor'), docAberto = null;
  function legendaDoc(d) {
    return d.titulo + ', ' + d.data + ', em ' + d.local + '. Assento no livro ' + d.cota + '.';
  }
  function linhaTranscricao(l) {
    var marg = /^(\[(Margem|Averbamento|Início|Nova|Página)|À margem|Averbamentos)/i.test(l);
    return '<p' + (marg ? ' class="marg"' : '') + '>' + esc(l) + '</p>';
  }
  function abrirVisor(d, idx) {
    docAberto = d;
    idx = Math.min(Math.max(0, idx), d.imagens.length - 1);
    var lista = D.documentos, i = lista.indexOf(d);
    var ant = lista[i - 1], seg = lista[i + 1];
    var im = d.imagens[idx];
    var h = '<div class="caixa-visor">';
    h += '<figure class="imagens" style="margin:0"><div class="imagem-grande"><img src="' + imagem(im.f) + '" alt="' + esc(im.legenda) + '"></div>' +
      '<figcaption><span>' + esc(im.legenda) + (d.imagens.length > 1 ? ' (' + (idx + 1) + ' de ' + d.imagens.length + ')' : '') + '</span>' +
      '<a href="' + imagem(im.f) + '" target="_blank" rel="noopener">Abrir imagem</a></figcaption>';
    if (d.imagens.length > 1) {
      h += '<div class="tiras">' + d.imagens.map(function (m, j) {
        return '<button type="button" data-img="' + j + '" aria-current="' + (j === idx) + '" title="' + esc(m.legenda) + '"><img src="' + imagem(m.f, true) + '" alt="' + esc(m.legenda) + '"></button>';
      }).join('') + '</div>';
    }
    h += '</figure><div class="texto-doc"><button type="button" class="fechar" aria-label="Fechar documento">×</button>';
    h += '<h2 id="visor-titulo">' + esc(d.titulo) + '</h2>';
    h += '<div class="meta">' + rotulo(d.estado) + '<span class="chip">' + esc(d.tipo) + '</span><span class="chip">' + esc(d.data) + '</span><span class="chip">' + esc(d.local) + '</span><span class="chip">Lado ' + NOME_LADO[d.lado] + '</span></div>';
    h += '<h3>Legenda</h3><p class="legenda-doc">' + esc(legendaDoc(d)) + '</p>';
    h += '<p class="cota">' + (d.link ? '<a href="' + esc(d.link) + '" target="_blank" rel="noopener">Abrir no DigitArq</a>' : 'Este livro não tem ligação direta no DigitArq; procure-o pela cota.') + '</p>';
    if (d.nota) h += '<p class="nota-doc">' + esc(d.nota) + '</p>';
    h += '<h3>Transcrição</h3><div class="transcricao">' + d.transcricao.map(linhaTranscricao).join('') + '</div>';
    if (d.duvidas) h += '<h3>Leituras com dúvida</h3><p class="duvidas">' + esc(d.duvidas) + '</p>';
    if (d.pessoas.length) h += '<h3>Pessoas da árvore neste documento</h3><div class="pessoas-doc">' + d.pessoas.map(function (id) {
      var p = pessoas[id]; return '<button type="button" data-pessoa="' + id + '">' + esc(p.nome) + ' · ' + p.sosa + '</button>';
    }).join('') + '</div>';
    h += '<div class="navega">' + (ant ? '<button type="button" class="botao" data-ir-doc="' + ant.id + '">← ' + ant.ano + '</button>' : '<span></span>') +
      (seg ? '<button type="button" class="botao" data-ir-doc="' + seg.id + '">' + seg.ano + ' →</button>' : '') + '</div>';
    h += '</div></div>';
    visor.innerHTML = h; visor.hidden = false;
    document.body.style.overflow = 'hidden';
    $('.fechar', visor).focus({ preventScroll: true });
  }
  function fecharVisor(semNavegar) {
    if (visor.hidden) return;
    visor.hidden = true; visor.innerHTML = ''; docAberto = null; document.body.style.overflow = '';
    if (!semNavegar) ir(vistaAnterior);
  }
  visor.addEventListener('click', function (e) {
    if (e.target === visor) { fecharVisor(); return; }
    var img = e.target.closest('.imagem-grande img');
    if (img) { img.parentNode.classList.toggle('ampliada'); return; }
    var b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('fechar')) fecharVisor();
    else if (b.hasAttribute('data-img')) ir('#/doc/' + docAberto.id + '/' + b.getAttribute('data-img'));
    else if (b.hasAttribute('data-ir-doc')) ir('#/doc/' + b.getAttribute('data-ir-doc'));
    else if (b.hasAttribute('data-pessoa')) ir('#/pessoa/' + b.getAttribute('data-pessoa'));
  });
  document.addEventListener('keydown', function (e) {
    if (visor.hidden) return;
    if (e.key === 'Escape') fecharVisor();
    var i = D.documentos.indexOf(docAberto);
    if (e.key === 'ArrowRight' && D.documentos[i + 1]) ir('#/doc/' + D.documentos[i + 1].id);
    if (e.key === 'ArrowLeft' && D.documentos[i - 1]) ir('#/doc/' + D.documentos[i - 1].id);
  });

  // ---------------- Documentos ----------------
  var filtro = { lado: '', tipo: '', texto: '' };
  function desenharDocs() {
    var q = filtro.texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    var lista = D.documentos.filter(function (d) {
      if (filtro.lado && d.lado.replace('avopaterno', 'paterno') !== filtro.lado) return false;
      if (filtro.tipo && d.tipo !== filtro.tipo) return false;
      if (!q) return true;
      var t = (d.titulo + ' ' + d.local + ' ' + d.data + ' ' + d.cota + ' ' + d.transcricao.join(' ')).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      return t.indexOf(q) >= 0;
    });
    $('#contagem-docs').textContent = lista.length + ' de ' + D.documentos.length + ' documentos, do mais antigo para o mais recente. Cada um tem a imagem, a legenda e a transcrição.';
    $('#grelha-docs').innerHTML = lista.map(function (d) {
      return '<button type="button" class="cartao-doc" data-doc="' + d.id + '"><img src="' + imagem(d.imagens[0].f, true) + '" alt="" loading="lazy">' +
        '<span class="corpo"><span class="t">' + esc(d.titulo) + '</span><span class="d">' + esc(d.data) + '</span><span class="d">' + esc(d.local) + ' · lado ' + NOME_LADO[d.lado] +
        ' · ' + d.imagens.length + (d.imagens.length > 1 ? ' imagens' : ' imagem') + '</span><span>' + rotulo(d.estado) + '</span></span></button>';
    }).join('') || '<p>Nenhum documento corresponde à procura.</p>';
    $$('[data-filtro-lado]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-filtro-lado') === filtro.lado); });
    $$('[data-filtro-tipo]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-filtro-tipo') === filtro.tipo); });
  }
  $('#grelha-docs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-doc]'); if (b) ir('#/doc/' + b.getAttribute('data-doc'));
  });
  $$('[data-filtro-lado]').forEach(function (b) { b.addEventListener('click', function () { filtro.lado = b.getAttribute('data-filtro-lado'); desenharDocs(); }); });
  $$('[data-filtro-tipo]').forEach(function (b) { b.addEventListener('click', function () { filtro.tipo = b.getAttribute('data-filtro-tipo'); desenharDocs(); }); });
  $('#procura-docs').addEventListener('input', function () { filtro.texto = this.value.trim(); desenharDocs(); });

  // ---------------- Pesquisa ----------------
  function tabela(cab, linhas) {
    return '<table><thead><tr>' + cab.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody>' +
      linhas.map(function (l) { return '<tr>' + l.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
  }
  function desenharPesquisa() {
    var el = $('#vista-pesquisa'); if (el.dataset.feito) return;
    var h = '<div><h2>Estado da pesquisa</h2><p>O que ainda falta encontrar, onde se procurou sem resultado e que livros foram lidos. Os números entre parênteses são os da árvore (numeração de Sosa).</p></div>';
    ['materno', 'paterno'].forEach(function (lado) {
      var P = D.pesquisa[lado];
      h += '<div><h2>Lado ' + lado + '</h2><h3>O que falta</h3><ul>' + P.falta.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>';
      h += '<h3>Procuras feitas</h3>' + tabela(['O que se procurou', 'Onde', 'Resultado'], P.procuras.map(function (r) { return r.map(esc); }));
      if (P.armadilhas) h += '<h3>Armadilhas de nomes iguais</h3><ul>' + P.armadilhas.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>';
      h += '<h3>Livros</h3>' + tabela(['Freguesia', 'Livro', 'DigitArq'], P.livros.map(function (r) {
        return [esc(r[0]), esc(r[1]), r[2] ? '<a href="https://digitarq.arquivos.pt/details?id=' + esc(r[2]) + '" target="_blank" rel="noopener">abrir</a>' : '—'];
      })) + '</div>';
    });
    el.innerHTML = h; el.dataset.feito = '1';
  }

  // ---------------- Sobre ----------------
  function desenharSobre() {
    var el = $('#vista-sobre'); if (el.dataset.feito) return;
    var nPes = D.pessoas.length;
    var vistas = {}; D.documentos.forEach(function (d) { d.imagens.forEach(function (m) { vistas[m.f] = 1; }); }); var nImg = Object.keys(vistas).length;
    var h = '<div><h2>Sobre este documento</h2>' +
      '<p>Reúne a pesquisa genealógica dos dois lados da família: ' + nPes + ' pessoas, ' + D.parentes.length + ' grupos de irmãos e parentes e ' + D.documentos.length +
      ' documentos paroquiais, com ' + nImg + ' imagens. Cada documento tem a imagem como evidência, uma legenda e a transcrição em texto. Atualizado a ' + esc(D.atualizado) + '.</p>' +
      '<h3>Como ler a árvore</h3><p>Cada pessoa tem um número (numeração de Sosa): o pai de uma pessoa com o número n tem o número 2n e a mãe 2n+1. No lado materno o número 1 é a avó materna, Bebiana Adosinda; no lado paterno da avó o número 1 é a avó paterna, Isabel Maria Alves, e no lado paterno do avô o número 1 é o avô paterno, António Leandro de Figueiredo.</p>' +
      '<p>A árvore abre da esquerda para a direita, com os avós à esquerda e o lado materno por cima dos paternos. O botão «Vertical» mostra-a de baixo para cima, com os lados lado a lado.</p>' +
      '<h3>Rótulos</h3><dl>' + ESTADOS.map(function (e) { return '<dt>' + rotulo(e[0]) + '</dt><dd>' + esc(e[2]) + '</dd>'; }).join('') +
      '<dt>' + rotulo('bloqueado') + '</dt><dd>a fonte existe mas não está acessível em linha</dd></dl>' +
      '<p>Só entram dados de assentos lidos. Quando um assento não diz tudo, a ligação fica como provável ou hipótese e o texto explica porquê.</p>' +
      '<h3>Pessoas vivas</h3><p>As pessoas vivas também aparecem. O que se sabe delas vem da família e está marcado como informação, porque os registos civis com menos de 100 anos não estão em linha. Nas transcrições não se copiaram os nomes de alguns párocos e funcionários do registo civil. Não há causas de morte.</p>' +
      '<h3>Imagens e reprodução</h3><p>As imagens são reproduções de livros paroquiais guardados no Arquivo Nacional da Torre do Tombo e nos Arquivos Distritais do Porto, de Faro e de Viseu, consultados no DigitArq (digitarq.arquivos.pt). A reutilização está sujeita às condições desses arquivos (Despacho n.º 6852/2015). Cada documento indica o livro e, quando existe, a ligação para o abrir no DigitArq.</p>' +
      '<h3>Correções</h3><p>Se encontrar um erro de leitura ou de ligação, ou se alguma pessoa aqui referida preferir não aparecer, diga-o a quem lhe enviou esta página para ser corrigido.</p></div>';
    el.innerHTML = h; el.dataset.feito = '1';
  }

  $('#legenda-estados').innerHTML = ESTADOS.map(function (e) { return '<li><i style="background:' + COR[e[1]] + '"></i>' + e[0] + '</li>'; }).join('') +
    '<li><i class="parente-amostra"></i>irmãos e outros parentes</li>';
  rota();
})();
