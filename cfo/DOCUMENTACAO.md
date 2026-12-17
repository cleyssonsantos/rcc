# CFO — Central de Aplicação (v2)

> Painel do Centro de Formação de Oficiais (CFO) usado pelos professores para
> aplicar as aulas dentro do fórum (Forumeiros). Este documento descreve como
> tudo funciona: arquitetura, publicação, planilhas e o formato esperado,
> mensagens privadas, postagem no fórum, a Consulta de Aulas, a correção de
> "pulo de linha" e o ambiente de desenvolvimento.
>
> **Para quem é este doc:** o mantenedor do projeto e os líderes do grupo que
> cuidam das planilhas (seções 4, 5, 6 e 10 são as que importam para eles).
>
> Desenvolvido por **SrgCleysson**.

---

## 1. Visão geral / arquitetura

O sistema tem **4 pedaços** que vivem em lugares diferentes:

| Peça | Onde fica | Quem mantém |
|---|---|---|
| **Página do fórum** (`forum/central-aplicacao.html`, ~1 KB) | Colada **uma vez** numa página HTML do Forumeiros | Líder do CFO |
| **Sistema** (`cfo-app.js`, `cfo-app.css` e `assets/`) | GitHub Pages: `https://cleyssonsantos.github.io/rcc/cfo/` | Dev (este repo, pasta `cfo/`) |
| **Dados das aulas** (planilhas Google) | Google Sheets, lidos por um Worker e gravados por um Apps Script | Líderes do grupo |
| **Base da Consulta de Aulas** | Firebase Firestore, projeto `cfo-rcc` | Líderes do grupo |

Fluxo:

```
Navegador do professor (logado no fórum)
   │
   ├─ abre a página do fórum (central-aplicacao.html)
   │     └─ carrega cfo-app.css + cfo-app.js do GitHub Pages   ← todo o sistema (React)
   │           └─ cada tela é baixada sob demanda (assets/*.js)
   │
   ├─ LÊ planilhas:  Worker Cloudflare → Google Sheets (TSV)
   │     WORKER_URL?gid=<ID>&format=tsv
   │
   ├─ ESCREVE no histórico:  Google Apps Script (Macro) → Sheets (append_row)
   │
   ├─ CONSULTA de aulas de um aluno:  Firestore (API REST, só leitura)
   │
   └─ AÇÕES no fórum (usam a sessão logada do professor):
         /forum      → descobre quem está logado (validação)
         /privmsg    → envia mensagem privada (MP)
         /post?t=... → posta o resultado da atividade no tópico 38888
```

**Pontos-chave:**
- O sistema não tem banco próprio: lê planilhas e o Firestore, grava no
  histórico pela Macro e aciona o próprio fórum com a sessão do professor.
- As chamadas `/forum`, `/privmsg` e `/post` são relativas ao domínio da
  página. Por isso, **em produção, o sistema só funciona dentro do fórum**.
- A página do fórum **não muda** a cada atualização: ela sempre aponta para
  `cfo-app.js`/`cfo-app.css`, que têm nome fixo.

---

## 2. Publicação (deploy)

### Como uma atualização chega aos professores
1. O dev faz push na branch `main` com mudanças em `cfo/**`.
2. O GitHub Action `.github/workflows/deploy-pages.yml` roda: `npm ci`,
   typecheck, testes e build. Se algo falhar, **nada é publicado**.
   O mesmo workflow também publica a Central TRE.1 (`tre/`, em `/rcc/tre/`),
   porque o GitHub Pages é um site só por repositório: um erro de build na TRE
   também segura a publicação do CFO (e vice-versa).
3. O conteúdo de `cfo/dist/` é publicado no GitHub Pages, em `/rcc/cfo/`.
4. Em até ~10 minutos (cache do GitHub Pages), quem abrir a central recebe a
   versão nova. Ninguém precisa mexer no fórum.

Proteção: se alguém estiver com a versão anterior aberta e uma tela antiga não
existir mais no servidor, a página recarrega sozinha uma vez.

### Configuração única (já feita uma vez, não precisa repetir)
- Repositório `cleyssonsantos/rcc` **público** (requisito do GitHub Pages grátis).
- GitHub → Settings → Pages → Source: **GitHub Actions**.

