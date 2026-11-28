import {
  $,
  iniciar,
  exigir,
  ler,
  salvar,
  seguro,
  moeda,
  data,
  modal,
  aviso,
} from "./base.js";
import { produtos } from "../data/produtos.js";
import { estoque } from "./catalogo.js";
await iniciar();
const admin = exigir(true);
if (admin) {
  let pagina = 0,
    coluna = "id",
    direcao = 1;
  const norm = (s) =>
    String(s)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  function contem(v, t) {
    return norm(v).includes(norm(t));
  }
  function marca(v, t) {
    const s = String(v),
      i = norm(s).indexOf(norm(t));
    return t && i >= 0
      ? seguro(s.slice(0, i)) +
          "<mark>" +
          seguro(s.slice(i, i + t.length)) +
          "</mark>" +
          seguro(s.slice(i + t.length))
      : seguro(s);
  }
  function marcaCpf(cpf, termo) {
    const numeros = termo.replace(/\D/g, "");
    if (!numeros) return seguro(cpf);
    const inicio = cpf.replace(/\D/g, "").indexOf(numeros);
    if (inicio < 0) return seguro(cpf);
    let posicao = 0;
    let resultado = "";
    for (const caractere of cpf) {
      if (/\d/.test(caractere)) {
        if (posicao >= inicio && posicao < inicio + numeros.length) resultado += "<mark>" + seguro(caractere) + "</mark>";
        else resultado += seguro(caractere);
        posicao++;
      } else resultado += seguro(caractere);
    }
    return resultado;
  }
  const cl = $("#clientes"),
    co = $("#compras");
  cl.insertAdjacentHTML(
    "beforeend",
    '<div><button id="anterior">Anterior</button> <span id="pagina"></span> <button id="proxima">Próxima</button></div>',
  );
  co.querySelector("form").insertAdjacentHTML(
    "afterend",
    '<div class="filtros-js"><label>De <input type="date" id="de"></label><label>Até <input type="date" id="ate"></label><label>Valor mínimo <input type="number" id="min"></label><label>Valor máximo <input type="number" id="max"></label><button id="limpar">Limpar</button></div>',
  );
  co.insertAdjacentHTML(
    "beforeend",
    '<p id="soma"></p><button id="csv">Exportar CSV</button> <button id="imprimir">Imprimir</button>',
  );
  $("main").insertAdjacentHTML(
    "afterbegin",
    '<section class="secao-relatorio" id="indicadores"></section>',
  );
  $("main").insertAdjacentHTML(
    "beforeend",
    '<section class="secao-relatorio" id="mensagens"></section>',
  );
  let filtrados = [];
  function render() {
    const t = $("#busca-cliente").value,
      k = $("#criterio-cliente").value;
    const clientes = ler("clientes").filter((c) => c.perfil === "cliente");
    const lista = clientes
      .filter((c) =>
        k === "cpf"
          ? c.cpf.replace(/\D/g, "").includes(t.replace(/\D/g, ""))
          : contem(c[k], t),
      )
      .sort(
        (a, b) => String(a[coluna]).localeCompare(String(b[coluna])) * direcao,
      );
    pagina = Math.max(0, Math.min(pagina, Math.ceil(lista.length / 10) - 1));
    cl.querySelector("tbody").innerHTML = "";
    for (const c of lista.slice(pagina * 10, pagina * 10 + 10)) {
      const tr = document.createElement("tr");
      tr.innerHTML =
        ["id", "nome", "email", "cpf"]
          .map((k) => "<td>" + (k === "cpf" ? marcaCpf(c[k], t) : marca(c[k], t)) + "</td>")
          .join("") +
        "<td><button>" +
        (c.bloqueado ? "Desbloquear" : "Bloquear") +
        "</button></td>";
      tr.querySelector("button").onclick = () => {
        const l = ler("clientes");
        const x = l.find((x) => x.id === c.id);
        x.bloqueado = !x.bloqueado;
        salvar("clientes", l);
        render();
      };
      cl.querySelector("tbody").append(tr);
    }
    $("#pagina").textContent =
      `Página ${pagina + 1} — ${lista.length} clientes`;
    $("#total-clientes").textContent = "Total de clientes: " + clientes.length;
    $("#anterior").disabled = pagina === 0;
    $("#proxima").disabled = (pagina + 1) * 10 >= lista.length;
    const pedidos = ler("pedidos"),
      busca = $("#busca-compra").value,
      criterio = $("#criterio-compra").value;
    filtrados = pedidos.filter((p) => {
      const campos = {
        id: p.id,
        cliente: p.cliente.nome + " " + p.cliente.id,
        data: data(p.data),
        valor: p.total,
        produto: p.itens.map((i) => i.nome).join(" "),
      };
      return (
        contem(campos[criterio], busca) &&
        (!$("#de").value ||
          p.data >= new Date($("#de").value + "T00:00").getTime()) &&
        (!$("#ate").value ||
          p.data <= new Date($("#ate").value + "T23:59:59").getTime()) &&
        (!$("#min").value || p.total >= Number($("#min").value)) &&
        (!$("#max").value || p.total <= Number($("#max").value))
      );
    });
    co.querySelector("tbody").innerHTML = "";
    for (const p of filtrados) {
      const tr = document.createElement("tr");
      tr.innerHTML =
        [
          p.id,
          p.cliente.nome,
          p.itens.map((i) => i.nome).join(", "),
          p.itens.reduce((s, i) => s + i.qtd, 0),
          moeda(p.total),
          data(p.data),
        ]
          .map((v) => "<td>" + seguro(v) + "</td>")
          .join("") + "<td><button>Detalhes</button></td>";
      tr.querySelector("button").onclick = () => {
        const d = modal(
          "Pedido " + p.id,
          `<p>${seguro(p.cliente.nome)} — ${moeda(p.total)}</p><p>${p.itens.map((i) => seguro(i.nome) + " × " + i.qtd).join("<br>")}</p><p>Data: ${data(p.data)}</p><p>E-mail: ${seguro(p.cliente.email)}</p><p>Endereço: ${seguro(p.endereco || "")} — CEP ${seguro(p.cep || "")}</p><p>Pagamento: ${seguro(p.pagamento)}</p><p>Subtotal: ${moeda(p.subtotal)} | Desconto: ${moeda(p.desconto)} | Frete: ${moeda(p.frete)}</p><label>Status <select>${["Pago", "Enviado", "Entregue", "Cancelado"].map((s) => `<option ${s === p.status ? "selected" : ""}>${s}</option>`).join("")}</select></label><button class="salvar">Salvar</button>`,
        );
        d.querySelector(".salvar").onclick = () => {
          const novo = d.querySelector("select").value;
          if (p.status === "Cancelado" && novo !== "Cancelado")
            return aviso("Pedido cancelado não pode ser reaberto.");
          if (novo === "Cancelado" && p.status !== novo) {
            const e = ler("estoque", {});
            for (const i of p.itens)
              e[i.id] = estoque(produtos.find((x) => x.id === i.id)) + i.qtd;
            salvar("estoque", e);
          }
          p.status = novo;
          salvar("pedidos", pedidos);
          d.close();
          render();
        };
      };
      co.querySelector("tbody").append(tr);
    }
    $("#soma").textContent =
      "Total filtrado: " + moeda(filtrados.reduce((s, p) => s + p.total, 0));
    $("#total-compras").textContent = moeda(filtrados.reduce((s, p) => s + p.total, 0));
    $("#quantidade-compras").textContent = filtrados.length + " compras";
    const ativos = pedidos.filter((p) => p.status !== "Cancelado"),
      fat = ativos.reduce((s, p) => s + p.total, 0),
      ranking = {},
      meses = {};
    for (const p of ativos) {
      const mes = new Date(p.data).toISOString().slice(0, 7);
      meses[mes] = (meses[mes] || 0) + p.total;
      for (const i of p.itens) ranking[i.nome] = (ranking[i.nome] || 0) + i.qtd;
    }
    $("#indicadores").innerHTML =
      `<h2>Indicadores</h2><p>Clientes: ${clientes.length} | Compras: ${pedidos.length} | Faturamento: ${moeda(fat)} | Ticket médio: ${moeda(ativos.length ? fat / ativos.length : 0)}</p><h3>Mais vendidos</h3>${Object.entries(
        ranking,
      )
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([n, q]) => "<p>" + seguro(n) + ": " + q + "</p>")
        .join("")}<h3>Vendas por mês</h3>${Object.entries(meses)
        .sort()
        .map(
          ([m, v]) =>
            `<p>${m} <span class="barra-vendas" style="width:${100 * v / Math.max(...Object.values(meses))}%" aria-hidden="true"></span> ${moeda(v)}</p>`,
        )
        .join("")}`;
    const msgs = ler("mensagens");
    $("#mensagens").innerHTML = "<h2>Mensagens de contato</h2>";
    msgs.forEach((m, i) => {
      const div = document.createElement("div");
      div.innerHTML = `<p>${seguro(m.nome)} — ${seguro(m.email)} — ${seguro(m.mensagem)}</p><button ${m.lida ? "disabled" : ""}>${m.lida ? "Lida" : "Marcar como lida"}</button>`;
      div.querySelector("button").onclick = () => {
        msgs[i].lida = true;
        salvar("mensagens", msgs);
        render();
      };
      $("#mensagens").append(div);
    });
  }
  cl.querySelector("thead tr").insertAdjacentHTML("beforeend", "<th>Ação</th>");
  co.querySelector("thead tr").insertAdjacentHTML("beforeend", "<th>Ação</th>");
  cl.querySelectorAll("th").forEach((th, i) => {
    if (i < 4) {
      th.tabIndex = 0;
      th.onclick = () => {
        const k = ["id", "nome", "email", "cpf"][i];
        direcao = coluna === k ? -direcao : 1;
        coluna = k;
        render();
      };
      th.onkeydown = (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); th.click(); }
      };
    }
  });
  for (const f of document.querySelectorAll("main form"))
    f.onsubmit = (e) => {
      e.preventDefault();
      render();
    };
  for (const s of [
    "#busca-cliente",
    "#criterio-cliente",
    "#busca-compra",
    "#criterio-compra",
    "#de",
    "#ate",
    "#min",
    "#max",
  ])
    $(s).oninput = () => {
      pagina = 0;
      render();
    };
  $("#anterior").onclick = () => {
    pagina--;
    render();
  };
  $("#proxima").onclick = () => {
    pagina++;
    render();
  };
  $("#limpar").onclick = () => {
    for (const s of ["#busca-compra", "#de", "#ate", "#min", "#max"])
      $(s).value = "";
    render();
  };
  $("#csv").onclick = () => {
    const linhas = [
      ["ID", "Cliente", "Produtos", "Total", "Data", "Status"],
      ...filtrados.map((p) => [
        p.id,
        p.cliente.nome,
        p.itens.map((i) => i.nome).join(", "),
        p.total,
        data(p.data),
        p.status,
      ]),
    ];
    const csv =
      "\ufeff" +
      linhas
        .map((l) =>
          l.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(";"),
        )
        .join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    a.download = "compras.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };
  $("#imprimir").onclick = () => {
    const w = window.open("", "_blank");
    if (!w) return aviso("Permita a abertura da janela.");
    w.document.write(
      "<html><head><title>Relatório Guia Bre</title></head><body><h1>Guia Bre — Relatório de compras</h1><p>Emitido por " +
        seguro(admin.nome) +
        " em " +
        data(Date.now()) +
        "</p>" +
        co.querySelector("table").outerHTML +
        "<p>" +
        seguro($("#soma").textContent) +
        "</p><footer>Guia Bre — relatório administrativo</footer><style>table{border-collapse:collapse;width:100%}td,th{border:1px solid #aaa;padding:6px}button{display:none}</style></body></html>",
    );
    w.document.close();
    w.print();
  };
  render();
}
