# Ouvidoria do CFO

Página onde os membros do CFO enviam **correções**, **sugestões** e **projetos** para a liderança. Ela monta a proposta e posta como resposta no tópico [CFO] Ouvidoria (`/t24419-cfo-ouvidoria`), usando a conta de quem está logado no fórum.

Desenvolvido por SrgCleysson.

## Como colocar no fórum

1. No Forumeiros, crie uma página HTML (Painel → Módulos → Páginas HTML) com as opções **sem cabeçalho e rodapé do fórum**.
2. Cole o conteúdo de [`forum/cfo-ouvidoria.html`](forum/cfo-ouvidoria.html).

Pronto. Esse arquivo só carrega o sistema publicado em `https://cleyssonsantos.github.io/rcc/cfo/ouvidoria/`. Depois de colado, ele **nunca precisa mudar**: cada push na `main` publica a versão nova e o fórum a recebe em até ~10 minutos.

## Demonstração

`https://cleyssonsantos.github.io/rcc/cfo/ouvidoria/demo/`

A demonstração:
- funciona sem login e entra como "Visitante". Para entrar com outro nick, use `?as=SeuNick`;
- **não posta nada no fórum**: o post que seria publicado aparece no painel "Prévia de envios";
- usa um número de ordem **simulado**, começando no 12. Isso acontece porque o tópico real só abre para quem está logado, e a página do GitHub não tem acesso à sessão do fórum.

O código da demonstração só existe nesse build: o `ouvidoria-app.js` do fórum não o contém.

## Como funciona

**Login.** O nick vem de `_userdata["username"]` em `/forum`, como na Central de Aplicação. Visitantes veem um botão para entrar no fórum. O autor principal é sempre o nick logado; coautores podem ser adicionados (até 5) e saem no post separados por " / ".

**Tipos.** Correção, Sugestão e Projeto. Os critérios mostrados na tela são os mesmos da ouvidoria dos treinadores:
- **Correção:** ajustes simples e pontuais, como correção ortográfica, substituição de palavras, acréscimo de pontuação ou retificação de erros de digitação.
- **Sugestão:** mudanças relevantes no conteúdo ou na organização de um material que já existe.
- **Projeto:** uma ideia original, sem base direta em materiais existentes, como uma nova ferramenta, sistema, metodologia ou abordagem.

**Número de ordem.**
- Ao abrir, a página lê `/t24419-cfo-ouvidoria?view=newest`, procura o maior "Número de ordem: N" e sugere N + 1.
- Se a última página só tiver respostas da liderança, volta até 2 páginas.
- Dá para editar o número à mão.
- Antes de publicar, a página **lê o tópico de novo**. Se alguém postou enquanto a pessoa escrevia, o número é atualizado e isso é avisado.
- Se uma tentativa anterior falhou mas o número dela já aparece no tópico, a página avisa para conferir antes de enviar de novo, para não duplicar o post.

**Formato do post.** É o **mesmo da ouvidoria antiga** (só ganhou "Correção" no fim da linha de tipos), então a liderança continua lendo igual e a detecção do número segue funcionando:

```
[b]Nick:[/b] Autor / Coautor
[b]Número de ordem:[/b] 13
( ) Projeto  ( ) Sugestão  (X) Correção
[b]Síntese:[/b] ...

[b]Explicação:[/b]
...

[b]Status:[/b] Aguardando análise.   (ou "Enviado à liderança.")
```

**Editor.**
- Barra de BBCode: negrito, itálico, sublinhado, riscado, tamanho, cor, fonte, alinhamentos, lista, citação, código, spoiler, hide, linha, link e imagem.
- Atalhos `Ctrl+B`, `Ctrl+I` e `Ctrl+U`. O `Ctrl+Z` continua funcionando depois de usar a barra.
- Um modelo pronto para cada tipo.

**Prévia.** Mostra o post como vai aparecer no tópico, com uma aba "BBCode" e o botão de copiar. A prévia não usa `innerHTML`: o texto digitado nunca vira HTML, e links ou imagens só aceitam `http(s)`.

**Rascunho.** Fica salvo no navegador (`localStorage`, chave `cfo_ouvidoria_rascunho`) e é apagado depois do envio.

**Postagem.** Abre o formulário real de resposta (`/post?t=24419&mode=reply`), copia os campos ocultos e envia. As respostas "flood", "não existe" ou "tópico trancado" viram mensagens de erro claras.

## Desenvolvimento

Requer Node 24 (`nvm use 24`).

```bash
npm install
npm run dev          # http://localhost:5175/?as=SeuNick
npm run typecheck
npm test
npm run build        # dist/       → fórum
npm run build:demo   # dist-demo/  → demonstração
```

Em dev, o fórum é simulado por [`src/dev/devShim.ts`](src/dev/devShim.ts): login, tópico, formulário e postagem, com o post interceptado no "Dev Outbox". Parâmetros:

| Parâmetro | Efeito |
|---|---|
| `?as=Nick` | entra logado com esse nick |
| `?order=N` | último número de ordem simulado (padrão 12) |
| `?fail=order` | o tópico não abre |
| `?fail=none` | o tópico não tem números de ordem |
| `?fail=race` | alguém posta enquanto você escreve |
| `?fail=send` | a postagem cai na rede |
| `?fail=flood` | o fórum responde "flood" |

Os valores de `fail` podem ser combinados, separados por vírgula: `?fail=order,flood`.

## Estrutura

```
forum/cfo-ouvidoria.html   ← o que se cola no Forumeiros
legacy/                    ← ouvidoria antiga (só referência)
src/
  config.ts                ← tópico, brasão, créditos
  lib/proposal.ts          ← tipos, validação, BBCode do post, leitura do número de ordem
  lib/bbcode.ts            ← parser de BBCode da prévia (seguro)
  lib/editor.ts            ← operações da barra de formatação
  services/forum.ts        ← login, leitura do tópico, postagem
  features/ouvidoria/      ← página (cabeçalho, etapas, editor, prévia, envio)
  dev/                     ← simulação do fórum (só dev e demo)
```

O deploy é feito pelo workflow compartilhado [`../.github/workflows/deploy-pages.yml`](../.github/workflows/deploy-pages.yml), que publica a Central de Aplicação, a Ouvidoria e a Central da TRE juntas.
