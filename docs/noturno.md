# Trabalho noturno (agente)

Checklist de progresso do agente que trabalha sozinho no branch `claude/noturno`.
Cada execução continua do primeiro item não marcado.

## 1. Endereço do cliente com busca por CEP

- [x] Campos `zipCode`, `street`, `number`, `complement`, `district`, `city`, `state` no `Client` + migração SQL
- [x] Formulário com CEP mascarado e busca no ViaCEP (carregando, erro, não sobrescrever o digitado)
- [x] Endereço na ficha com "Abrir no mapa"
- [x] Importação CSV aceitando as colunas novas

## 2. Assistente com IA (Gemini)

- [x] Núcleo: cliente Gemini (REST), loop de function calling, ferramentas de leitura, rate limit
- [x] Ferramentas de escrita como "ação proposta" + server action de confirmação (revalida, efeitos colaterais, auditoria)
- [x] Interface: atalho no painel, painel lateral/bottom sheet, sugestões, markdown simples, cartões de confirmação
- [x] Testes (despacho, proposta → confirmação, isolamento entre empresas) com Gemini falso

## 3. Sino de notificações

- [x] Dados: estoque baixo, próximos agendamentos, amanhã sem confirmação, criados/cancelados pelo cliente, aniversariantes
- [x] Interface: sino no topbar (desktop e celular), contador, popover/bottom sheet, lido/dispensado no localStorage

## Decisões
- Endereço: CEP guardado só com dígitos; UF em maiúsculas. ~~A busca no ViaCEP só troca campos vazios~~ — substituído pelo master em 02/12 (`a1636eb`): agora o CEP manda (`addressFromCep` em `src/lib/address.ts`), trocar o CEP troca rua/bairro/cidade/UF e limpa número/complemento quando a rua muda.
- Importação: colunas reconhecidas `cep`, `rua`/`logradouro`/`endereço`, `número`/`num`, `complemento`, `bairro`, `cidade`/`município`, `uf`/`estado`. CEP sem 8 dígitos ou UF que não seja 2 letras são ignorados.
- Assistente: modelo padrão `gemini-flash-latest` (alias do Google para o Flash estável mais novo). A documentação do Google não abriu daqui (proxy), então o nome exato da versão não foi conferido; troque por `GEMINI_MODEL` se quiser fixar uma versão (ex.: `gemini-2.5-flash`).
- Assistente: REST via `fetch` (sem SDK), loop de até 6 passos por mensagem, 12 mensagens/min por usuário. O navegador manda só o texto da conversa (últimas 20); resultados de ferramentas não voltam do navegador.
- Assistente: escritas viram proposta (cartão com Confirmar/Cancelar); a confirmação (`confirmAssistantActionAction`) valida de novo com zod e contra o banco da empresa da sessão, usa as mesmas funções de `src/server/data/*`, sincroniza o Google Agenda e revalida as telas. Pelo assistente só se remarca/cancela agendamento marcado ou confirmado; nada de excluir, financeiro, estoque, configurações ou membros.
- Assistente: financeiro e relatórios só para admin (mesma regra das telas). Criar/editar cliente pelo assistente grava AuditLog (`Client`, `created`/`updated`, `source: assistant`); agendamentos já eram auditados pela camada de dados.
- Assistente: histórico só no `sessionStorage` da aba, separado por empresa.
- Sino: avisos calculados na hora, sem tabela. Atividade do cliente vem do AuditLog (autores `online-booking`, `client-portal`, `client-link`, últimas 48 h): reservou, remarcou, cancelou, confirmou. Também: atendimentos nas próximas 2 h, um resumo dos de amanhã ainda "marcados" (sem confirmação), estoque baixo e aniversariantes do dia. Cada consulta tem limite.
- Sino: novo índice `AuditLog(companyId, createdAt)` para a consulta de atividade (roda a cada minuto por pessoa logada).
- Sino: "lido" ao abrir a lista; "dispensado" pelo X ou "Limpar todos". Guardado no localStorage por empresa e usuário (com try/catch). React Query a cada 60 s, pausando com a aba oculta.
- Agenda: aceita `/agenda?data=AAAA-MM-DD&agendamento=<id>` (abre o dia e o atendimento) — é o destino dos avisos.

