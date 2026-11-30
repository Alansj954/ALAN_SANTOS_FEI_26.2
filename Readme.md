Este repositório é destinado a uma atividade acadêmica da disciplina de Programação Front-end I (FEI), do curso de Análise e Desenvolvimento de Sistemas do IFSC – Câmpus São José.

Trata-se de um site desenvolvido do zero, utilizando inicialmente apenas HTML e CSS, conforme as orientações da atividade.

## JavaScript — execução
Na pasta do projeto, execute `python3 -m http.server 8000` e abra http://localhost:8000. Não abra os HTML diretamente pelo gerenciador de arquivos, pois os módulos ES precisam de servidor HTTP. Use localhost para a API de criptografia.

Administrador inicial: `admin@guiabre.com` / `Admin1234`.
Cupons: GUIA10 (10%, mínimo R$100), BRE20 (R$20, mínimo R$200), FRETEGRATIS (mínimo R$150), válidos até 31/12/2027. Frete grátis a partir de R$500; demais CEPs: prefixo 88 R$10, prefixo 8 R$20, outros R$35. Estoque inicial: 20 por produto. Preços adotados da página loja.

Projeto didático: dados e sessão ficam no localStorage do navegador. SHA-256 com salt foi usado conforme a atividade; em produção a autenticação, autorização e hash de senha devem ser feitos no servidor, com algoritmo próprio para senhas. Pagamentos e frete são simulados. Não utilize dados pessoais ou cartões reais.
