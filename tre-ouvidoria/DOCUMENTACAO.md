# Ouvidoria dos Treinadores

Página onde os treinadores enviam **correções**, **sugestões** e **projetos** para a Companhia dos Treinadores. Ela monta a proposta no **modelo de postagem oficial** da ouvidoria e faz uma de duas coisas:
- posta como resposta no tópico da ouvidoria;
- se a proposta for sigilosa, manda MP ao Ministério dos Treinadores.

Tudo é feito com a conta de quem está logado no fórum.

Desenvolvido por SrgCleysson.

- Demonstração (dados fictícios): `https://cleyssonsantos.github.io/rcc/tre/ouvidoria/demo/` (para entrar com outro nick: `?as=SeuNick`)
- Arquivo para colar no fórum: [`forum/tre-ouvidoria.html`](forum/tre-ouvidoria.html)

---

## Configuração para o fórum (depois da aprovação)

A demonstração funciona sozinha, com tópico, propostas e Ministério fictícios. Para a versão do fórum funcionar de verdade, faça estes passos **uma vez**, na ordem.

### 1. Tópico da ouvidoria (obrigatório)

1. Abra o tópico da ouvidoria dos treinadores no fórum e copie o endereço. Exemplo: `https://www.policiarcc.com/t12345-tre-ouvidoria`.
2. Em [`src/config.ts`](src/config.ts), troque:
   ```ts
   const FORUM_TOPIC: TopicConfig | null = null;
   ```
   por (com o número e o caminho reais):
   ```ts
   const FORUM_TOPIC: TopicConfig | null = { id: 12345, path: '/t12345-tre-ouvidoria' };
   ```
3. Faça commit e push na `main`. O deploy é automático.

Enquanto isso não for feito, a página abre e deixa montar a proposta, mas mostra "Ouvidoria ainda não configurada" e o envio fica bloqueado.

### 2. Planilha do Ministério dos Treinadores (para propostas sigilosas)

As propostas sigilosas vão por MP para os nicks dessa planilha. Se a planilha não estiver configurada, a opção "Sigilosa" mostra um aviso e não envia.

1. Crie uma planilha no Google Sheets. O ideal é que ela seja da liderança da TRE, porque é quem vai manter a lista.
2. Renomeie a aba para exatamente **`Ministério`** (com acento).
3. Preencha assim:

   | | A | B |
   |---|---|---|
   | **1** | Nick | Cargo |
   | **2** | NickDoMinistro | Ministro dos Treinadores |
   | **3** | NickDoVice | Vice-ministro |

   A linha 1 é o cabeçalho. A coluna A leva o nick exato do fórum. A coluna B (cargo) é opcional e só aparece na tela.
4. Compartilhe a planilha: **Compartilhar → Acesso geral → "Qualquer pessoa com o link" → Leitor**.
5. Copie o **ID** da planilha, que é o trecho entre `/d/` e `/edit` no endereço:
   `https://docs.google.com/spreadsheets/d/`**`1AbC...xyz`**`/edit`
6. Em [`src/config.ts`](src/config.ts), coloque o ID em `MINISTRY_SHEET`:
   ```ts
   export const MINISTRY_SHEET = { id: SIMULATED ? 'demo-ministerio' : '1AbC...xyz', tab: 'Ministério' };
   ```
7. Faça commit e push.

Depois disso, **trocar o Ministério é só editar a planilha**: a página lê a lista sempre que é aberta, sem precisar mexer no código.

Alternativa sem planilha: deixar o `id` vazio e colocar os nicks fixos em `MINISTRY_FALLBACK`. Nesse caso, cada troca de Ministério exige mudar o código.

### 3. Aviso no tópico para propostas sigilosas (decidir com o Ministério)

A regra do tópico diz que a proposta sigilosa vai por MP com o título `[TRE] Ouvidoria - Ordem: "número da ordem"`. Para o número de ordem não ser repetido por outra pessoa, a página **também posta no tópico um aviso sem o conteúdo**:

```
[b]Nickname:[/b] Nick
[b]Ordem:[/b] 08
[b]Tipo de envio: [/b]( ) Projeto ( ) Sugestão (X) Correção
[b]Tema: [/b]...
[b]Proposta:[/b] Enviada por MP ao Ministério dos Treinadores, por conter conteúdo sigiloso.

[b]Veredito:[/b] Aguardando análise.
```

Se o Ministério preferir **só a MP**, sem aviso no tópico, troque em `src/config.ts`:
```ts
export const PUBLIC_NOTICE_FOR_MP = false;
```

### 4. Colocar no fórum

1. No Forumeiros, crie uma página HTML (Painel → Módulos → Páginas HTML) **sem o cabeçalho e o rodapé do fórum**.
2. Cole o conteúdo de [`forum/tre-ouvidoria.html`](forum/tre-ouvidoria.html).
3. **Teste primeiro numa página oculta**, porque o envio é real. Confira:
   - a "Ordem" sugerida é a última do tópico + 1;
   - "Últimas propostas" mostra as propostas reais com os vereditos certos;
   - um envio de teste aparece no tópico no formato do modelo (depois, apague o post);
   - se possível, um envio sigiloso de teste chega por MP ao Ministério.
4. Depois de colado, o arquivo **nunca precisa mudar**. Cada push na `main` publica a versão nova, e o fórum a recebe em até ~10 minutos.

### 5. Sugestão para o tópico

O modelo do primeiro post do tópico só tem `( ) Projeto ( ) Sugestão`, mas as orientações já falam em correções. Vale atualizar o modelo para `( ) Projeto ( ) Sugestão ( ) Correção`, igual ao que a página gera, e colocar no tópico o link para a página da ouvidoria.

