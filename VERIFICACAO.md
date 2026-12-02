# Verificação de entrega da barbearia

**Atualização de 02/12/2026:** 317 testes passaram após a regra de prazo de cancelamento e os modais de finalização, incluindo 86 integrações MySQL. O inventário das 27 rotas permanece válido. As contagens anteriores registram as execuções históricas; os resultados da mudança atual estão na seção final.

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

O roteiro `APRESENTACAO.md`, o planejamento e as capturas permanecem locais. Toda a pasta `docs/`, incluindo PowerPoint, PDF e guias de fala em `docs/apresentacao/`, permanece somente no ambiente local e é ignorada pelo Git. Arquivos `.env`, credenciais, capturas e relatórios de teste continuam ignorados.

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

O PowerPoint e o PDF foram condensados para **20 slides**, com capturas principais, decisões de produto e trechos de `validaCliente`, `create`, `saveOperation` e `atualizarStatus`. O roteiro planeja 9min20s de fala e 40s de margem: João 3min25s, Helena 2min50s e Victor 3min05s. Os tempos são estimativas para organizar a divisão da exposição. As notas distinguem a fala principal dos complementos para perguntas.

O guia HTML/PDF e a numeração da matriz de 21 perguntas no README acompanham a versão compacta. As respostas completas e os limites permanecem no README; a compactação não altera regras do sistema nem acrescenta resultados de testes. Os quatro pontos fixos, cadastros, reserva, desfechos, erros, recuperação de empresa, regras na API e alternativas descartadas são tratados nos slides e nas falas.


## Revisão de conformidade com o enunciado — 01/12/2026

O documento foi conferido diretamente com a implementação e com os 20 slides. As perguntas abertas pedem decisões justificadas; não impõem módulos de caixa, estoque, login ou integração automática com WhatsApp. Não foi identificada funcionalidade obrigatória ausente nesta revisão. A lacuna encontrada era de evidência técnica: faltava verificar explicitamente o CRUD completo de empresas e parte das rotas de cadastro com persistência real. Foram acrescentados 57 testes: 48 de empresas e nove cenários parametrizados de clientes, profissionais e serviços.

### Requisitos fixos e entregáveis

| Exigência | Implementação ou evidência | Apresentação |
| --- | --- | --- |
| Escolher empresa na entrada; operação sem login | Escolha obrigatória e contexto de empresa; testes de entrada e troca em frontend/e2e/app.spec.ts | Slides 1, 3 e 11 |
| Dashboard inicial com agendamentos não finalizados | Painel de AGENDADOS, atrasos e ações de desfecho; test/agenda.e2e-spec.ts | Slides 4 e 9 |
| Menu lateral com submenus Cliente, Profissional, Serviço e Agendamento | Navegação da recepção, cadastros, agenda e histórico; testes no navegador | Slides 3, 5 e 8 |
| Alterar empresa no final do menu e voltar à escolha | Troca cancela consultas e limpa contexto, com proteção de rascunho e operação incerta | Slides 3 e 11 |
| Back-end e front-end executáveis pelo README | Instalação, ambiente, migrações, seed, comandos de execução e verificações no README | Slides 12 e 20 |
| Respostas às perguntas e alternativas descartadas | Matriz das 21 perguntas e decisões explicadas no README | Slides 2–19 e suas notas |
| Dados de exemplo | Seed de duas empresas com clientes, profissionais, serviços e reservas fictícios; test/seed.integration-spec.ts | Slides 6 e 20 |
| Todos os integrantes apresentam | Roteiro distribui conteúdo entre João, Helena e Victor; a participação efetiva ocorre na apresentação do grupo | Slides e guias identificam o responsável |
| Explicar código, organização e decisões | Recortes de funções reais, arquitetura e justificativas; commits mantêm a evolução do trabalho | Slides 12–19 |

### Inventário de rotas verificadas

As seis classes controller declaram **27 combinações de método e caminho**. A tabela vincula cada uma a testes executáveis; não significa cobertura de todas as combinações de dados ou de todos os ramos. OPTIONS/CORS e rotas inexistentes são verificações adicionais, fora dessa contagem.

| Método e caminho | Evidência principal |
| --- | --- |
| GET / | test/app.e2e-spec.ts |
| POST /empresas | test/empresas.integration-spec.ts |
| GET /empresas | test/empresas.integration-spec.ts |
| GET /empresas/:id | test/empresas.integration-spec.ts |
| PATCH /empresas/:id | test/empresas.integration-spec.ts |
| POST /clientes | test/cadastros-rotas.integration-spec.ts |
| GET /clientes | test/cadastros-rotas.integration-spec.ts |
| GET /clientes/:id | test/cadastros-rotas.integration-spec.ts |
| PATCH /clientes/:id | test/cadastros-rotas.integration-spec.ts |
| DELETE /clientes/:id | test/cadastros-rotas.integration-spec.ts |
| POST /profissionais | test/cadastros-rotas.integration-spec.ts |
| GET /profissionais | test/cadastros-rotas.integration-spec.ts |
| GET /profissionais/:id | test/cadastros-rotas.integration-spec.ts |
| PATCH /profissionais/:id | test/cadastros-rotas.integration-spec.ts |
| DELETE /profissionais/:id | test/cadastros-rotas.integration-spec.ts |
| POST /servicos | test/cadastros-rotas.integration-spec.ts |
| GET /servicos | test/cadastros-rotas.integration-spec.ts |
| GET /servicos/:id | test/cadastros-rotas.integration-spec.ts |
| PATCH /servicos/:id | test/cadastros-rotas.integration-spec.ts |
| DELETE /servicos/:id | test/cadastros-rotas.integration-spec.ts |
| POST /agendamentos | test/agenda.e2e-spec.ts; test/agenda.integration-spec.ts |
| GET /agendamentos | test/agenda.e2e-spec.ts |
| GET /agendamentos/pendentes | test/agenda.e2e-spec.ts |
| GET /agendamentos/disponibilidade | test/agenda.e2e-spec.ts |
| GET /agendamentos/operacoes/:chave | test/agenda.e2e-spec.ts |
| GET /agendamentos/:id | test/agenda.e2e-spec.ts |
| PATCH /agendamentos/:id/status | test/agenda.e2e-spec.ts; test/agenda.integration-spec.ts |

