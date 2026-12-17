# TRE.1: Central de Aplicação (v2)

> Painel da Companhia dos Treinadores usado para aplicar o **CAS** (Curso de
> Aprimoramento de Soldados) e o **CFS** (Curso de Formação de Sargentos) dentro
> do fórum (Forumeiros). Ele cobre os roteiros, o registro na planilha, as
> retificações, a consulta de alunos e o ranking.
>
> **Para quem é este doc:** o mantenedor do projeto e a liderança da TRE.
> Para a liderança, as seções que importam são a 3 (fórum), a 5 (roteiros) e
> a 6 (regras do registro).
>
> Desenvolvido por **SrgCleysson** · Idealizado por **LeuzinBR, wesleythadeu_ e SrHemoke**.

---

## 1. Visão geral / arquitetura

| Peça | Onde fica | Quem mantém |
|---|---|---|
| **Página do fórum** (`forum/central-tre1.html`, ~1 KB) | Colada **uma vez** numa página HTML do Forumeiros | Liderança da TRE |
| **Sistema** (`tre-app.js`, `tre-app.css` e `assets/`) | GitHub Pages: `https://cleyssonsantos.github.io/rcc/tre/` | Dev (este repo, pasta `tre/`) |
| **Roteiros do CAS e do CFS** | Dentro do código: `src/content/cas.json` e `cfs.json` | Dev (a pedido da liderança) |
| **Planilha de aplicações** (aba `Respostas`) | Google Sheets `170_29UlNLgW…` | Liderança da TRE |
| **Planilha de retificações** (aba `Respostas`) | Google Sheets `1BUGHgvv…` | Liderança da TRE |
| **Apps Scripts** (registro/ranking e retificação) | Google Apps Script ligado às planilhas | Liderança da TRE |

Todos os endereços ficam em um lugar só: `src/config.ts`.

```
Navegador do treinador (logado no fórum)
   │
   ├─ abre a página do fórum (central-tre1.html)
   │     └─ carrega tre-app.css + tre-app.js do GitHub Pages   ← todo o sistema (React)
   │           └─ cada tela e cada roteiro são baixados sob demanda (assets/*.js)
   │
   ├─ /forum (mesmo domínio)  → descobre o nick logado (_userdata["username"])
   │
   ├─ LÊ as planilhas: consulta "gviz" do Google (CSV, filtrada no próprio Google)
   │     docs.google.com/spreadsheets/d/<ID>/gviz/tq?tqx=out:csv&sheet=Respostas&tq=<consulta>
   │
   ├─ GRAVA uma aplicação:   POST no Apps Script de aplicações (JSON em text/plain)
   ├─ GRAVA uma retificação: POST no Apps Script de retificações
   └─ LÊ o ranking:          GET no Apps Script de aplicações
```

**Diferenças para a central antiga:**
- não depende mais do Worker `tre-1-central.alifer.workers.dev`;
- para confirmar um registro, a antiga baixava a planilha **inteira** (2.600+
  linhas) até 10 vezes. A nova pede ao Google só as linhas do treinador;
- o aplicador sai sempre do nick logado no fórum e não pode ser trocado.

---

## 2. Publicação (deploy)

1. O dev faz push na branch `main` com mudanças em `tre/**`.
2. O GitHub Action `.github/workflows/deploy-pages.yml` roda `npm ci`, o
   typecheck, os testes e o build **do CFO e da TRE**. O GitHub Pages é um site
   só por repositório, então os dois sempre sobem juntos. Se algo falhar em
   qualquer um, **nada é publicado**.
3. `tre/dist/` vai para `/rcc/tre/` no GitHub Pages.
4. Em até ~10 minutos (cache do GitHub Pages), quem abrir a central recebe a
   versão nova, sem mexer no fórum.

Se alguém estiver com a versão anterior aberta e uma tela antiga sumir do
servidor, a página recarrega sozinha uma vez.

### Versão de demonstração (sem login)
`https://cleyssonsantos.github.io/rcc/tre/demo/` é a central inteira para mostrar a
quem não está no fórum:
- entra como **Visitante**. Com `?as=Nick` (ex.: `…/demo/?as=SrgCleysson`) mostra os
  dados de um treinador;
- **nenhum envio sai:** o registro e a retificação aparecem no painel "Prévia de
  envios", e a confirmação funciona com uma linha fictícia que só existe no navegador;
- roteiros, planilha e ranking são os **reais**, sem nada oculto;
- é um build separado (`npm run build:demo` → `dist-demo/`). O `tre-app.js` do
  fórum não tem nada da demo.