---

## Como funciona

**Login.** O nick vem de `_userdata["username"]` em `/forum`, como nas centrais. Visitantes veem um botão para entrar no fórum. O autor principal é sempre o nick logado. Coautores podem ser adicionados (até 5) e saem separados por " / ", como manda a regra.

**Tipos.** Correção, Sugestão e Projeto, com os critérios do tópico mostrados na tela.
- Projeto aprovado rende **20 medalhas temporárias**.
- Correções e sugestões não geram medalhas, mas contam para o perfil.

**Formato do post.** É o modelo oficial. A única diferença é que a linha "Tipo de envio" ganhou "( ) Correção" no fim:
```
[b]Nickname:[/b] Nick1 / Nick2
[b]Ordem:[/b] 08
[b]Tipo de envio: [/b]( ) Projeto ( ) Sugestão (X) Correção
[b]Tema: [/b]Breve resumo da proposta.
[b]Proposta:[/b] Descrição da proposta e anexos.

[b]Veredito:[/b] Aguardando análise.
```

**Ordem.**
- A página lê `/t<id>-...?view=newest` e procura o maior "Ordem: N" para sugerir o próximo número.
- Se a última página tiver poucas propostas, ela lê até 2 páginas anteriores.
- O número sai com a mesma quantidade de dígitos usada no tópico: depois do `07` vem o `08`. Sem nenhum número no tópico, o padrão é 2 dígitos, como no exemplo da regra.
- Dá para editar o número à mão.
- Antes de enviar, a página **relê o tópico**. Se alguém postou nesse meio tempo, o número é atualizado e isso é avisado.
- Se uma tentativa anterior falhou mas o número dela já aparece no tópico, a página avisa para não duplicar.

**Últimas propostas e vereditos.**
- A página mostra as 6 propostas mais recentes do tópico com o veredito de cada uma, e destaca as do usuário.
- A leitura é feita pelo texto dos posts, então não depende do tema do fórum. Cada proposta começa em "Nickname:".
- O veredito é o último "Veredito:" da proposta. Por isso funcionam os dois jeitos de responder: editar o post original, ou citar a proposta e escrever "Veredito: Aprovado." depois.
- Palavras reconhecidas:
  - **Aprovado:** aprovado, deferido ou aceito.
  - **Reprovado:** reprovado, negado, indeferido, recusado ou arquivado.
  - **Aguardando:** "aguardando" ou "análise".
  - Qualquer outro texto aparece do jeito que está escrito.

**Proposta sigilosa.**
- Manda uma MP para cada membro do Ministério, com o título `[TRE] Ouvidoria - Ordem: 08` e a proposta completa.
- Espera 10 segundos entre uma MP e outra (anti-flood do fórum).
- Depois posta o aviso no tópico (veja o passo 3 da configuração).
- Se alguma MP falhar, a tela de sucesso diz para quem mandar manualmente.
- Ao tentar de novo, as MPs já entregues não são reenviadas.

**Editor e prévia.**
- Barra de BBCode completa, com os atalhos `Ctrl+B`, `Ctrl+I` e `Ctrl+U` e o `Ctrl+Z` funcionando.
- Um modelo pronto para cada tipo.
- Prévia ao vivo do post e da MP, como vão aparecer no fórum.
- A prévia não usa `innerHTML`: o texto digitado nunca vira HTML.

**Rascunho.** Fica salvo no navegador (`localStorage`, chave `tre_ouvidoria_rascunho`) e é apagado depois do envio.

---

## Desenvolvimento

Requer Node 24 (`nvm use 24`).

```bash
npm install
npm run dev          # http://localhost:5176/?as=SeuNick
npm run typecheck
npm test
npm run build        # dist/       → fórum
npm run build:demo   # dist-demo/  → demonstração
```

Em dev e na demonstração, o fórum e a planilha são simulados por [`src/dev/devShim.ts`](src/dev/devShim.ts), com dados fictícios: tópico, propostas, vereditos e Ministério. Os posts e MPs ficam no painel "Dev Outbox" / "Prévia de envios". Parâmetros:

| Parâmetro | Efeito |
|---|---|
| `?as=Nick` | entra logado com esse nick |
| `?order=N` | última ordem simulada (padrão 7) |
| `?fail=order` | o tópico não abre |
| `?fail=none` | o tópico não tem propostas |
| `?fail=race` | alguém posta enquanto você escreve |
| `?fail=ministry` | a planilha do Ministério não abre |
| `?fail=mp` | a 2ª MP falha |
| `?fail=send` | a postagem cai na rede |
| `?fail=flood` | o fórum responde "flood" |

Os valores de `fail` podem ser combinados, separados por vírgula: `?fail=race,mp`.

## Estrutura

```
forum/tre-ouvidoria.html   ← o que se cola no Forumeiros
src/
  config.ts                ← tópico, planilha do Ministério, aviso de MP (itens CONFIGURAR)
  lib/proposal.ts          ← tipos, validação, BBCode do modelo, leitura da ordem e dos vereditos
  lib/bbcode.ts            ← parser de BBCode da prévia (seguro)
  lib/editor.ts            ← operações da barra de formatação
  services/forum.ts        ← login, leitura do tópico, postagem, MP
  services/ministry.ts     ← leitura da planilha do Ministério
  features/ouvidoria/      ← página (cabeçalho, etapas, editor, prévia, envio, últimas propostas)
  dev/                     ← simulação do fórum (só dev e demo)
```

O deploy é feito pelo workflow compartilhado [`../.github/workflows/deploy-pages.yml`](../.github/workflows/deploy-pages.yml), que publica todos os projetos do repositório juntos.
