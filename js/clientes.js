import {
  $,
  ler,
  salvar,
  id,
  senhaNova,
  hash,
  aviso,
  modal,
  usuario,
} from "./base.js";
export function cpfValido(c) {
  c = c.replace(/\D/g, "");
  if (c.length !== 11 || /^([0-9])\1+$/.test(c)) return false;
  for (let n = 9; n <= 10; n++) {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(c[i]) * (n + 1 - i);
    if (((soma * 10) % 11) % 10 !== Number(c[n])) return false;
  }
  return true;
}
export function erro(campo, msg) {
  let e = campo.parentElement.querySelector(".erro-js");
  if (!e) {
    e = document.createElement("small");
    e.className = "erro-js";
    e.setAttribute("aria-live", "polite");
    campo.after(e);
  }
  e.textContent = msg;
  campo.setAttribute("aria-invalid", String(!!msg));
}
export function formularioCliente(u = null) {
  const f = $("main form");
  f.noValidate = true;
  const campos = [
    "nome",
    "telefone",
    "email",
    "cpf",
    "senha",
    "confirmar-senha",
  ];
  const cpf = $("#cpf");
  cpf.readOnly = false;
  cpf.oninput = () => {
    cpf.value = cpf.value
      .replace(/\D/g, "")
      .slice(0, 11)
      .replace(/^(\d{3})(\d)/, "$1.$2")
      .replace(/^(\d{3}\.\d{3})(\d)/, "$1.$2")
      .replace(/^(\d{3}\.\d{3}\.\d{3})(\d)/, "$1-$2");
  };
  $("#telefone").oninput = () => {
    $("#telefone").value = $("#telefone").value.replace(/\D/g, "").slice(0, 11);
  };
  if (u) {
    for (const k of ["nome", "telefone", "email", "cpf"])
      $("#" + k).value = u[k];
    $("#id-cliente").value = u.id;
    $("#senha").value = "";
    $("#confirmar-senha").value = "";
    $("#senha").parentElement.insertAdjacentHTML(
      "beforebegin",
      '<label for="senha-atual">Senha atual (para trocar senha)</label><input id="senha-atual" type="password">',
    );
  }
  for (const k of campos)
    $("#" + k).addEventListener("input", () => erro($("#" + k), ""));
  $("#senha").addEventListener("input", () => {
    const s = $("#senha").value;
    const e = $("#forca-senha");
    let forca = "fraca";
    if (s.length >= 8 && /[a-z]/i.test(s) && /\d/.test(s)) {
      forca = "média";
      if (s.length >= 12 && /[^\w]/.test(s)) forca = "forte";
    }
    if (e) e.textContent = "Força: " + forca;
  });
  f.onsubmit = async (e) => {
    e.preventDefault();
    const v = {};
    for (const k of campos) v[k] = $("#" + k).value.trim();
    v.email = v.email.toLowerCase();
    const lista = ler("clientes");
    const erros = {};
    if (v.nome.length < 3 || v.nome.split(/\s+/).length < 2)
      erros.nome = "Informe nome e sobrenome.";
    if (!/^\d{10,11}$/.test(v.telefone))
      erros.telefone = "Informe DDD e telefone.";
    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email) ||
      lista.some((c) => (!u || c.id !== u.id) && c.email === v.email)
    )
      erros.email = "E-mail inválido ou já cadastrado.";
    if (
      !cpfValido(v.cpf) ||
      lista.some((c) => (!u || c.id !== u.id) && c.cpf.replace(/\D/g, "") === v.cpf.replace(/\D/g, ""))
    )
      erros.cpf = "CPF inválido ou já cadastrado.";
    if (!u || v.senha) {
      if (v.senha.length < 8 || !/[a-z]/i.test(v.senha) || !/\d/.test(v.senha))
        erros.senha = "Use 8 caracteres, letras e números.";
      if (u && (await hash($("#senha-atual").value, u.salt)) !== u.hash)
        erros.senha = "Senha atual incorreta.";
    }
    if (v.senha !== v["confirmar-senha"])
      erros["confirmar-senha"] = "Senhas diferentes.";
    for (const k of campos) erro($("#" + k), erros[k] || "");
    if (Object.keys(erros).length) {
      $("#" + Object.keys(erros)[0]).focus();
      return;
    }
    const dados = {
      nome: v.nome,
      telefone: v.telefone,
      email: v.email,
      cpf: v.cpf,
    };
    if (u && v.senha && await hash(v.senha, u.salt) === u.hash) v.senha = "";
    if (u && !v.senha && Object.keys(dados).every((k) => dados[k] === u[k]))
      return aviso("Nenhuma alteração.");
    const botao = f.querySelector("[type=submit]");
    const textoOriginal = botao.textContent;
    botao.disabled = true;
    botao.textContent = "Salvando...";
    f.setAttribute("aria-busy", "true");
    try {
      if (v.senha) Object.assign(dados, await senhaNova(v.senha));
      if (u) {
        Object.assign(
          lista.find((c) => c.id === u.id),
          dados,
        );
      } else
        lista.push({
          ...dados,
          id: id("contador_cliente", "C"),
          perfil: "cliente",
          bloqueado: false,
        });
      salvar("clientes", lista);
      aviso("Dados salvos com sucesso!");
      if (!u) {
        sessionStorage.setItem("aviso", "Cadastro realizado com sucesso!");
        location.href = "login.html";
      }
      else {
        Object.assign(u, dados);
        $("#senha").value = "";
        $("#confirmar-senha").value = "";
        $("#senha-atual").value = "";
      }
    } finally {
      botao.disabled = false;
      botao.textContent = textoOriginal;
      f.setAttribute("aria-busy", "false");
    }
  };
  if (u) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = "Excluir conta";
    f.append(b);
    b.onclick = () => {
      const d = modal(
        "Excluir conta",
        '<p>Deseja excluir sua conta? Os pedidos serão preservados.</p><button class="excluir">Excluir definitivamente</button>',
      );
      d.querySelector(".excluir").onclick = () => {
        salvar(
          "clientes",
          ler("clientes").filter((c) => c.id !== u.id),
        );
        salvar("sessao", null);
        location.href = "index.html";
      };
    };
  }
}
