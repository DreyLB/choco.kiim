/* =====================================================================
 * CONFIGURAÇÃO DA LOJA — edite apenas este arquivo no dia a dia.
 * ---------------------------------------------------------------------
 * - WhatsApp: número com DDI + DDD, só dígitos (ex.: 5511999998888).
 * - Carrossel: coloque as fotos em assets/img/carrossel/ e liste aqui.
 * - Produtos: coloque as fotos em assets/img/produtos/ e liste aqui.
 *   Preço em número, com ponto decimal (ex.: 12.5 = R$ 12,50).
 * ===================================================================== */
window.CONFIG = {
   loja: {
      nome: "Choco.Kiim",
      slogan: "Barras de chocolate recheadas, feitas à mão",
      whatsapp: "+55 21 99251-5294", // <-- coloque aqui o número profissional
      logo: "assets/img/logo/logo.png",
      locale: "pt-BR",
      moeda: "BRL",
   },

   carrossel: {
      intervaloMs: 2500,
      imagens: [
         {
            src: "assets/img/carrossel/Festive Christmas Chocolate Bar Display_Original.jpg",
            alt: "Barra de chocolate recheada",
         },
         {
            src: "assets/img/carrossel/Barras de Chocolate Branco Natalinas_Original.jpg",
            alt: "Barra cortada mostrando o recheio",
         },
         {
            src: "assets/img/carrossel/Festive Choco Kiim White Chocolates_Original.jpg",
            alt: "Trufas sortidas",
         },
         {
            src: "assets/img/carrossel/Festive Chocolate Christmas Tree_Original.jpg",
            alt: "Árvore de Natal de chocolate",
         },
      ],
   },

   // Opções obrigatórias que o cliente escolhe ao adicionar um item.
   chocolates: ["Chocolate preto", "Chocolate branco"],
   sabores: ["Nutella", "Ovomaltine", "Maracujá", "Ninho", "Oreo", "Brownie"],

   // Catálogo. `id` precisa ser único (é usado no carrinho salvo).
   // Opcional por produto: `chocolates: [...]` e/ou `sabores: [...]`
   // para restringir as opções daquele item específico.
   //
   // Opcional: `pacotes` — vende só em quantidades fixas (ex.: caixas).
   //   pacotes: [2, 4]                 -> preço = quantidade × preco
   //   pacotes: [{ qtd: 4, preco: 15 }] -> preço fechado para a caixa
   // O cliente escolhe a caixa (obrigatório) e pode pedir várias caixas.
   produtos: [
      {
         id: "barra-pequena",
         nome: "Barra Pequena",
         descricao:
            "Barrinha recheada, perfeita para presentear ou matar a vontade.",
         preco: 10.0,
         foto: "assets/img/produtos/barra-pequena.jpg",
      },
      {
         id: "barra-grande",
         nome: "Barra Grande",
         descricao: "Barra generosa, com muito recheio em cada pedaço.",
         preco: 25.0,
         foto: "assets/img/produtos/barra-grande.jpg",
      },
      {
         id: "barra-arvore-natal",
         nome: "Barra Árvore de Natal",
         descricao: "Barra recheada em formato de árvore de Natal.",
         preco: 16.0,
         foto: "assets/img/produtos/barra-arvore-natal.jpg",
      },
      {
         id: "trufa-redonda",
         nome: "Trufa Redonda",
         descricao: "Trufa clássica, casquinha fina e recheio cremoso.",
         preco: 4.0, // preço por unidade
         pacotes: [2, 4],
         foto: "assets/img/produtos/trufa-redonda.jpg",
      },
      {
         id: "trufa-quadrada",
         nome: "Trufa Quadrada",
         descricao: "Trufa em formato quadrado, recheio na medida certa.",
         preco: 4.0, // preço por unidade
         pacotes: [2, 4],
         foto: "assets/img/produtos/trufa-quadrada.jpg",
      },
   ],
};