**Como tirar a demo do ar:** no `.github/workflows/deploy-pages.yml`, apague a
linha `npm run build:demo` do passo da TRE e a linha do `cp ... tre/dist-demo`, e faça push.

---

## 3. A página do fórum

O arquivo `forum/central-tre1.html` é o que se cola **uma vez** numa página HTML
do Forumeiros. Ele só tem a tela de carregamento e os links para
`tre-app.css`/`tre-app.js`, que têm nome fixo. Por isso a página não muda
quando o sistema é atualizado.

Para validar antes de trocar a central antiga, cole o arquivo numa **página
oculta** do fórum e teste com o seu login de verdade.

---

## 4. Telas

| Tela | Rota | O que faz |
|---|---|---|
| Início | `#` | Saudação, atividade dos últimos 14 dias, números do mês, posição no ranking, últimas aplicações e lembretes (20 min, System, 48 h). Avisa se há um registro em andamento ou aguardando confirmação. |
| Aulas e Scripts | `#aulas`, `#aulas/cas`, `#aulas/cfs` | Cartões do CAS e do CFS. O roteiro marca o **início** ao abrir e mostra orientações iniciais, falas para copiar, aviso de pulo de linha, ramificações, progresso, sumário e zoom. "Registrar" leva ao formulário já com o curso e o início. |
| Registrar Aplicação | `#registrar` | Formulário com checklist ao vivo, cronômetro da duração mínima, envio e confirmação na planilha (seção 6). |
| Retificações | `#retificacao` | Pedido de correção de uma linha da planilha, com aviso do prazo de 48 h. |
| Consultar Aluno | `#consulta/<nick>` | Treinamentos em que o nick aparece como aluno, com a situação no CAS e no CFS. Botão "Adicionar ao registro". Também pelo campo do topo (Ctrl+K). |
| Minhas Aplicações | `#aplicacoes`, `#aplicacoes/todas` | Seus registros ou os 300 mais recentes da companhia, com busca, filtros por curso/período e totais. |
| Ranking | `#ranking` | Pódio, sua posição e a tabela completa, vindos do Apps Script. |

O rascunho do registro fica guardado na aba do navegador (`sessionStorage`), então dá
para ir e voltar entre o roteiro e o formulário, ou recarregar, sem perder nada.

---

## 5. Roteiros (CAS e CFS)

Os roteiros ficam em `src/content/cas.json` e `src/content/cfs.json`, no mesmo
formato da central antiga (uma lista de itens):

| `tipo` | Vira | Observação |
|---|---|---|
| `instrucoes` | Caixa "Orientações iniciais" no topo | HTML (`<li>`, `<strong>`…) |
| `titulo` | Título de seção (clicável, entra no sumário) | |
| `texto` | Fala do treinador (clique copia) | entra na verificação de pulo |
| `descricao` | `➜ …` = orientação · `R: …` = resposta esperada · span com `font-size: 0px` = espaço | não entra na verificação |
| `spoiler` | Bloco recolhível com `conteudo` | o **título** decide as ramificações |
| `postagem` | Botões (`links`: `texto`, `url`, `icone`) | |

### Ramificações (importante ao editar)
Alguns blocos só valem para um caminho da aula. As falas dos caminhos **não
escolhidos** não contam como "pulo de linha". Os blocos são reconhecidos pelo
título do `spoiler`, comparado sem acentos, maiúsculas e dois-pontos
(`src/lib/branches.ts`):

| Curso | Decisão | Títulos esperados |
|---|---|---|
| CAS | Mais de um soldado? (opcional) | `Caso haja mais de um soldado` |
| CAS | Conhecem os comandos? | `Caso algum soldado não conheça os comandos` / `Caso o soldado conheça os comandos` |
| CFS | Método | `Método via slide` / `Método clássico` |
| CAS e CFS | Resultado (pode marcar os dois) | `Aprovação` / `Reprovação` |

**Se renomear um desses blocos, atualize `branches.ts`.** Os testes (`npm test`)
conferem que cada ramificação configurada existe nos dois roteiros, e o deploy
não sai se alguma sumir.

---

## 6. Registro de aplicação (regras e envio)

Regras portadas da central antiga, com as mesmas mensagens (`src/features/register/rules.ts`):
- de **1 a 3 alunos**, sem repetir e sem o próprio aplicador;
- o início não pode estar no futuro (horário de Brasília);
- **locais:**
  - CFS: Salas de Treinos 1 a 5;
  - CAS com mais de um aluno ou acompanhado por TRE.2: salas de treinos ou Cubículo do Batalhão Auxiliar;
  - CAS individual: Centro de Instruções, Corredor Principal ou Corredor dos Treinadores;
