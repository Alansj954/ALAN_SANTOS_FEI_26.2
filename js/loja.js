import {
  $,
  iniciar,
  ler,
  salvar,
  moeda,
  aviso,
  usuario,
  exigir,
  chaveCarrinho,
  badge,
  id,
  seguro,
} from "./base.js";
import { produtos } from "../data/produtos.js";
import { catalogo, estoque } from "./catalogo.js";
await iniciar();
const grade = $("#grade-produtos");
grade.insertAdjacentHTML(
  "beforebegin",
  '<div class="filtros-js"><label>Categoria <select id="categoria"><option value="">Todas</option><option>praias</option><option>cultura</option><option>natureza</option></select></label><label>Preço mínimo <input id="minimo" type="number" min="0"></label><label>Preço máximo <input id="maximo" type="number" min="0"></label><label>Ordenar <select id="ordem"><option value="">Original</option><option value="menor">Menor preço</option><option value="maior">Maior preço</option><option value="nome">Nome</option></select></label></div>',
);
const busca = $("header input[type=search]");
busca.value = new URLSearchParams(location.search).get("busca") || "";
function normal(s) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}
function filtrar() {
  let lista = produtos.filter(
    (p) =>
      normal(p.nome + " " + p.descricao + " " + p.categoria).includes(normal(busca.value)) &&
      (!$("#categoria").value || normal(p.categoria) === normal($("#categoria").value)) &&
      (!$("#minimo").value || p.preco >= Number($("#minimo").value)) &&
      (!$("#maximo").value || p.preco <= Number($("#maximo").value)),
  );
  const o = $("#ordem").value;
  if (o === "nome") lista.sort((a, b) => a.nome.localeCompare(b.nome));
  if (o === "menor") lista.sort((a, b) => a.preco - b.preco);
  if (o === "maior") lista.sort((a, b) => b.preco - a.preco);
  catalogo(grade, lista);
  $("#nenhum-produto").hidden = lista.length > 0;
}
let timer;
busca.oninput = () => {
  clearTimeout(timer);
  timer = setTimeout(filtrar, 250);
};
busca.nextElementSibling.onclick = filtrar;
$("#categoria").onchange = filtrar;
$("#ordem").onchange = filtrar;
$("#minimo").oninput = filtrar;
$("#maximo").oninput = filtrar;
const itens = () =>
  ler(chaveCarrinho()).map((i) => ({
    ...produtos.find((p) => p.id === i.id),
    qtd: i.qtd,
  }));
function carrinho() {
  const tbody = $("#itens-carrinho");
  tbody.innerHTML = "";
  for (const i of itens()) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${i.nome}</td><td><button data-d="-1">−</button> ${i.qtd} <button data-d="1">+</button></td><td>${moeda(i.preco)}</td><td>${moeda(i.preco * i.qtd)}</td><td><button data-d="0">Remover</button></td>`;
    for (const b of tr.querySelectorAll("button"))
      b.onclick = () => {
        let c = ler(chaveCarrinho());
        const x = c.find((x) => x.id === i.id);
        const d = Number(b.dataset.d);
        if (d === 1 && x.qtd >= estoque(i)) return aviso("Limite de estoque.");
        x.qtd = d === 0 ? 0 : x.qtd + d;
        salvar(
          chaveCarrinho(),
          c.filter((x) => x.qtd > 0),
        );
        carrinho();
      };
    tbody.append(tr);
  }
  $("#total-carrinho").textContent = moeda(itens().reduce((s, i) => s + i.preco * i.qtd, 0));
  $("#finalizar-compra").disabled = !itens().length;
  badge();
}
document.addEventListener("carrinho", carrinho);
carrinho();

filtrar();