### A página do fórum
`forum/central-aplicacao.html` é o que o líder cola no Forumeiros (painel de
administração → página HTML). Ao criar a página, **desmarcar o uso do
cabeçalho/rodapé do fórum**, para a central ocupar a tela inteira.

Para conferir se a publicação está no ar:
`https://cleyssonsantos.github.io/rcc/cfo/cfo-app.js` deve abrir (código minificado).

### Versão de demonstração (sem login)
`https://cleyssonsantos.github.io/rcc/cfo/demo/` abre a central fora do fórum,
sem login, para quem quiser conhecer o sistema. Ela é gerada pelo mesmo deploy
(`npm run build:demo`, pasta `dist-demo/`) e **não altera** o `cfo-app.js` que o
fórum usa.

- Entra como "Visitante". `?as=Nick` mostra as estatísticas de um nick.
- Mostra o selo "Demonstração" no topo.
- **Nada é enviado.** Planilha, MPs e postagens no fórum vão para o painel
  "Prévia de envios", na borda direita, que mostra exatamente o que seria enviado.
- **Roteiros das aulas ocultos:** o texto de cada linha (inclusive Procedimentos
  Iniciais e MPs) chega na tela trocado por letras aleatórias e ainda aparece
  desfocado (`src/lib/demoMask.ts`). Não é só um blur, então "inspecionar
  elemento" não revela nada. Só os títulos das ramificações ("Método via Slide",
  "Aprovação"…) ficam como estão, porque a verificação de pulo de linha depende deles.
- O histórico, o ranking, o Manual e a Consulta continuam **reais** (lidos ao vivo
  das planilhas e do Firebase). Quem tiver o link vê esse conteúdo.

**Como tirar a demo do ar:** no `.github/workflows/deploy-pages.yml`, apague a
linha `npm run build:demo` e a linha do `cp ... dist-demo`, e faça push.

---

## 3. Como funciona o login (validação no Forumeiros)

Em `src/hooks/useAuth.ts`:

1. **Quem está logado:** `fetch("/forum")` e busca no HTML
   `_userdata["username"]="<nick>"`. Isso só existe se o professor estiver
   **logado no fórum**. Sem isso → "Acesso negado / Falha na identificação".
2. **Tem permissão?** Baixa a planilha `GID.auth` e procura o nick (sem
   diferenciar maiúsculas). Não achou → "Acesso negado / Sem credenciais".
3. O usuário fica guardado no navegador (`cfo_user`), então quem já entrou uma
   vez vê a central na hora, e a validação roda em segundo plano.
4. **Revalidação:** a cada 30s e sempre que o professor volta para a aba. Se
   deslogou ou trocou de nick, a sessão é encerrada. Com a aba escondida, não
   revalida; falha de rede não derruba ninguém.

### Planilha de autorizados (`GID.auth`)
Cada linha pode ter dois pares (padrão + especial):

| Col | Conteúdo |
|---|---|
| A | Cargo (role) |
| B | Nick autorizado |
| C | Órgão (cargo alternativo) |
| D | Nick autorizado (especial) |

O nick logado é comparado com a **coluna B** (cargo = A) **ou** com a
**coluna D** (cargo = C; vazio vira "Membro Especial"). O cargo é só rótulo:
todo autorizado tem acesso total.

> **Não quebrar:** manter o nick na coluna B (ou D). Tirar o nick de lá = a
> pessoa perde o acesso.

---

## 4. Planilhas e formato esperado (o que NÃO pode mudar)

Todas são lidas como **TSV** (separado por TAB). O parser usa a **posição das
colunas** (A, B, C...), então **a ordem das colunas importa**. Renomear o
cabeçalho não quebra; **trocar a ordem das colunas quebra**.

Os `gid` ficam em `src/config.ts`:

| Constante | gid | Conteúdo |
|---|---|---|
| `GID.auth` | `1512246214` | Lista de autorizados |
| `GID.history` | `552818815` | Histórico de aulas aplicadas |
| `GID.ranking` | `726989113` | Ranking (A1:G) |
| `GID.manual` | `2125629446` | Manual do Professor |
| `GID.slideshow` | `661060277` | Imagens do slideshow do Início |
| `GID.notices` | `1523373356` | Quadro de avisos do Início |
| `GID.initProcedures` | `182309842` | "Procedimentos Iniciais" (topo de toda aula) |

