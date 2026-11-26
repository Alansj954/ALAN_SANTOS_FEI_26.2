import { $, iniciar, exigir, ler, seguro, moeda, data } from "./base.js";
import { formularioCliente } from "./clientes.js";
await iniciar();
const u = exigir();
if (u) {
  formularioCliente(u);
  const alvo = $(".secao-pedidos");
  alvo.querySelector("table").parentElement.remove();
  if (!ler("pedidos").some((p) => p.cliente.id === u.id)) {
    const texto = document.createElement("p");
    texto.textContent = "Você ainda não possui pedidos.";
    alvo.append(texto);
  }
  for (const p of ler("pedidos").filter((p) => p.cliente.id === u.id)) {
    const d = document.createElement("details");
    d.innerHTML = `<summary>${p.id} — ${data(p.data)} — ${moeda(p.total)} — ${p.status}</summary><p>${p.itens.map((i) => seguro(i.nome) + " × " + i.qtd).join("<br>")}</p><p>Pagamento: ${p.pagamento}</p>`;
    alvo.append(d);
  }
}
