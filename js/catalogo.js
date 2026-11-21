import { produtos } from "../data/produtos.js";
import {
  $,
  ler,
  salvar,
  moeda,
  aviso,
  modal,
  chaveCarrinho,
  badge,
} from "./base.js";
export function estoque(p) {
  return ler("estoque", {})[p.id] ?? p.estoque;
}
export function adicionar(p, q = 1) {
  const c = ler(chaveCarrinho());
  let i = c.find((i) => i.id === p.id);
  if (!Number.isInteger(q) || q < 1 || (i?.qtd || 0) + q > estoque(p))
    return aviso("Quantidade indisponível.");
  if (i) i.qtd += q;
  else c.push({ id: p.id, qtd: q });
  salvar(chaveCarrinho(), c);
  badge();
  aviso("Produto adicionado.");
  document.dispatchEvent(new Event("carrinho"));
}
export function catalogo(alvo, lista = produtos, inicio = false) {
  alvo.innerHTML = "";
  for (const p of lista) {
    const a = document.createElement(inicio ? "div" : "article");
    a.className = inicio ? "tabela" : "produto";
    a.innerHTML = inicio
      ? `<h2>${p.nome}</h2><img src="${p.imagem}" alt="${p.nome}"><p class="preco">${moeda(p.preco)}</p><button class="btn-carrinho">Adicionar ao carrinho</button> <button class="detalhes">Detalhes</button>`
      : `<img src="${p.imagem}" alt="${p.nome}"><div class="conteudo-produto"><h2>${p.nome}</h2><div>${p.descricao}</div><div class="preco-loja">${moeda(p.preco)}</div><button class="${inicio ? "btn-carrinho" : "adicionar-carrinho"}">Adicionar ao carrinho</button> <button class="detalhes">Detalhes</button></div>`;
    a.querySelector("button").onclick = () => adicionar(p);
    a.querySelector(".detalhes").onclick = () => {
      const d = modal(
        p.nome,
        `<img class="foto-modal" src="${p.imagem}" alt="${p.nome}"><p>${p.descricao}</p><p>Estoque: ${estoque(p)}</p><label>Quantidade <input type="number" min="1" max="${estoque(p)}" value="1"></label><button class="adicionar">Adicionar</button>`,
      );
      d.querySelector(".adicionar").onclick = () =>
        adicionar(p, Number(d.querySelector("input").value));
    };
    alvo.append(a);
  }
}
