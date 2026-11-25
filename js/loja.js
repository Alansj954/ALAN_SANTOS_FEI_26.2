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
const cupons = {
  GUIA10: { min: 100, tipo: "percentual", valor: 10 },
  BRE20: { min: 200, tipo: "fixo", valor: 20 },
  FRETEGRATIS: { min: 150, tipo: "frete", valor: 0 },
};
let cupom = "",
  cep = "";
const itens = () =>
  ler(chaveCarrinho()).map((i) => ({
    ...produtos.find((p) => p.id === i.id),
    qtd: i.qtd,
  }));
function valores() {
  const subtotal = itens().reduce((s, i) => s + i.preco * i.qtd, 0);
  const c = cupons[cupom];
  const valido =
    c && subtotal >= c.min && Date.now() < new Date("2028-01-01").getTime();
  let frete = 35;
  if (cep.startsWith("8")) frete = 20;
  if (cep.startsWith("88")) frete = 10;
  if (subtotal >= 500) frete = 0;
  let desconto = 0;
  if (valido) {
    if (c.tipo === "percentual") desconto = (subtotal * c.valor) / 100;
    if (c.tipo === "fixo") desconto = c.valor;
    if (c.tipo === "frete") frete = 0;
  }
  return { subtotal, desconto, frete, total: subtotal - desconto + frete };
}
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
  $("#total-carrinho").textContent = moeda(valores().subtotal);
  $("#finalizar-compra").disabled = !itens().length;
  badge();
}
document.addEventListener("carrinho", carrinho);
carrinho();
function luhn(n) {
  n = n.replace(/\s/g, "");
  if (!/^\d{13,19}$/.test(n)) return false;
  let s = 0;
  for (let i = n.length - 1; i >= 0; i--) {
    let d = Number(n[i]);
    if ((n.length - 1 - i) % 2) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    s += d;
  }
  return s % 10 === 0;
}
$("#finalizar-compra").onclick = () => {
  const u = exigir();
  if (!u) return;
  if (u.perfil !== "cliente") return aviso("Use uma conta de cliente.");
  const d = document.createElement("dialog");
  d.innerHTML = `<h2>Finalizar compra</h2><form><section class="etapa"><h3>1. Resumo</h3><p>${itens()
    .map((i) => i.nome + " × " + i.qtd)
    .join(
      "<br>",
    )}</p><label>Cupom <input id="cupom"></label><button type="button" id="aplicar">Aplicar</button><p id="cupom-msg" role="status"></p></section><section class="etapa" hidden><h3>2. Entrega</h3><label>CEP <input id="cep" required pattern="[0-9]{5}-?[0-9]{3}"></label><label>Endereço <input id="endereco" required></label><label>Número <input id="numero" required></label></section><section class="etapa" hidden><h3>3. Pagamento simulado</h3><label>Forma <select id="pagamento"><option>Pix</option><option>Boleto</option><option>Cartão</option></select></label><div id="cartao" hidden><label>Número <input id="cartao-num" inputmode="numeric"></label><label>Validade (MM/AA) <input id="validade"></label><label>CVV <input id="cvv" type="password" maxlength="4"></label></div></section><section class="etapa" hidden><h3>4. Confirmação</h3><p id="resumo"></p></section><p id="valores" aria-live="polite"></p><button type="button" id="voltar">Voltar</button><button type="button" id="avancar">Avançar</button><button type="button" id="cancelar">Fechar</button></form>`;
  d.querySelector("form").onsubmit = (e) => e.preventDefault();
  document.body.append(d);
  d.setAttribute("aria-label", "Finalizar compra");
  d.showModal();
  d.onclose = () => {
    d.remove();
    $("#finalizar-compra").focus();
  };
  const q = (s) => d.querySelector(s);
  let etapa = 0;
  cupom = "";
  cep = "";
  function atualizar() {
    d.querySelectorAll(".etapa").forEach((e, i) => (e.hidden = i !== etapa));
    q("#voltar").disabled = etapa === 0;
    q("#avancar").textContent = etapa === 3 ? "Confirmar compra" : "Avançar";
    const v = valores();
    q("#valores").textContent =
      "Subtotal: " +
      moeda(v.subtotal) +
      " | Desconto: " +
      moeda(v.desconto) +
      " | Frete: " +
      (cep ? moeda(v.frete) : "a calcular") +
      " | Total: " +
      moeda(cep ? v.total : v.subtotal - v.desconto);
    q("#resumo").textContent =
      "Pagamento: " +
      q("#pagamento").value +
      " — " +
      q("#endereco").value +
      ", " +
      q("#numero").value;
  }
  q("#aplicar").onclick = () => {
    const c = q("#cupom").value.trim().toUpperCase();
    cupom = "";
    let mensagem;
    if (!Object.hasOwn(cupons, c)) mensagem = "Cupom inexistente.";
    else if (Date.now() >= new Date("2028-01-01").getTime())
      mensagem = "Cupom vencido.";
    else if (valores().subtotal < cupons[c].min)
      mensagem = "Compra mínima: " + moeda(cupons[c].min);
    else {
      cupom = c;
      mensagem = "Cupom aplicado.";
    }
    q("#cupom-msg").textContent = mensagem;
    atualizar();
  };
  q("#pagamento").onchange = () =>
    (q("#cartao").hidden = q("#pagamento").value !== "Cartão");
  q("#voltar").onclick = () => {
    etapa--;
    atualizar();
  };
  q("#cancelar").onclick = () => d.close();
  q("#avancar").onclick = () => {
    if (etapa === 1) {
      for (const i of d.querySelectorAll(".etapa:nth-of-type(2) input"))
        if (!i.reportValidity()) return;
      cep = q("#cep").value.replace(/\D/g, "");
    }
    if (etapa === 2 && q("#pagamento").value === "Cartão") {
      const m = q("#validade").value.match(/^(\d{2})\/(\d{2})$/);
      if (
        !luhn(q("#cartao-num").value) ||
        !m ||
        Number(m[1]) < 1 ||
        Number(m[1]) > 12 ||
        new Date(2000 + Number(m[2]), Number(m[1]), 1) <= new Date() ||
        !/^\d{3,4}$/.test(q("#cvv").value)
      )
        return aviso("Dados do cartão inválidos.");
    }
    if (etapa < 3) {
      etapa++;
      atualizar();
      return;
    }
    if (!usuario() || usuario().id !== u.id) {
      d.close();
      return aviso("Sessão alterada. Entre novamente.");
    }
    const lista = itens();
    if (!lista.length || lista.some((i) => i.qtd > estoque(i)))
      return aviso("Estoque insuficiente.");
    const p = {
      id: id("contador_pedido", "CP"),
      cliente: { id: u.id, nome: u.nome, email: u.email },
      itens: lista.map((i) => ({
        id: i.id,
        nome: i.nome,
        preco: i.preco,
        qtd: i.qtd,
      })),
      ...valores(),
      data: Date.now(),
      status: "Pago",
      pagamento: q("#pagamento").value,
      finalCartao:
        q("#pagamento").value === "Cartão"
          ? q("#cartao-num").value.replace(/\s/g, "").slice(-4)
          : "",
      endereco: q("#endereco").value + ", " + q("#numero").value,
      cep,
    };
    const e = ler("estoque", {});
    for (const i of lista) e[i.id] = estoque(i) - i.qtd;
    salvar("estoque", e);
    const pedidos = ler("pedidos");
    pedidos.push(p);
    salvar("pedidos", pedidos);
    salvar(chaveCarrinho(), []);
    d.close();
    carrinho();
    const conf = $("#confirmacao-compra");
    conf.hidden = false;
    conf.querySelector("strong").textContent = p.id;
    let resumo = "<h3>Resumo do pedido</h3>";
    for (const item of p.itens) {
      resumo +=
        "<p>" +
        seguro(item.nome) +
        " × " +
        item.qtd +
        " — " +
        moeda(item.preco * item.qtd) +
        "</p>";
    }
    resumo += "<p>Subtotal: " + moeda(p.subtotal) + "</p>";
    resumo += "<p>Desconto: " + moeda(p.desconto) + "</p>";
    resumo += "<p>Frete: " + moeda(p.frete) + "</p>";
    resumo += "<p>Total: " + moeda(p.total) + "</p>";
    resumo += "<p>Pagamento: " + seguro(p.pagamento) + "</p>";
    $("#resumo-compra").innerHTML = resumo;
    conf.scrollIntoView();
  };
  atualizar();
};