As **aulas** ficam em `CLASSES` (cada uma com seu `gid`):

| id interno | Nome | gid | Nota máxima |
|---|---|---|---|
| `admin` | Administração e Tecnologia do Fórum | `0` | 6 |
| `mil_sci` | Ciências Militares | `971998757` | 5 |
| `mil_career` | Carreira Militar | `303472444` | 5 |
| `practice` | Práticas Militares e Legislação | `1700831677` | 4 |

> O `gid` identifica a **aba** dentro da planilha do Google. Se a aba for
> movida para outra planilha ou recriada, o `gid` muda e **quebra**.

### 4.1. Conteúdo das aulas (`gid` de cada aula), a mais sensível
Cada linha = um "bloco" do roteiro:

| Col | Significado |
|---|---|
| A | **tag** (tipo do bloco; ver seção 5) |
| B | **conteúdo** (texto / assunto da MP / título) |
| C | **extra** (corpo da MP; na maioria das tags fica vazio) |

Regras:
- A coluna A (tag) **tem que ser uma tag conhecida** (seção 5). Tag vazia = linha ignorada.
- A ordem das linhas **é a ordem em que o professor vai clicar** (sequência).
- Blocos `s1…s2` e `s3…s4` são "spoilers" (abrem/fecham). **Todo `s1` precisa
  de um `s2` fechando**, e todo `s3` de um `s4`.

### 4.2. Histórico (`GID.history`), leitura
Usado no Relatório de Aulas e nos números do Início:

| Col | Campo |
|---|---|
| A | Fim |
| B | Início |
| C | Aula aplicada |
| D | Tipo (Aula/Atividade); para ADM vira "Aula - Tipo" |
| E | Professor(a) |
| F | Aluno(s) |
| I | Status/Veredito |

### 4.3. Histórico, escrita (o que o Formulário grava)
O Formulário de Postagem envia para a **Macro** uma linha por aluno com estas
chaves (devem bater com as colunas da planilha de respostas):

```
Carimbo de data/hora | Início | Aula aplicada | Tipo | Professor(a) |
Aluno(a) | Envio da atividade | Comentários/Observações | Status | Pontuação
```

- **Aula:** `Início` = horário informado, `Envio da atividade` = espaço,
  `Pontuação` = nota, `Status` = Aprovado/Reprovado.
- **Atividade (só ADM):** `Início` = `-`, `Envio da atividade` = Sim/Não,
  `Pontuação` vazia, `Status` = "Aprovado na Atividade"/"Reprovado na Atividade".

### 4.4. Ranking (`GID.ranking`)
Lê `A1:G`. **Linha 1 = cabeçalhos**, demais linhas = dados (7 colunas). A linha
do professor logado ganha destaque e a marca "(eu)".

### 4.5. Avisos (`GID.notices`)
Usa **a linha 2**: coluna A = título, coluna B = mensagem.

### 4.6. Slideshow (`GID.slideshow`)
Coluna A de cada linha = **URL da imagem** (precisa começar com `http`). Troca a
cada 6 segundos.

### 4.7. Procedimentos Iniciais (`GID.initProcedures`)
Coluna A de cada linha = um texto. Entra no topo de **toda** aula como caixa de
atenção, sob o título "Procedimentos Iniciais".

### 4.8. Manual do Professor (`GID.manual`)
Mesmo formato do conteúdo (tag/B/C), com as tags de manual (prefixo `m`).

---

## 5. Linguagem de tags do conteúdo (coluna A)

**Só `line`, `title` e `p` são "clicáveis"**: entram na sequência, na barra de
progresso e na verificação de pulo de linha. As demais são visuais/estruturais.

### Tags de aula (as que os roteiros usam)
| Tag | O que faz | Clicável? |
|---|---|---|
| `title` | Título de seção (ex.: `[INTRODUÇÃO]`); também aparece no sumário lateral | ✅ |
| `line` | Linha de fala/roteiro (o professor copia) | ✅ |
| `p` | Pergunta (do teste teórico) | ✅ |
| `rep` | Resposta da pergunta (aparece junto do `p`) | ❌ |
| `att` | Caixa de aviso ("➜ Aguarde...") | ❌ |
| `mp` | **Mensagem privada** (B = assunto, C = corpo); ver seção 6 | ❌ |
| `br` | Espaço pequeno | ❌ |
| `mbr` | Espaço maior | ❌ |
| `s1` / `s2` | Abre / fecha um spoiler nível 1 (B do `s1` = título) | ❌ |
| `s3` / `s4` | Abre / fecha um spoiler nível 2 (aninhado) | ❌ |

