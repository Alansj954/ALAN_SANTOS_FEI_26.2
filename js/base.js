// Funções compartilhadas pelas páginas.
export const $ = (seletor) => document.querySelector(seletor);
export function ler(chave, padrao = []) {
  return JSON.parse(
    localStorage.getItem("gb_" + chave) || JSON.stringify(padrao),
  );
}
export function salvar(chave, valor) {
  localStorage.setItem("gb_" + chave, JSON.stringify(valor));
}
export function id(tipo, prefixo) {
  const n = ler(tipo, 0) + 1;
  salvar(tipo, n);
  return prefixo + String(n).padStart(3, "0");
}
export const moeda = (valor) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    valor,
  );
export const data = (valor) =>
  new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(valor));
export function seguro(v) {
  const d = document.createElement("div");
  d.textContent = v;
  return d.innerHTML.replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
export function aviso(texto) {
  const d = document.createElement("div");
  d.className = "toast";
  d.setAttribute("role", "status");
  d.textContent = texto;
  document.body.append(d);
  setTimeout(() => d.remove(), 4000);
}
export async function hash(senha, salt) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(salt + senha),
  );
  return Array.from(new Uint8Array(bytes), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
export async function senhaNova(senha) {
  const salt = crypto.randomUUID();
  return { salt, hash: await hash(senha, salt) };
}
export function usuario() {
  const s = ler("sessao", null);
  if (!s) return null;
  const u = ler("clientes").find((c) => c.id === s.id && !c.bloqueado);
  if (s.expira < Date.now() || !u) {
    salvar("sessao", null);
    sessionStorage.setItem("aviso", "Sessão encerrada.");
    return null;
  }
  return u;
}
export function exigir(admin = false) {
  const u = usuario();
  if (!u || (admin && u.perfil !== "administrador")) {
    sessionStorage.setItem("aviso", "Entre com uma conta autorizada.");
    location.href =
      "login.html?retorno=" +
      encodeURIComponent(location.pathname.split("/").pop() + location.search + location.hash);
    return null;
  }
  return u;
}
export function chaveCarrinho() {
  return "carrinho_" + (usuario()?.id || "visitante");
}
export function badge() {
  const a = $('nav a[href="loja.html"]');
  let quantidade = 0;
  for (const item of ler(chaveCarrinho())) quantidade += item.qtd;
  if (a) a.textContent = "Carrinho (" + quantidade + ")";
}
export async function iniciar() {
  if (!ler("seed", false)) {
    const c = ler("clientes");
    c.push({
      id: id("contador_cliente", "C"),
      nome: "Administrador",
      email: "admin@guiabre.com",
      cpf: "",
      telefone: "",
      perfil: "administrador",
      ...(await senhaNova("Admin1234")),
    });
    salvar("clientes", c);
    salvar("seed", true);
  }
  const u = usuario();
  const nav = $("nav.links") || $("header");
  if (nav) {
    for (const a of nav.querySelectorAll("a")) {
      const h = a.getAttribute("href");
      if (
        [
          "login.html",
          "cadastro.html",
          "perfil.html",
          "relatorios.html",
        ].includes(h)
      )
        a.remove();
    }
    let links = [];
    if (u) {
      links.push(["perfil.html", "Perfil"]);
      if (u.perfil === "administrador") links.push(["relatorios.html", "Relatórios"]);
    } else {
      links.push(["login.html", "Entrar"]);
      links.push(["cadastro.html", "Cadastro"]);
    }
    if (u) {
      const span = document.createElement("span");
      span.textContent = "Olá, " + u.nome.split(" ")[0];
      nav.append(span);
    }
    for (const [href, texto] of links) {
      const a = document.createElement("a");
      a.href = href;
      a.textContent = texto;
      nav.append(a);
    }
    if (u) {
      const b = document.createElement("button");
      b.textContent = "Sair";
      b.onclick = () => {
        salvar("sessao", null);
        location.href = "index.html";
      };
      nav.append(b);
    }
    const b = document.createElement("button");
    b.textContent = "Tema";
    b.onclick = () => {
      document.body.classList.toggle("escuro");
      salvar("tema", document.body.classList.contains("escuro"));
    };
    nav.append(b);
  }
  document.body.classList.toggle(
    "escuro",
    ler("tema", matchMedia("(prefers-color-scheme: dark)").matches),
  );
  badge();
  const msg = sessionStorage.getItem("aviso");
  if (msg) {
    aviso(msg);
    sessionStorage.removeItem("aviso");
  }
  function renovar() {
    if (usuario()) {
      const s = ler("sessao");
      s.expira = Date.now() + 1800000;
      salvar("sessao", s);
    }
  }
  document.addEventListener("click", renovar);
  document.addEventListener("keydown", renovar);
  setInterval(() => {
    if (u && !usuario()) location.href = "login.html";
  }, 1000);
  const busca = $("header input[type=search]");
  if (busca && !location.pathname.endsWith("loja.html")) {
    const ir = () =>
      (location.href = "loja.html?busca=" + encodeURIComponent(busca.value));
    busca.nextElementSibling.onclick = ir;
    busca.onkeydown = (e) => {
      if (e.key === "Enter") ir();
    };
  }
}
export function modal(titulo, conteudo) {
  const d = document.createElement("dialog");
  d.innerHTML =
    "<h2>" +
    titulo +
    "</h2>" +
    conteudo +
    '<button type="button" class="fechar">Fechar</button>';
  const foco = document.activeElement;
  document.body.append(d);
  d.querySelector(".fechar").onclick = () => d.close();
  d.addEventListener("close", () => {
    d.remove();
    if (foco) foco.focus();
  });
  d.setAttribute("aria-label", titulo);
  d.showModal();
  return d;
}
