import { $, iniciar, ler, salvar, aviso } from "./base.js";
import { catalogo } from "./catalogo.js";
await iniciar();
catalogo($(".produtos"), undefined, true);
const f = $(".contato form");
f.onsubmit = (e) => {
  e.preventDefault();
  const nome = $("#nome").value.trim(),
    email = $("#email").value.trim(),
    mensagem = $("#mensagem").value.trim();
  if (nome.length < 3 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || mensagem.length < 3)
    return aviso("Preencha os campos corretamente.");
  const lista = ler("mensagens");
  lista.push({ nome, email, mensagem, data: Date.now(), lida: false });
  salvar("mensagens", lista);
  f.reset();
  aviso("Mensagem enviada!");
};