### Tags do Manual / Procedimentos (prefixo `m`)
| Tag | O que faz |
|---|---|
| `mt` | Título grande (também aparece no índice lateral do manual) |
| `mst` | Subtítulo |
| `mtxt` | Parágrafo |
| `minfo` | Caixa azul "Nota Didática" |
| `malert` | Caixa vermelha "Ponto de Atenção" |
| `att1` | Caixa de atenção (usada nos Procedimentos Iniciais) |
| `mex` | Exemplo (vários `mex` seguidos viram uma lista "Exemplos") |
| `mlist` | Item de lista com ✓ |
| `mpoin` | Item de lista com bolinha |
| `mpoin2` | Item de lista sem marcador |

> **Dica para os líderes:** para mudar o texto de uma fala, edite só a
> **coluna B** da linha. Não mexa na **coluna A** (tag) nem apague `s2`/`s4` de
> fechamento. Para adicionar uma fala nova, insira uma linha com tag `line`.

### Formatação do texto (BBCode)
Dentro do conteúdo (colunas B/C) usa-se **BBCode** (`[b]`, `[center]`,
`[color=red]`, `[img]`, `[url=...]`...). O sistema converte na hora de exibir;
links só abrem se forem `http(s)`, `mailto`, `#` ou relativos. O placeholder
`{USERNAME}` é trocado pelo nick do professor logado.

---

## 6. Mensagens privadas (MP)

### 6.1. MPs dos roteiros (linha `mp` da planilha)
**O conteúdo está na própria planilha da aula**, na linha com tag `mp`:

- **Coluna B** = assunto (ex.: `[CFO] Apostila - Administração`)
- **Coluna C** = **corpo completo da MP, em BBCode**

Como é enviada (`src/features/lessons/PrivateMessageBlock.tsx` →
`src/services/forum.ts`):
1. O professor digita o(s) nick(s). Vários = separados por `/`.
2. O sistema faz `GET /privmsg?mode=post`, lê os campos ocultos do formulário
   do fórum e faz `POST` com `username`, `subject` (col. B) e `message` (col. C).
3. Entre destinatários há **espera anti-spam de 10s**, com contagem na tela.
4. No fim, avisa quem recebeu e quem falhou, com "Tentar novamente".

> A MP chega com **exatamente o BBCode da coluna C**. Para mudar texto ou visual,
> edite a coluna C daquela linha `mp`.

### 6.2. MPs de aprovação/reprovação de atividade (modelos do sistema)
Ficam no próprio projeto, em `src/templates/` (antes vinham de outro repositório):

| Arquivo | Quando é usada | Assunto |
|---|---|---|
| `mp-aprovacao.txt` | Ferramenta de Correção → "Enviar MP de aprovação" | `[CFO] Aprovação na Atividade` |
| `mp-reprovacao.txt` | Ferramenta de Correção → "Enviar MP de reprovação" | `[CFO] Reprovação na Atividade` |
| `mp-atividade-insatisfatoria.txt` | Formulário, atividade de ADM com "Enviou a atividade? Não" | `[CFO] Reprovação na Atividade` |

`{MOTIVOS}` (aprovação/reprovação) é trocado pelo resultado da correção, por
exemplo "Faltou o uso de Tabela e Cor.". Para mudar o texto desses modelos,
edite o `.txt` e publique (seção 2).

> Observação: os modelos têm `{USERNAME}`, que **não é trocado** (já era assim
> na versão antiga). Se quiser o nick do aluno ali, é uma mudança pequena no
> envio.

---

## 7. Postagem no fórum (tópico 38888)

A Ferramenta de Correção tem o botão **"Postar no fórum"**:
`GET /post?t=38888&mode=reply`, lê o formulário e faz `POST` com o resultado
da atividade (professor, aluno, veredito, motivos e o BBCode do aluno dentro de
um spoiler).

`38888` é o **id do tópico** de registro (`FORUM_REPORT_TOPIC_ID` em
`src/config.ts`). Se o tópico for trancado ou apagado, a postagem falha com
"Tópico inexistente ou trancado".