- **duração mínima:**

  | Curso | Normal | Todos caíram |
  |---|---|---|
  | CAS | 4 min | 2 min |
  | CFS | 7 min | 4 min |

- cada aluno precisa de resultado (Aprovado, Reprovado ou Caiu). Quem caiu precisa
  de um **link de comprovação** (http/https).

### Corpo enviado ao Apps Script (idêntico ao da central antiga)
```json
{
  "postedAt": "2026-12-17T15:00:00",
  "applicator": "Nick",
  "course": "CAS",
  "startTime": "2026-12-17T14:50",
  "students": ["aluno1", "aluno2"],
  "place": "Sala de Treinos 1",
  "watchedByTre2": "Não",
  "comments": "",
  "verdicts": [
    { "name": "aluno1", "verdict": "Aprovado", "proof": "" },
    { "name": "aluno2", "verdict": "Caiu", "proof": "https://…" },
    { "name": "", "verdict": "Não houve", "proof": "" }
  ]
}
```

### Confirmação (para nunca registrar em dobro)
1. Conta quantas linhas do treinador já batem com a aplicação (nick, curso, local e alunos).
   Se a planilha não responder, **nada é enviado**.
2. Envia o POST.
3. Espera a contagem subir, conferindo a cada 2,5 s por até ~25 s.
4. Se não subir, o formulário fica **travado** em "aguardando confirmação", com
   os botões "Consultar confirmação novamente" e "Conferir planilha". Esse estado
   sobrevive a recarregar a página e a trocar de tela. Para liberar, use "Já
   conferi a planilha".

Depois de confirmado, a tela mostra o resultado de cada aluno e, se houver
aprovados, o lembrete e o botão para registrar no System.

### Retificação
```json
{ "postedAt": "…", "applicator": "Nick", "sheet": "Treinamentos Básicos (CAS e CFS)", "row": "100", "error": "…", "correction": "…" }
```
Ela segue o mesmo esquema de contar, enviar e confirmar na planilha de retificações.

---

## 7. Planilhas: o que não pode mudar

- Ambas precisam continuar **visíveis para qualquer pessoa com o link** (a leitura gviz é pública).
- A aba se chama **`Respostas`** nas duas.
- **Aplicações**, colunas A–L: `DATA/HORA` (dd/mm/aaaa hh:mm:ss), `TREINADOR`, `CURSO`,
  `INÍCIO`, `LOCAL`, `ALUNO` (separados por ` / `), `RESULTADO 1`–`3`, `TUTORIA`,
  `COMENTÁRIOS`, `ANEXOS`.
- **Retificações**, colunas A–F: `DATA/HORA`, `SOLICITANTE`, `PLANILHA`, `LINHA`, `ERRO`, `CORREÇÃO`.
- **Ranking:** o GET do Apps Script de aplicações devolve
  `{ "sucesso": true, "ranking": [{ "oficial", "cas", "cfs", "total", "pontuacao" }] }`.

Se uma planilha ou um Apps Script mudar de endereço, troque em `src/config.ts` e faça push.

---

## 8. Desenvolvimento

```bash
cd tre
npm install
npm run dev          # http://localhost:5174/?as=SeuNick
npm test             # regras, roteiros, ramificações, datas, rotas
npm run typecheck
npm run build        # gera dist/ (o que vai para o GitHub Pages)
```

Parâmetros de teste (só em dev; não existem no build do fórum):

| Parâmetro | Efeito |
|---|---|
| `?as=Nick` | finge que você está logado no fórum com esse nick |
| *(padrão)* | os envios **não saem**: aparecem no painel "Dev Outbox" e uma linha falsa entra nas consultas, para a confirmação funcionar |
| `&live=1` | envia de verdade para as planilhas (**cuidado**) |
| `&fail=count` | simula a planilha fora do ar antes do envio |
| `&fail=send` | simula a queda da conexão no envio |
| `&fail=confirm` | simula um envio que nunca aparece na planilha |

As leituras (planilha e ranking) sempre usam os dados reais.

### Estrutura
```
tre/
  forum/central-tre1.html     página para colar no fórum
  legacy/                     central antiga (só referência; apagar depois da troca)
  public/tre-logo.webp        brasão (favicon e tela de carregamento)
  src/
    config.ts                 endereços, cursos, links
    content/                  roteiros (cas.json, cfs.json) e o conversor
    lib/                      blocos, ramificações, CSV, datas, texto
    services/                 planilha (gviz), aplicações, retificações, fórum, cache
    features/                 telas: home, lessons, register, rectification,
                              applications, students, ranking, auth
    components/               layout (sidebar, topbar) e UI
    dev/                      login falso e Dev Outbox (só em dev)
```
