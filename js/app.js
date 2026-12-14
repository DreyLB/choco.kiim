/* =====================================================================
 * Choco.Kiim — lógica da loja (sem banco de dados).
 * Os dados vêm de js/config.js. Normalmente você não precisa mexer aqui.
 * ===================================================================== */
(function () {
  'use strict';

  const CFG = window.CONFIG;
  const CHAVE_CARRINHO = 'chocokiim:carrinho';
  const CHAVE_TEMA = 'chocokiim:tema';

  const $ = (sel) => document.querySelector(sel);

  const moeda = new Intl.NumberFormat(CFG.loja.locale, { style: 'currency', currency: CFG.loja.moeda });
  const formatar = (valor) => moeda.format(valor);

  /** Remove acentos e caixa para busca parcial ("maracuja" acha "Maracujá"). */
  const normalizar = (txt) => String(txt).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

  const produtoPorId = new Map(CFG.produtos.map((p) => [p.id, p]));
  const chocolatesDe = (p) => p.chocolates || CFG.chocolates;
  const saboresDe = (p) => p.sabores || CFG.sabores;

  /** Pacotes do produto normalizados para [{ qtd, preco }] — ou null se vende por unidade. */
  const pacotesDe = (p) => (p.pacotes && p.pacotes.length)
    ? p.pacotes.map((pk) => (typeof pk === 'number'
      ? { qtd: pk, preco: pk * p.preco }
      : { qtd: pk.qtd, preco: pk.preco ?? pk.qtd * p.preco }))
    : null;
  const pacoteDe = (p, qtd) => (pacotesDe(p) || []).find((pk) => pk.qtd === qtd) || null;
  const precoExibido = (p) => {
    const pk = pacotesDe(p);
    return pk ? `a partir de ${formatar(Math.min(...pk.map((x) => x.preco)))}` : formatar(p.preco);
  };
  const nomeComPacote = (p, pacote) => (pacote ? `${p.nome} (caixa com ${pacote})` : p.nome);

  /** Cria elemento com atributos/filhos — evita innerHTML com dados do config. */
  function el(tag, attrs = {}, ...filhos) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    }
    for (const f of filhos.flat()) if (f != null) n.append(f);
    return n;
  }

  /** Imagem com fallback visual caso o arquivo ainda não exista. */
  function imagem(src, alt, fallback) {
    const img = el('img', { src, alt, loading: 'lazy' });
    img.addEventListener('error', () => img.replaceWith(fallback()), { once: true });
    return img;
  }
  const placeholderProduto = () => el('div', { class: 'placeholder-foto', 'aria-hidden': 'true' }, '🍫');

  /* ------------------------------------------------------------------
   * Identidade
   * ------------------------------------------------------------------ */
  function iniciarMarca() {
    document.title = `${CFG.loja.nome} — ${CFG.loja.slogan}`;
    $('#nome-loja').textContent = CFG.loja.nome;
    $('#nome-rodape').textContent = CFG.loja.nome;
    $('#slogan').textContent = CFG.loja.slogan;
    $('#ano').textContent = new Date().getFullYear();
    const logo = $('#logo');
    logo.alt = CFG.loja.nome;
    logo.addEventListener('error', () => { logo.hidden = true; }, { once: true });
    // Com logo carregada, o nome em texto vira redundante.
    logo.addEventListener('load', () => { $('#nome-loja').hidden = true; }, { once: true });
    logo.src = CFG.loja.logo;
  }

  /* ------------------------------------------------------------------
   * Tema claro / escuro
   * ------------------------------------------------------------------ */
  function iniciarTema() {
    const raiz = document.documentElement;
    const rotulo = $('#btn-tema-texto');
    const atualizar = () => {
      const escuro = raiz.dataset.tema === 'escuro';
      rotulo.textContent = escuro ? 'Claro' : 'Escuro';
      $('#btn-tema').setAttribute('aria-pressed', String(escuro));
    };
    $('#btn-tema').addEventListener('click', () => {
      raiz.dataset.tema = raiz.dataset.tema === 'escuro' ? 'claro' : 'escuro';
      try { localStorage.setItem(CHAVE_TEMA, raiz.dataset.tema); } catch (e) { /* sem storage */ }
      atualizar();
    });
    atualizar();
  }

  /* ------------------------------------------------------------------
   * Carrossel
   * ------------------------------------------------------------------ */
  function iniciarCarrossel() {
    const raiz = $('#carrossel');
    const trilha = $('#carrossel-trilha');
    const pontos = $('#carrossel-pontos');
    const imagens = CFG.carrossel.imagens;
    let atual = 0;
    let timer = null;

    const slideVazio = (src) => () =>
      el('div', { class: 'carrossel__slide--vazio carrossel__slide' }, `Coloque a foto em ${src}`);

    imagens.forEach((img, i) => {
      const slide = el('div', { class: 'carrossel__slide', 'aria-roledescription': 'slide', 'aria-label': `${i + 1} de ${imagens.length}` });
      const foto = imagem(img.src, img.alt || '', slideVazio(img.src));
      foto.loading = i === 0 ? 'eager' : 'lazy';
      slide.append(foto);
      trilha.append(slide);
      pontos.append(el('button', {
        type: 'button', class: 'carrossel__ponto', 'aria-label': `Ir para imagem ${i + 1}`,
        onclick: (ev) => { ev.stopPropagation(); ir(i); reiniciar(); },
      }));
    });

    function ir(i) {
      if (!imagens.length) return;
      atual = (i + imagens.length) % imagens.length;
      trilha.style.transform = `translateX(-${atual * 100}%)`;
      [...pontos.children].forEach((p, idx) => p.classList.toggle('ativo', idx === atual));
    }
    function reiniciar() {
      clearInterval(timer);
      if (imagens.length > 1) timer = setInterval(() => ir(atual + 1), CFG.carrossel.intervaloMs);
    }

    // Clicar no carrossel leva ao catálogo.
    raiz.addEventListener('click', () => $('#catalogo').scrollIntoView({ behavior: 'smooth' }));

    // Economiza processamento quando a aba não está visível.
    document.addEventListener('visibilitychange', () => (document.hidden ? clearInterval(timer) : reiniciar()));

    ir(0);
    reiniciar();
  }

  /* ------------------------------------------------------------------
   * Catálogo + busca
   * ------------------------------------------------------------------ */
  function renderizarCatalogo() {
    const grade = $('#grade-produtos');
    grade.replaceChildren(...CFG.produtos.map((p) =>
      el('button', { type: 'button', class: 'produto', 'data-id': p.id, onclick: () => abrirModal(p) },
        // Só elementos "inline" dentro do <button> (HTML válido); o CSS cuida do layout.
        el('span', { class: 'produto__midia' }, imagem(p.foto, p.nome, () => el('span', { class: 'placeholder-foto', 'aria-hidden': 'true' }, '🍫'))),
        el('span', { class: 'produto__info' },
          el('strong', { class: 'produto__nome' }, p.nome),
          el('span', { class: 'produto__desc' }, p.descricao || ''),
          el('span', { class: 'produto__rodape' },
            el('span', { class: 'produto__preco' },
              pacotesDe(p) && el('small', {}, 'a partir de '),
              pacotesDe(p) ? formatar(Math.min(...pacotesDe(p).map((x) => x.preco))) : formatar(p.preco)),
            el('span', { class: 'produto__acao' }, 'Escolher'),
          ),
        ),
      ),
    ));
  }

  function iniciarBusca() {
    const campo = $('#busca');
    const info = $('#busca-info');
    // Texto pesquisável de cada produto: nome, descrição e opções disponíveis.
    const indice = new Map(CFG.produtos.map((p) => [
      p.id,
      normalizar([p.nome, p.descricao, ...chocolatesDe(p), ...saboresDe(p)].join(' ')),
    ]));

    const filtrar = () => {
      // Cada palavra digitada precisa aparecer (completa ou parcial).
      const termos = normalizar(campo.value).split(/\s+/).filter(Boolean);
      let visiveis = 0;
      document.querySelectorAll('.produto').forEach((card) => {
        const ok = termos.every((t) => indice.get(card.dataset.id).includes(t));
        card.hidden = !ok;
        if (ok) visiveis++;
      });
      $('#sem-resultados').hidden = visiveis > 0;
      info.textContent = termos.length ? `${visiveis} de ${CFG.produtos.length} produtos` : '';
    };
    campo.addEventListener('input', filtrar);
  }

  /* ------------------------------------------------------------------
   * Modal de opções
   * ------------------------------------------------------------------ */
  const modal = $('#modal');
  let produtoAberto = null;
  let qtdModal = 1;

  function grupoChips(container, nome, opcoes) {
    container.replaceChildren(...opcoes.map((op) =>
      el('label', { class: 'chip' },
        el('input', { type: 'radio', name: nome, value: op, required: true }),
        el('span', {}, op),
      ),
    ));
  }

  function abrirModal(p) {
    produtoAberto = p;
    qtdModal = 1;
    $('#qtd-valor').textContent = '1';
    $('#modal-erro').hidden = true;
    $('#modal-titulo').textContent = p.nome;
    $('#modal-preco').textContent = precoExibido(p);
    $('#modal-midia').replaceChildren(imagem(p.foto, p.nome, placeholderProduto));
    const pacotes = pacotesDe(p);
    $('#grupo-pacote').hidden = !pacotes;
    $('#qtd-rotulo').textContent = pacotes ? 'Quantas caixas?' : 'Quantidade';
    $('#opcoes-pacote').replaceChildren(...(pacotes || []).map((pk) =>
      el('label', { class: 'chip' },
        el('input', { type: 'radio', name: 'pacote', value: String(pk.qtd) }),
        el('span', {}, `${pk.qtd} unidades`, el('small', {}, formatar(pk.preco))),
      ),
    ));
    grupoChips($('#opcoes-chocolate'), 'chocolate', chocolatesDe(p));
    grupoChips($('#opcoes-sabor'), 'sabor', saboresDe(p));
    modal.showModal();
  }

  function iniciarModal() {
    const form = $('#form-opcoes');
    const fechar = () => modal.close();
    $('#btn-fechar-modal').addEventListener('click', fechar);
    // Clique fora do conteúdo fecha.
    modal.addEventListener('click', (e) => { if (e.target === modal) fechar(); });

    const mudarQtd = (d) => {
      qtdModal = Math.max(1, Math.min(99, qtdModal + d));
      $('#qtd-valor').textContent = qtdModal;
    };
    $('#qtd-menos').addEventListener('click', () => mudarQtd(-1));
    $('#qtd-mais').addEventListener('click', () => mudarQtd(1));

    form.addEventListener('change', (e) => {
      $('#modal-erro').hidden = true;
      // Ao escolher a caixa, mostra o preço dela.
      if (e.target.name === 'pacote') {
        $('#modal-preco').textContent = formatar(pacoteDe(produtoAberto, Number(e.target.value)).preco);
      }
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const marcado = (nome) => form.querySelector(`input[name="${nome}"]:checked`)?.value || '';
      const chocolate = marcado('chocolate');
      const sabor = marcado('sabor');
      const temPacote = !!pacotesDe(produtoAberto);
      const pacote = temPacote ? Number(marcado('pacote')) || null : null;
      const faltando = [
        temPacote && !pacote && 'a caixa',
        !chocolate && 'o chocolate',
        !sabor && 'o recheio',
      ].filter(Boolean);
      if (faltando.length) {
        const erro = $('#modal-erro');
        const lista = faltando.length > 1
          ? `${faltando.slice(0, -1).join(', ')} e ${faltando.at(-1)}`
          : faltando[0];
        erro.textContent = `Escolha ${lista} para continuar.`;
        erro.hidden = false;
        return;
      }
      carrinho.adicionar(produtoAberto.id, chocolate, sabor, qtdModal, pacote);
      fechar();
      avisar(`${qtdModal}× ${nomeComPacote(produtoAberto, pacote)} adicionado ao carrinho`);
    });
  }

  /* ------------------------------------------------------------------
   * Carrinho (persistido no localStorage)
   * Cada item: { id, chocolate, sabor, qtd, pacote? }. `qtd` é o número de
   * unidades — ou de caixas, quando há `pacote`. O preço é sempre lido do
   * config, então alterar um preço reflete no carrinho já salvo.
   * ------------------------------------------------------------------ */
  const carrinho = {
    itens: [],

    carregar() {
      try {
        const salvo = JSON.parse(localStorage.getItem(CHAVE_CARRINHO) || '[]');
        // Descarta itens de produtos que saíram do catálogo ou cuja caixa mudou.
        const valido = (i) => {
          const p = produtoPorId.get(i?.id);
          if (!p || !(i.qtd > 0)) return false;
          return pacotesDe(p) ? !!pacoteDe(p, i.pacote) : !i.pacote;
        };
        this.itens = Array.isArray(salvo) ? salvo.filter(valido) : [];
      } catch (e) { this.itens = []; }
    },
    salvar() {
      try { localStorage.setItem(CHAVE_CARRINHO, JSON.stringify(this.itens)); } catch (e) { /* sem storage */ }
      renderizarCarrinho();
    },
    adicionar(id, chocolate, sabor, qtd, pacote = null) {
      const existente = this.itens.find((i) =>
        i.id === id && i.chocolate === chocolate && i.sabor === sabor && (i.pacote || null) === pacote);
      if (existente) existente.qtd = Math.min(99, existente.qtd + qtd);
      else this.itens.push(pacote ? { id, chocolate, sabor, qtd, pacote } : { id, chocolate, sabor, qtd });
      this.salvar();
    },
    alterar(indice, delta) {
      const item = this.itens[indice];
      item.qtd = Math.min(99, item.qtd + delta);
      if (item.qtd <= 0) this.itens.splice(indice, 1);
      this.salvar();
    },
    remover(indice) { this.itens.splice(indice, 1); this.salvar(); },
    limpar() { this.itens = []; this.salvar(); },
    precoUnit: (item) => {
      const p = produtoPorId.get(item.id);
      return item.pacote ? pacoteDe(p, item.pacote).preco : p.preco;
    },
    total() { return this.itens.reduce((s, i) => s + this.precoUnit(i) * i.qtd, 0); },
    quantidade() { return this.itens.reduce((s, i) => s + i.qtd, 0); }, // itens/caixas no contador
  };

  function renderizarCarrinho() {
    const lista = $('#carrinho-lista');
    const vazio = carrinho.itens.length === 0;

    lista.replaceChildren(...carrinho.itens.map((item, idx) => {
      const p = produtoPorId.get(item.id);
      const unit = carrinho.precoUnit(item);
      return el('li', { class: 'item' },
        el('div', {},
          el('p', { class: 'item__nome' }, nomeComPacote(p, item.pacote)),
          el('p', { class: 'item__opcoes' }, `${item.chocolate} · ${item.sabor}`),
          el('span', { class: 'item__unit' }, `${formatar(unit)} ${item.pacote ? 'por caixa' : 'cada'}`),
        ),
        el('span', { class: 'item__subtotal' }, formatar(unit * item.qtd)),
        el('div', { class: 'item__controles' },
          el('div', { class: 'qtd qtd--mini' },
            el('button', { type: 'button', class: 'qtd__btn', 'aria-label': 'Diminuir', onclick: () => carrinho.alterar(idx, -1) }, '−'),
            el('output', {}, String(item.qtd)),
            el('button', { type: 'button', class: 'qtd__btn', 'aria-label': 'Aumentar', onclick: () => carrinho.alterar(idx, 1) }, '+'),
          ),
          el('button', { type: 'button', class: 'btn-remover', onclick: () => carrinho.remover(idx) }, 'Remover'),
        ),
      );
    }));

    $('#carrinho-vazio').hidden = !vazio;
    $('#btn-limpar').hidden = vazio;
    $('#btn-comprar').disabled = vazio;
    $('#carrinho-total').textContent = formatar(carrinho.total());
    const qtd = carrinho.quantidade();
    const contador = $('#contador-carrinho');
    contador.textContent = qtd;
    contador.hidden = qtd === 0;
  }

  /* ------------------------------------------------------------------
   * WhatsApp (link oficial wa.me da Meta)
   * ------------------------------------------------------------------ */
  function montarMensagem() {
    const linhas = carrinho.itens.map((item) => {
      const p = produtoPorId.get(item.id);
      const unit = carrinho.precoUnit(item);
      return `• ${item.qtd}x ${nomeComPacote(p, item.pacote)} — ${item.chocolate}, recheio ${item.sabor}\n` +
             `   ${formatar(unit)} ${item.pacote ? 'por caixa' : 'cada'} = ${formatar(unit * item.qtd)}`;
    });
    return [
      'Olá! Gostaria de fazer um pedido.',
      '',
      ...linhas,
      '',
      `*Total do pedido: ${formatar(carrinho.total())}*`,
    ].join('\n');
  }

  function iniciarCompra() {
    $('#btn-comprar').addEventListener('click', () => {
      if (!carrinho.itens.length) return;
      const numero = String(CFG.loja.whatsapp).replace(/\D/g, '');
      const url = `https://wa.me/${numero}?text=${encodeURIComponent(montarMensagem())}`;
      window.open(url, '_blank', 'noopener');
    });

    // Botão "esvaziar" pede confirmação com um segundo clique.
    const limpar = $('#btn-limpar');
    let confirmando = null;
    limpar.addEventListener('click', () => {
      if (confirmando) {
        clearTimeout(confirmando); confirmando = null;
        limpar.textContent = 'Esvaziar carrinho';
        carrinho.limpar();
        return;
      }
      limpar.textContent = 'Clique de novo para confirmar';
      confirmando = setTimeout(() => { confirmando = null; limpar.textContent = 'Esvaziar carrinho'; }, 3000);
    });
  }

  /* ------------------------------------------------------------------
   * Gaveta do carrinho (telas menores)
   * ------------------------------------------------------------------ */
  function iniciarGaveta() {
    const painel = $('#carrinho');
    const fundo = $('#fundo-escuro');
    const abrir = () => { painel.classList.add('aberto'); fundo.hidden = false; };
    const fechar = () => { painel.classList.remove('aberto'); fundo.hidden = true; };
    $('#btn-abrir-carrinho').addEventListener('click', abrir);
    $('#btn-fechar-carrinho').addEventListener('click', fechar);
    fundo.addEventListener('click', fechar);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fechar(); });
  }

  /* ------------------------------------------------------------------
   * Aviso rápido (toast)
   * ------------------------------------------------------------------ */
  let timerAviso;
  function avisar(msg) {
    const a = $('#aviso');
    a.textContent = msg;
    a.classList.add('visivel');
    clearTimeout(timerAviso);
    timerAviso = setTimeout(() => a.classList.remove('visivel'), 2200);
  }

  /* ------------------------------------------------------------------
   * Inicialização
   * ------------------------------------------------------------------ */
  iniciarMarca();
  iniciarTema();
  iniciarCarrossel();
  renderizarCatalogo();
  iniciarBusca();
  iniciarModal();
  iniciarGaveta();
  iniciarCompra();
  carrinho.carregar();
  renderizarCarrinho();

  // Sincroniza o carrinho entre abas abertas do site.
  window.addEventListener('storage', (e) => {
    if (e.key === CHAVE_CARRINHO) { carrinho.carregar(); renderizarCarrinho(); }
  });
})();