---

## 8. Consulta de Aulas (integrada à central)

Antes era uma página separada; agora é a tela **Consultar Aluno**, disponível
só para professores logados. Também dá para chegar nela:
- pela busca **"Consultar aluno…"** no topo, em qualquer tela (atalho `Ctrl+K`);
- clicando no nome de um aluno no Relatório de Aulas ou no Início;
- pelo botão **"Ver histórico"** no Formulário e na Correção;
- pelo link direto `#consulta/<nick>`.

Dados (Firestore `cfo-rcc`, só leitura, via API REST):
- `classAttendances` onde `studentKey` = nick em minúsculas, ordenado por
  `classDate` (mais recente primeiro), até 200 registros. Agrupado pelas 4
  disciplinas (o campo `class` precisa ter o nome exato da disciplina).
- `evaluations` onde `evaluatedKey` = nick em minúsculas, ordenado por
  `evaluationDate`: "Avaliação Final".

Se a aula não aparecer, a tela indica o backup:
`https://www.policiarcc.com/t36929-cfo-registro-de-aulas`.

---

## 9. A correção de "pulo de linha" (ramificações)

### Problema
A verificação de sequência considerava **todas** as linhas clicáveis da aula.
Em aulas com caminhos **mutuamente exclusivos** (método via slide × clássico;
aprovado × reprovado) ou **opcionais** (caso tenha mais de um aluno), seguir um
caminho marcava o outro como "pulado" e disparava **"Pulo de linhas
detectado!"** sem motivo.

### Solução
Nos **pontos de ramificação** aparecem botões de escolha. Só as linhas do
**caminho escolhido** entram na verificação; o caminho não escolhido continua
visível, esmaecido.

Código: `src/lib/branches.ts` (configuração e análise) e
`src/features/lessons/ContentRenderer.tsx` (sequência e tela).

| Aula | Ramificações |
|---|---|
| `admin` | Método (slide/clássico) · Mais de um aluno · Veredito (aprovado/reprovado) |
| `mil_sci` | Método · Mais de um aluno · Veredito |
| `mil_career` | Método · Mais de um aluno · Veredito |
| `practice` | Apenas Veredito (na conclusão) |

**Como as decisões são reconhecidas:** pelo **título do bloco `s1`** na
planilha. Os matchers (texto normalizado: sem acento, sem colchete, minúsculo) são:
- `metodo via slide`  ← `[MÉTODO VIA SLIDE]`
- `metodo classico`   ← `[MÉTODO CLÁSSICO]`
- `caso tenha mais de 01 aluno`
- `aprovacao`         ← `APROVAÇÃO`
- `reprovacao`        ← `REPROVAÇÃO`

> ⚠️ **Se um líder renomear esses títulos de bloco na planilha**, o casamento
> quebra e o bloco volta a entrar na sequência (o falso "pulo de linha" volta).
> Para aceitar um título novo, basta ajustar o `match` em `src/lib/branches.ts`.

Para usar em uma aula nova: garanta os títulos dos blocos `s1` e adicione a aula
em `LESSON_BRANCHES`, ex.: `nova_aula: [BRANCH_METODO, BRANCH_VEREDITO]`.

---

## 10. Regras de ouro para os líderes (planilhas)

1. **Não mude a ordem das colunas** (A/B/C...). O painel lê por posição.
2. **Coluna A = tag.** Use só as tags da seção 5. Não invente tag nova.
3. **Todo `s1` precisa de `s2`; todo `s3` precisa de `s4`.** Não apague os fechamentos.
4. **Não renomeie** os títulos de bloco usados nas ramificações (seção 9):
   `[MÉTODO VIA SLIDE]`, `[MÉTODO CLÁSSICO]`, `Caso tenha mais de 01 aluno`,
   `APROVAÇÃO`, `REPROVAÇÃO`. Se precisar renomear, avise o dev.
5. **MP de roteiro:** texto e visual ficam na **coluna C** da linha `mp`, em BBCode.
6. **Nunca remova** um nick autorizado da planilha de autorizados sem querer tirar o acesso.
7. **Não recrie abas** (muda o `gid` e quebra o vínculo com o painel).
8. **Consulta:** o campo `class` no Firestore precisa ter o nome exato da
   disciplina, senão o registro aparece em "Outros registros".

