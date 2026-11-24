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

filtrar();
