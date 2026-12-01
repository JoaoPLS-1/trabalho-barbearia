# Verificação de entrega da barbearia

Em 30/11/2026, a candidata da parte 9 passou nas verificações locais abaixo: 237 testes, builds, tipagem e lint. A validação usa Windows, Node 22.22.3, MySQL 8.4.0 e o Chromium instalado pelo Playwright. Os comandos de instalação e configuração estão no [README](README.md).

## Resultados reproduzíveis

| Verificação | Comando na raiz | Resultado |
| --- | --- | --- |
| Dependências | `npm ci` | Instalação pelo lockfile em clone isolado; 0 vulnerabilidades reportadas nessa execução |
| Cliente Prisma | `npm run db:generate` | Gerado |
| API | `npm run typecheck` e `npm run build` | Passaram |
| Front | `npm run typecheck:web` e `npm run build:web` | Passaram |
| Lint | `npm run lint`, `npm run lint:tools`, `npm run lint:web` | Passaram; mesmos diretórios verificados em uma chamada conjunta |
| Unitários da API | `npm test` | 80 passaram |
| HTTP com persistência substituída | `npm run test:e2e` | 72 passaram |
| Unitários do front | `npm run test:web` | 23 passaram |
| Navegador com dados isolados | `npm run test:web:e2e` | 33 passaram |
| Integração com MySQL real | `npm run test:integration` | 27 passaram |
| Navegador com API e MySQL reais | `npm run test:acceptance` | 2 passaram, também a partir do clone isolado |

O clone local foi criado a partir de `4773313`, com as alterações candidatas da parte 9 copiadas por cima. Dependências, código gerado e arquivos de ambiente não foram copiados: `npm ci`, geração, builds e testes foram executados nesse ambiente. Na execução MySQL do clone, as conexões locais foram fornecidas somente pelo ambiente do processo, sem gravar credenciais na cópia. Isso verifica a instalação da candidata, antes de sua publicação no Git.

As cinco migrações já aplicadas no banco exclusivo de testes foram reconhecidas sem pendências. A aplicação inicial dessas migrações em bancos novos e a repetição do seed foram verificadas em 26/11/2026, conforme o README.

## Critérios exercitados

| Critério | Evidência automatizada |
| --- | --- |
| Escolha obrigatória de empresa e troca de contexto | `frontend/e2e/app.spec.ts`, `frontend/e2e/integracao.spec.ts` e ensaio MySQL |
| Cadastros, telefone duplicado e preservação de formulário | `test/cadastros.e2e-spec.ts`, `frontend/e2e/cadastros.spec.ts` |
| Disponibilidade, duração total e valor com centavos | `test/agenda.integration-spec.ts` e reserva de dois serviços no ensaio MySQL |
| Concorrência, idempotência e rollback | `test/agenda.integration-spec.ts`, usando transações MySQL reais |
| Recuperação após resposta perdida | `frontend/e2e/reservas.spec.ts` e `frontend/e2e/finalizacao.spec.ts` |
| Preço contratado preservado após mudar o catálogo | Ensaio MySQL: reserva de R$ 65,10, edição de serviço para R$ 45,90 e detalhe mantendo R$ 40,10 |
| Conclusão, cancelamento, falta e pendências antigas | Suítes de agenda/finalização e conclusão de pendência antiga no ensaio MySQL |
| Desativação com reservas ainda pendentes | Ensaio MySQL confirma aviso antes de desativar Bruno Almeida |
| Isolamento entre empresas | `test/contexto.integration-spec.ts`; ensaio MySQL pesquisa cliente na outra empresa e recusa seu histórico |
| Celular | Ensaio a 390 × 844: nome completo da empresa, menu, histórico e ausência de rolagem horizontal |
| Seed que preserva alterações e recusa colisões | `test/seed.integration-spec.ts` |

O ensaio MySQL usa a interface React, a API NestJS e Prisma sem interceptar respostas ou substituir persistência. Ele cria e remove somente seu namespace no banco `_test`; as suítes MySQL devem ser executadas em sequência. Os testes de navegador sem SQL continuam separados e não comprovam locks ou migrações.

## Correção de usabilidade

O cabeçalho do celular cortava nomes longos de empresas com reticências. Agora permite quebra de linha e altura suficiente para mostrar o contexto completo. A captura e a verificação de largura no ensaio cobrem essa alteração. No desktop, o nome completo também está disponível no título do elemento.

## Preservação dos dados locais

