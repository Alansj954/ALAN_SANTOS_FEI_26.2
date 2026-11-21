import { $, iniciar, ler, salvar, hash, aviso } from "./base.js";
import { produtos } from "../data/produtos.js";
import { estoque } from "./catalogo.js";
await iniciar();
const f = $("main form");
const b = f.querySelector("button");
const msg = document.createElement("p");
msg.setAttribute("role", "status");
f.append(msg);
let processando = false;
function tempo() {
  const t = ler("tentativas", { n: 0, ate: 0 });
  const s = Math.ceil((t.ate - Date.now()) / 1000);
  b.disabled = processando || s > 0;
  if (s > 0) msg.textContent = "Tente novamente em " + s + " segundos.";
  else if (t.ate) {
    salvar("tentativas", { n: 0, ate: 0 });
    msg.textContent = "";
  }
}
tempo();
setInterval(tempo, 1000);
f.onsubmit = async (e) => {
  e.preventDefault();
  if (b.disabled) return;
  processando = true;
  b.disabled = true;
  b.textContent = "Entrando...";
  f.setAttribute("aria-busy", "true");
  try {
    const email = $("#email").value.trim().toLowerCase();
    const u = ler("clientes").find((c) => c.email === email);
    if (!u || u.bloqueado || (await hash($("#senha").value, u.salt)) !== u.hash) {
      const t = ler("tentativas", { n: 0, ate: 0 });
      t.n++;
      if (t.n >= 3) t.ate = Date.now() + 60000;
      salvar("tentativas", t);
      msg.textContent = "E-mail ou senha inválidos";
      tempo();
      return;
    }
    salvar("tentativas", { n: 0, ate: 0 });
    salvar("sessao", {
      id: u.id,
      perfil: u.perfil,
      inicio: Date.now(),
      expira: Date.now() + 1800000,
    });
    const cart = ler("carrinho_" + u.id);
    for (const i of ler("carrinho_visitante")) {
      const item = cart.find((x) => x.id === i.id);
      const produto = produtos.find((p) => p.id === i.id);
      if (!produto) continue;
      if (item) item.qtd += i.qtd;
      else cart.push({ id: i.id, qtd: i.qtd });
    }
    let ajustado = false;
    const carrinhoFinal = [];
    for (const item of cart) {
      const produto = produtos.find((p) => p.id === item.id);
      if (!produto) continue;
      if (item.qtd > estoque(produto)) {
        item.qtd = estoque(produto);
        ajustado = true;
      }
      if (item.qtd > 0) carrinhoFinal.push(item);
    }
    if (ajustado) sessionStorage.setItem("aviso", "Carrinho ajustado ao estoque disponível.");
    salvar("carrinho_" + u.id, carrinhoFinal);
    salvar("carrinho_visitante", []);
    const r = new URLSearchParams(location.search).get("retorno");
    let destino = "index.html";
    if (u.perfil === "administrador") destino = "relatorios.html";
    if (r && /^(loja|perfil|relatorios)\.html([?#].*)?$/.test(r)) {
      if (!r.startsWith("relatorios.html") || u.perfil === "administrador") destino = r;
    }
    location.href = destino;
  } finally {
    processando = false;
    b.textContent = "Entrar";
    f.setAttribute("aria-busy", "false");
    tempo();
  }
};