---

## 11. Desenvolvimento

### Requisitos
Node 24 (via nvm, sem sudo):
```bash
export NVM_DIR="$HOME/.nvm"; . "$NVM_DIR/nvm.sh"
cd cfo && npm install
```

### Comandos
| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor local com recarga automática em `http://localhost:5173/` |
| `npm run typecheck` | Checagem de tipos (TypeScript) |
| `npm test` | Testes da lógica (parser, sequência, payloads, correção...) |
| `npm run build` | Gera `dist/` (o que vai para o GitHub Pages) |
| `npm run preview` | Serve o `dist/` em `http://localhost:4173/` |

### Login de dev e envios simulados
Abra `http://localhost:5173/?as=SeuNick`. Parâmetros extras:

| Parâmetro | Efeito |
|---|---|
| `as=Nick` | Finge que você está logado no fórum e autorizado na planilha |
| `role=Cargo` | Cargo exibido (padrão "Comandante (DEV)") |
| `fast=1` | Anti-spam de 1s em vez de 10s |
| `fail=Nick1,Nick2` | As MPs para esses nicks falham (testar falha parcial) |
| `live=1` | **Envia de verdade** MP, postagem e planilha (cuidado!) |

Sem `live=1`, **nada sai do computador**: MPs, postagens no fórum e linhas da
planilha são interceptadas e aparecem no painel **Dev Outbox** (canto inferior
esquerdo), com o BBCode/JSON exato que seria enviado. Leituras (planilhas e
Consulta) usam os dados reais. O shim (`src/dev/devShim.ts`) só existe em dev e
não entra no build.

> No localhost as imagens do imgur só carregam porque o `index.html` de dev usa
> `no-referrer` (o imgur recusa localhost). No fórum funcionam normalmente.

### Tecnologias
Vite + React 19 + TypeScript + Tailwind CSS v4, ícones `lucide-react` (só os
usados) e fontes self-hosted (Inter, Oswald, Merriweather). Build com nomes de
entrada fixos (`cfo-app.js`/`cfo-app.css`), telas carregadas sob demanda e
cache de sessão para as planilhas.

---

## 12. Mapa do código (`cfo/`)

| Assunto | Onde |
|---|---|
| URLs, GIDs, aulas, notas máximas, créditos | `src/config.ts` |
| Leitura das planilhas (Worker) e parsers | `src/services/sheets.ts` |
| Cache de sessão das consultas | `src/services/cache.ts` |
| Login no fórum, MP, postagem no tópico | `src/services/forum.ts` |
| Gravação no histórico (Macro) | `src/services/macro.ts` |
| Consulta de Aulas (Firestore REST) | `src/services/firestore.ts` |
| Parser do roteiro (tags, spoilers, sequência) | `src/lib/blocks.ts` |
| Ramificações | `src/lib/branches.ts` |
| BBCode → texto formatado | `src/lib/bbcode.ts`, `src/components/RichText.tsx` |
| Modelos de MP e post do fórum | `src/templates/` |
| Login / sessão | `src/hooks/useAuth.ts`, `src/features/auth/AuthScreen.tsx` |
| Layout (sidebar, topo, rodapé) | `src/components/layout/` |
| Início (dashboard) | `src/features/home/` |
| Aulas e player do roteiro | `src/features/lessons/` |
| Formulário de Postagem | `src/features/report/` |
| Relatório de Aulas e Ranking | `src/features/history/` |
| Ferramenta de Correção | `src/features/correction/` |
| Manual do Professor | `src/features/manual/` |
| Consulta de Aulas | `src/features/students/` |
| Rotas (`#classes`, `#report`, `#consulta/<nick>`...) | `src/nav.ts`, `src/hooks/useHashRoute.ts` |
| Página para colar no Forumeiros | `forum/central-aplicacao.html` |
| Publicação no GitHub Pages | `../.github/workflows/deploy-pages.yml` |
| Código antigo (referência até a virada) | `legacy/` |

### Rotas
`#` (Início) · `#classes` · `#classes/<aula>` · `#report` · `#history` ·
`#history/ranking` · `#correction` · `#manual` · `#consulta` · `#consulta/<nick>`.
As rotas antigas continuam funcionando, então links já postados no fórum não quebram.