Os testes de empresas usam NestJS, Prisma e MySQL reais: criação, normalização, valores padrão, unicidade concorrente, filtros, consulta, edição e recusas por dados inválidos. Os de cadastro exercitam os cinco métodos de cada recurso, isolamento entre empresas e bloqueio de empresa inativa. Cada execução cria identificadores próprios e limpa somente seus registros no banco de testes. As proteções de histórico e as regras de reserva continuam nas suítes de contexto e agenda. As mensagens e os contratos HTTP também são verificados pelas suítes isoladas; estas não comprovam locks de banco.

### Validação de uso informada pelo grupo

O grupo confirmou que uma pessoa externa ao desenvolvimento concluiu todas as tarefas sem orientação: escolher Centro, buscar Rafael por parte do nome, cadastrar cliente fictício e reservar corte + barba, cancelar e consultar histórico, mudar para Vila e verificar o isolamento. Tempo total informado: dois minutos. É um relato fornecido pelo grupo, sem observação direta do assistente; não representa pesquisa formal, teste de carga nem garantia para qualquer usuário.

### Coerência dos materiais

PowerPoint, PDF e guias foram atualizados juntos, mantendo os 20 slides e as 21 perguntas mapeadas no README. O slide 18 apresenta a ampliação dos testes e a verificação das 27 rotas. Os trechos de código continuam identificados como recortes, e os limites do produto estão explícitos: hipótese de volume, operação sem autenticação por exigência do trabalho, ausência de módulo financeiro e preservação de estados finais.


### Resultado técnico desta revisão

| Verificação | Resultado local |
| --- | --- |
| Unitários da API | 80 passaram |
| HTTP isolado | 72 passaram |
| Unitários do front | 23 passaram |
| Navegador isolado | 33 passaram, em porta alternativa 5175 |
| Integração MySQL | 84 passaram, em cinco arquivos |
| Navegador com API e MySQL reais | Dois passaram |
| Total | **294 testes passaram** |
| Tipagem, builds e lint | Passaram para API e front; ajustes de testes também conferidos |
| Materiais | 20 slides, 20 notas e PDF de 20 páginas; guia PDF de seis páginas |
| Legibilidade estrutural | PowerPoint abriu e exportou os slides; nenhuma caixa com texto excedendo seus limites detectada |

O navegador isolado permite configurar PLAYWRIGHT_PORT para manter a aplicação demonstrativa aberta. As origens dos cenários acompanham essa porta; a configuração de produção não foi alterada. As suítes MySQL foram executadas sequencialmente no banco exclusivo de testes. A CI 46531356688 permanece como evidência da base anterior, com 27 integrações; os resultados da ampliação para 84 registrados aqui são locais. A revisão não exige teste cronometrado como condição de conformidade, pois esse não é um requisito fixo do documento.


## Prazo de cancelamento e modais — 02/12/2026

Cancelar é permitido até o instante final do agendamento, inclusive. Após esse instante, um atendimento ainda AGENDADO só pode ser concluído ou marcado como falta. A API verifica o relógio do servidor dentro da transação, após obter os locks necessários, e responde 409 PRAZO_CANCELAMENTO_ENCERRADO com orientação ao atendente, sem gravar o cancelamento. O limite usa o instante completo, incluindo data e fuso, e não apenas o dia ou o horário textual. Conclusão e falta continuam disponíveis a partir do início previsto.

Painel, agenda, histórico geral e histórico do cliente compartilham a mesma implementação. O botão de cancelamento fica indisponível com aria-disabled e estilo correspondente; permanece focável para explicar o motivo por clique ou teclado, sem enviar uma alteração. O motivo também aparece nos detalhes. Se o prazo vence enquanto a confirmação está aberta, o envio fica bloqueado e a mensagem é exibida. A ação também revalida o relógio ao selecionar ou confirmar, sem depender apenas da atualização periódica.

As três ações abrem modal de confirmação, identificando cliente, empresa, profissional e intervalo e avisando sobre a irreversibilidade. Voltar, fechar ou pressionar Escape antes do envio não altera o registro. Durante uma gravação ou resposta incerta, as proteções de navegação e recuperação permanecem. Consultar um cancelamento já efetivado continua possível após o prazo; repetir no servidor o mesmo estado final é idempotente e não representa um novo cancelamento.

| Camada | Resultado local |
| --- | --- |
| Unitários API | 87 passaram |
| HTTP isolado | 78 passaram |
| Unitários front | 23 passaram |
| Navegador isolado | 41 passaram |
| Integração MySQL | 86 passaram |
| Navegador com API e MySQL reais | Dois passaram |
| Total | **317 passaram** |
| Tipagem, lint e builds | API e front passaram |

Casos novos verificam cancelamento antes, no instante e após o fim; mudança de dia e instante com offset; manutenção de AGENDADO quando a API recusa; conclusão e falta após o prazo; recuperação de cancelamento já confirmado; os três modais sem envio antes da confirmação; o bloqueio nas quatro telas; vencimento com modal aberto; recusa da API quando o relógio do navegador diverge; e resposta de cancelamento perdida e consultada após o prazo. Os testes MySQL usam somente o banco exclusivo de testes.
