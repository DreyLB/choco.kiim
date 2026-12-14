# Choco.Kiim — site da loja

Loja de barras de chocolate recheadas. Sem banco de dados: o carrinho fica salvo
no navegador do cliente (`localStorage`) e o pedido é finalizado no WhatsApp
pelo link oficial `wa.me` da Meta.

## Rodar

```bash
npm start        # http://localhost:3000
npm run dev      # reinicia o servidor ao editar server.js
```

Não há dependências para instalar. Também dá para abrir o `index.html` direto no navegador.

## O que editar no dia a dia

| O quê | Onde |
|---|---|
| Número do WhatsApp, nome, slogan | `js/config.js` → `loja` |
| Produtos (nome, preço, foto, descrição) | `js/config.js` → `produtos` |
| Tipos de chocolate e sabores de recheio | `js/config.js` → `chocolates` / `sabores` |
| Fotos e velocidade do carrossel | `js/config.js` → `carrossel` + fotos em `assets/img/carrossel/` |
| Fotos dos produtos | `assets/img/produtos/` |
| Logo | `assets/img/logo/logo.png` |
| Cores (modo claro e escuro) | `css/styles.css`, bloco **PALETA** no topo |

### Adicionar um produto

```js
{
  id: 'barra-media',            // único, sem espaços
  nome: 'Barra Média',
  descricao: 'Texto curto.',
  preco: 18.9,                  // R$ 18,90
  foto: 'assets/img/produtos/barra-media.jpg',
  // opcional: limitar opções só deste produto
  // sabores: ['Nutella', 'Ninho'],
},
```

## Estrutura

```
index.html            página
css/styles.css        estilos + paleta
js/config.js          catálogo e configurações (editar aqui)
js/app.js             lógica: carrossel, busca, carrinho, WhatsApp
assets/img/           logo, carrossel e produtos
server.js             servidor estático (Node 24)
```