## Pendências
- 2027-01-02: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2027-01-01: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-12-31: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-12-30: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-12-29: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-12-28: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-12-27: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-12-26: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-12-25: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-12-24: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-12-23: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-12-22: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-12-21: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-12-20: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-12-19: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-12-18: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-12-17: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-12-16: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-12-15: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-12-14: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-12-13: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-12-12: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-12-11: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-12-10: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-12-09: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-12-08: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-12-07: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-12-06: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-12-05: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-12-04: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-12-03: manutenção. Master trouxe CEP que troca o endereço, categorias de serviço, logo por modelo de ficha e ajustes de celular (merge sem conflitos); tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` e `tests/address-from-cep.test.ts` passam, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-12-02: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` passa, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-11-27: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` passa, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-11-26: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` passa, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-11-25: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` passa, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-11-24: manutenção. Master trouxe o teste grátis de 10 dias (merge sem conflitos); tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` passa, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-11-23: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` passa, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-11-22: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` passa, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-11-21: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` passa, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-11-20: manutenção. Master trouxe as demonstrações animadas nos tutoriais e um ajuste do expediente sugerido em Profissionais (merge sem conflitos); tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` passa, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-11-19: manutenção. Master trouxe prontuário (fases 1–5), retorno do paciente no sino, pergunta de CEP nas fichas, tutoriais "Como usar", precificação e unidades de estoque. Merge com 3 conflitos:
  - `notifications.ts`/`notification-actions.ts`: mantidos o recorte do profissional (`professionalId`) e os avisos de retorno do master; o retorno também fica de fora para o login do profissional, agora pelo mesmo `professionalId` (o `isProfessional` do master foi trocado por ele, e `tests/return-reminders.test.ts` ajustado).
  - `appointments.ts`: o lado do branch era só formatação; ficou a versão do master, formatada com Prettier.
  - tsc limpo, eslint sem erros, `tests/csv.test.ts` passa, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-11-18: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` passa, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-11-17: manutenção. Master trouxe metas, registros do cliente (fotos no Supabase Storage), importação de ficha em PDF e "Meus planos" na área do cliente (merge sem conflitos); tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` passa, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-11-16: master trouxe o login do profissional (agenda/clientes só dele). Merge com 1 conflito em `sidebar.tsx` (ficou a versão do master, sem desfoque). Ajustes para respeitar o recorte do profissional:
  - Sino: profissional logado vê só avisos da própria agenda (atividade do cliente, próximas 2 h, amanhã sem confirmação) e os próprios lembretes; estoque, falta de material, aniversariantes, tarefas e orçamentos ficam de fora. Teste novo em `tests/notifications.test.ts`.
  - Assistente: bloqueado para o login do profissional (mensagem "ainda não está disponível no login do profissional"), porque as ferramentas enxergam a empresa toda. **Pendência:** recortar as ferramentas de leitura/escrita do assistente por `getOwnProfessional()` para liberar depois.
  - tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` passa; 3 arquivos do master formatados com Prettier.
- 2026-11-15: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` passa, Prettier limpo em `src`, `tests` e `prisma`.
- 2026-11-14: manutenção. Master trouxe custos de IA, pacotes/assinaturas, login da plataforma e ajustes de celular (merge sem conflitos); tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` passa, Prettier só acusa Markdown.
- 2026-11-13: manutenção. Master trouxe planos/IA, plataforma, cadastro pelo link e agenda (merge sem conflitos); tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` passa, Prettier só acusa Markdown (inclui `docs/planos-e-ia.md`, do master, não alterado).
- 2026-11-12: manutenção. Master sem novidades; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` passa, Prettier só acusa Markdown antigo.
- 2026-11-10: manutenção. Master sem novidades; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` passa, Prettier só acusa Markdown antigo.
- 2026-11-09: manutenção. Master sem novidades desde a última execução; tsc limpo, eslint sem erros (3 avisos antigos), `tests/csv.test.ts` passa. Prettier só acusa arquivos Markdown de `docs/` e o README (não alterados).
- 2026-11-07: todos os itens concluídos e o branch já estava igual ao master (PR anterior incorporado). Execução só de manutenção: tsc e eslint limpos (só avisos antigos), `tests/csv.test.ts` passa; 15 arquivos vindos do master formatados com Prettier.
- Sino/assistente: a largura em 375px foi conferida só pelo código (sem Clerk aqui não dá para abrir o painel); o topo agora tem busca, assistente, sino, tema e usuário — vale olhar num celular de verdade.
- Assistente: criar/editar cliente pelas telas normais não grava AuditLog (só pelo assistente). Avaliar se vale padronizar.

## Para o dono fazer
- Rodar `npm test -- tests/return-reminders.test.ts tests/notifications.test.ts` (merge do retorno do paciente com o recorte do profissional).
- Rodar `npm test -- tests/notifications.test.ts` (caso novo do profissional) e testar logado como profissional: o sino só mostra a agenda dele e o assistente aparece como indisponível.
- Criar a chave do Gemini em https://aistudio.google.com/apikey e cadastrar `GEMINI_API_KEY` na Vercel (Production e Preview). Opcional: `GEMINI_MODEL`.
- Rodar `npm test -- tests/assistant.test.ts` com o banco de teste.
- Testar o assistente (ícone ✦ no topo): "Como está minha agenda amanhã?", "Quem não volta há 60 dias?", "Cadastrar cliente João, 11 98888-7777", marcar/remarcar/cancelar e confirmar no cartão; logar como membro (não admin) e pedir o faturamento (deve recusar). No celular (375px) o painel abre como bottom sheet.
- Aplicar as migrações `prisma/migrations/20261014020000_add_client_address` e `20261014030000_add_audit_log_created_at_index` (`npx prisma migrate deploy`).
- Rodar `npm test -- tests/notifications.test.ts`.
- Testar o sino: fazer uma reserva pela página pública e cancelar pelo link do cliente (devem aparecer com contador); produto com quantidade ≤ mínimo; cliente com aniversário hoje; clicar num aviso de agenda abre o dia certo com o atendimento; dispensar e recarregar a página (não volta).
- Testar: cadastrar cliente com CEP (ex.: 01310-100), conferir o preenchimento, editar à mão e trocar o CEP; ver "Abrir no mapa" na ficha; importar a planilha modelo nova.