Após as verificações, o banco de demonstração `barbearia_trabalho_demo` manteve 2 empresas, 6 clientes, 6 profissionais, 8 serviços, 12 atendimentos e 14 itens contratados. As situações permaneceram em 6 agendados, 2 concluídos, 2 cancelados e 2 faltas. O banco `barbearia_trabalho_test` ficou sem empresas ou atendimentos ao final da limpeza das suítes.

O roteiro `APRESENTACAO.md`, o planejamento e as capturas permanecem locais. O PowerPoint, o PDF da apresentação e os guias de fala PDF/HTML são exceções explicitamente versionadas em `docs/apresentacao/`. Arquivos `.env`, credenciais, capturas e relatórios de teste continuam ignorados.

## Evidências e CI

Na máquina de validação, os logs das verificações do clone ficam em `.tmp/parte9-checks/`. O ensaio grava `painel-real.png`, `reserva-real.png` e `mobile-real.png` nos diretórios de cada cenário em `frontend/test-results/mysql/`. Com `CI=true`, gera o relatório em `frontend/playwright-report/mysql/`. São artefatos locais ignorados pelo Git.

O workflow executa as verificações sem banco em push e pull request. O job MySQL é manual, com serviço MySQL 8.4 descartável: integração, ensaio real de recepção e duas execuções do seed. Publica o relatório e as capturas do ensaio no artefato `recepcao-mysql`, por sete dias. Os resultados desta página são locais; conferir separadamente a execução do commit publicado nas [execuções do GitHub Actions](https://github.com/JoaoPLS-1/trabalho-barbearia/actions/workflows/ci.yml).

A validação cobre o fluxo acadêmico sem login. Autenticação, autorização de pessoas, pagamentos, estoque e integração WhatsApp não fazem parte desta entrega. O ensaio automatizado fornece uma base para a demonstração; o grupo ainda precisa ensaiar a apresentação oral.

## Auditoria de produto da revisão do enunciado

A revisão documental explicitou perfil e volume como hipóteses, rotina de manhã e tarde, meta de esforço, recuperação de unidade errada e alternativas descartadas. O README mapeia as 21 perguntas aos 20 slides da apresentação de 10 minutos. João, Helena e Victor têm participação oral obrigatória; não se considera cumprida apenas por constarem no material.

Além dos 237 testes da suíte versionada registrados acima, três cenários locais de auditoria foram executados nesta revisão:

| Cenário | Resultado observado |
| --- | --- |
| Esforço e correção de unidade | Dez interações de tarefa para cliente existente com busca, dois serviços e data futura. Depois, cancelamento no Centro e nova reserva na Vila, com outros ids e vínculos da unidade correta. |
| Horário ocupado após a consulta | Outra reserva foi gravada antes da confirmação; a interface recebeu HTTP 409 HORARIO_OCUPADO e manteve cliente e serviços selecionados. |
| Rede e tempo limite | Rede bloqueada e resposta mantida pendente em contextos controlados; a interface apresentou mensagens de conexão e demora com recuperação. |

Os cenários de gravação usaram API, Prisma e MySQL reais no banco exclusivo de testes; as falhas de rede foram controladas no navegador para capturar a interface. Esses ensaios temporários não alteram a contagem da suíte versionada de 237 testes. A medição conta preenchimentos, seleções e acionamentos a partir do formulário já aberto; exclui teclas, cliques internos de controles nativos, rolagem, escolha inicial da empresa e abertura do menu. Não houve cronometragem, teste de carga ou pesquisa com atendentes. A hipótese de 20–40 registros por unidade/dia não é capacidade comprovada.

## Versão compacta para apresentação de 10 minutos

O PowerPoint e o PDF foram condensados para **20 slides**, com capturas principais, decisões de produto e trechos de `validaCliente`, `create`, `saveOperation` e `atualizarStatus`. O roteiro planeja 9min20s de fala e 40s de margem: João 3min25s, Helena 2min50s e Victor 3min05s. Os tempos não foram cronometrados com os integrantes; o ensaio oral continua necessário. As notas distinguem a fala principal dos complementos para perguntas.

O guia HTML/PDF e a numeração da matriz de 21 perguntas no README acompanham a versão compacta. As respostas completas e os limites permanecem no README; a compactação não altera regras do sistema nem acrescenta resultados de testes. Os quatro pontos fixos, cadastros, reserva, desfechos, erros, recuperação de empresa, regras na API e alternativas descartadas são tratados nos slides e nas falas.
