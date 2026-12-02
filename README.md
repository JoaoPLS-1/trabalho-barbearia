# Sistema de Barbearia

Sistema para a recepção operar clientes, profissionais, serviços e agendamentos de várias empresas, sem login. A entrada exige escolher a empresa e abre um painel de atendimentos pendentes.

## Estado do desenvolvimento

A recepção web e a API estão integradas: seleção de empresa, painel, cadastros, disponibilidade, reservas, finalização e histórico. O seed prepara duas empresas fictícias no MySQL. A instalação e os comandos de validação estão abaixo; a [verificação de entrega](VERIFICACAO.md) registra os resultados e seu alcance.

## Decisões de produto e respostas ao enunciado

As respostas abaixo explicitam as escolhas do grupo para o desafio **Sistema de Barbearia**. Os quatro pontos fixos são preservados: escolha de empresa na entrada; dashboard de agendamentos não finalizados após a escolha; menu lateral com Cliente, Profissional, Serviço e Agendamento; e Alterar empresa no final do menu, voltando à escolha. A operação é feita pela recepção, sem login, conforme o enunciado.

### Quem atende e qual volume orientou o projeto

Adotamos como **hipótese de projeto**, e não como resultado de pesquisa, uma pessoa de recepção com familiaridade básica com computador, alternando entre unidades e atendendo pedidos por telefone, WhatsApp e balcão. Consideramos **20–40 registros de agendamento por unidade/dia** para orientar a organização do fluxo. Esse intervalo não é capacidade medida, limite do sistema nem evidência de teste de carga.

As principais dificuldades consideradas são interrupções, informação incompleta do cliente, consultar horários antes de prometê-los, lembrar a unidade em operação e retomar o trabalho após um erro. Por isso, priorizamos busca parcial, poucos campos, contexto de empresa visível, disponibilidade calculada, preservação de formulário e histórico. O atendimento por WhatsApp é humano: a recepção registra o pedido; não há integração automática com a plataforma.

### O cliente está esperando no telefone

A recepção não precisa abrir uma ficha extensa: nome e telefone com DDD resolvem o cadastro de cliente. Um contato existente pode ser encontrado por parte do nome ou telefone. Se for novo, o cadastro rápido acontece dentro do formulário de reserva e já seleciona o cliente. A consulta de horários acontece antes da oferta de um intervalo; preço e duração aparecem na seleção e na revisão. O botão de confirmação fica indisponível enquanto faltam dados obrigatórios ou há gravação em curso.

Mantemos uma revisão explícita antes de gravar. A rapidez não justifica remover a oportunidade de conferir unidade, cliente, profissional e horário. Ao rejeitar uma reserva por conflito, o sistema mantém cliente e serviços e pede outro horário; não obriga a reconstruir o pedido inteiro.

### Quantas etapas e interações aceitamos para reservar

A meta escolhida é **seis etapas lógicas**: identificar cliente; selecionar serviços; escolher profissional; escolher data e horário; revisar; confirmar. Para o cenário de cliente existente, dois serviços e data futura, adotamos como referência **até dez interações de tarefa**, a partir de Novo agendamento já aberto.

No ensaio desta revisão, o caminho com busca por nome e API/MySQL reais confirmou **dez interações de tarefa**:

| Ação | Interações |
| --- | ---: |
| Preencher busca, confirmar busca e selecionar o cliente | 3 |
| Selecionar dois serviços | 2 |
| Selecionar profissional | 1 |
| Preencher data | 1 |
| Selecionar um horário disponível | 1 |
| Abrir a revisão | 1 |
| Confirmar a reserva | 1 |
| **Total observado nesse cenário** | **10** |

Cada preenchimento, seleção ou acionamento de um controle conta como uma interação de tarefa. Não contamos teclas individuais, cliques internos do calendário ou do seletor nativo, rolagem, entrada na empresa ou abertura do menu. Portanto, **não é uma contagem de cliques físicos nem uma medição de tempo**. Busca em outras páginas, cadastro novo, correção de dados e conflitos exigem interações adicionais. A meta é uma decisão do grupo, sem pesquisa com atendentes profissionais. Em teste de uso relatado pelo grupo, uma pessoa externa ao desenvolvimento concluiu as tarefas propostas sem ajuda em dois minutos; isso não mede capacidade de carga nem valida todos os perfis de usuário.

### Qual empresa está em operação e como corrigir uma escolha errada

O nome da empresa aparece no cabeçalho e no menu; no celular, o cabeçalho permite quebra de linha para manter o nome completo legível. A revisão da reserva também identifica a unidade. Alterar empresa retorna à entrada, cancela consultas, limpa cache e reinicia o contexto depois de a navegação ser aceita.

| Momento em que o erro é percebido | Recuperação implementada |
| --- | --- |
| Antes de enviar a reserva | Alterar empresa, confirmar o descarte se houver dados não salvos, escolher a unidade correta e preencher o pedido nesse contexto. O rascunho não é transferido entre empresas. |
| Envio com resultado incerto | Permanecer na unidade original e consultar a operação. Se necessário, repetir o mesmo pedido com a mesma chave. Resolver a incerteza antes de trocar de contexto. |
| Reserva confirmada e ainda AGENDADA | Se o horário final ainda não passou, cancelar na unidade incorreta e manter o histórico. Depois, escolher a unidade correta e criar outra reserva com os vínculos dessa unidade e uma nova chave. Após o fim previsto, cancelar fica bloqueado: registrar o desfecho real como concluído ou falta; não há transferência entre empresas. |
| Atendimento já CONCLUÍDO, CANCELADO ou FALTOU | Não há reabertura, mudança para outro estado final nem transferência de empresa pela interface. É um limite conhecido da entrega; não apresentar alteração direta no banco como funcionalidade do produto. |

O ensaio desta revisão cancelou uma reserva no Centro e criou outra na Vila. As reservas e os clientes permaneceram com identificadores distintos e empresas diferentes; o sistema não moveu nem reaproveitou um vínculo de outra unidade.

### O que conferir de manhã e no meio da tarde

**Ao abrir a operação de manhã**, conferir pendências de dias anteriores, verificar os agendamentos de hoje e filtrar por profissional para organizar o atendimento. **Durante a tarde**, acompanhar atrasos, registrar os desfechos já conhecidos e consultar horários restantes ou datas futuras antes de oferecer uma nova reserva.

Usamos o mesmo dashboard nos dois momentos para não exigir outra navegação nem esconder pendências quando o turno muda. Não existe uma mudança automática de tela ou de prioridade por turno. O painel mostra todos os AGENDADOS; atrasado significa fim previsto já passado, com destaque e prioridade na lista. Os indicadores respeitam profissional e ignoram o filtro de data da lista para manter pendências globais visíveis. O dia civil usa o fuso da empresa.

Pendente de finalização significa que a recepção ainda não registrou um desfecho. O sistema não presume falta só porque o horário passou. A pessoa responsável decide entre CONCLUIDO, CANCELADO e FALTOU. Conclusão e falta só são aceitas a partir do início previsto. Cancelar é permitido até o instante final do agendamento, inclusive; depois dele, apenas concluir ou marcar falta. Repetir o mesmo estado final é seguro; trocá-lo por outro é recusado.

### Cadastros e histórico

- **Cliente conhecido:** busca parcial por nome ou telefone, normalização do telefone e paginação. Filtros na URL permitem retomar a consulta.
- **Cliente novo:** cadastro na área de clientes ou cadastro rápido na reserva, conforme o momento da operação. Telefone duplicado orienta procurar o contato existente.
- **Profissional que saiu:** desativar impede novas reservas, mantém histórico e avisa sobre agendamentos ainda pendentes. A recepção resolve essas reservas; a saída da equipe não cancela tudo automaticamente.
- **Preço, nome ou duração de serviço alterados:** o catálogo passa a orientar novas reservas. Atendimentos antigos mantêm os dados contratados nos itens; não recalculamos o passado com o preço atual.

### O que pode dar errado e como a recepção continua

| Situação | Resposta e ação disponível |
| --- | --- |
| API inacessível ou falha de rede em leitura | Mensagem de conexão e Tentar novamente. Falhas não apagam os campos de um formulário existente. |
| Serviço demora | O cliente HTTP tem tempo limite padrão de 12 segundos por tentativa. Consultas elegíveis podem repetir uma vez; o tempo total percebido pode ser maior. A tela informa a demora e oferece recuperação. |
| Campo recusado pela API | Mensagem do campo, com os valores digitados preservados. Campos extras não são aceitos pelo servidor. |
| Telefone já cadastrado | Buscar o registro existente em vez de criar outro contato para o mesmo telefone na unidade. |
| Cancelar após o fim previsto | HTTP 409 PRAZO_CANCELAMENTO_ENCERRADO; a tela bloqueia a ação, explica o motivo e orienta concluir ou marcar falta. |
| Horário ocupado por outra pessoa | HTTP 409 HORARIO_OCUPADO; preservar cliente e serviços, atualizar a disponibilidade e exigir outro horário. |
| Empresa ou cadastro ficou inativo | Bloquear a operação incompatível e orientar nova seleção. A API revalida mesmo que a tela tenha carregado antes da alteração. |
| Resposta de gravação perdida | Não assumir que falhou. Consultar o resultado da reserva pela chave ou a situação do atendimento antes de repetir explicitamente a mesma ação. |
| Sair de formulário alterado | Confirmar descarte; enquanto salva ou há reserva incerta, bloquear navegação interna incompatível. |

Estados finais não têm desfazer. As confirmações e a revisão protegem contra cliques acidentais, mas não substituem a conferência da recepção. Cancelar mantém o histórico; para remarcar, criar nova reserva. Não há exclusão de agendamento nem exclusão de cadastros pela interface.

### Por que rejeitamos outras alternativas

| Alternativa considerada | Escolha aplicada e motivo para o atendente |
| --- | --- |
| Entrar automaticamente na primeira empresa | Exigir escolha para reduzir operações na unidade errada. |
| Pedir uma ficha extensa antes de agendar | Nome e telefone, com cadastro rápido, para não alongar a ligação. |
| Ter um dashboard diferente por turno | Manter uma visão consistente de pendências e permitir filtros; a pessoa não precisa aprender dois fluxos. |
| Apagar profissional ou serviço antigo | Desativar para manter reservas e histórico explicáveis. |
| Atualizar reservas antigas com o preço do catálogo | Copiar o contratado para preservar o combinado com o cliente. |
| Marcar falta ou cancelar automaticamente por atraso | Exigir decisão humana: o relógio não determina se o atendimento aconteceu. |
| Cancelar todas as reservas de um profissional desativado | Avisar e permitir decisão caso a caso, evitando cancelamentos em massa sem contato com clientes. |
| Alterar o horário no mesmo registro | Cancelar e reservar novamente, preservando o registro anterior e simplificando a rastreabilidade. |
| Repetir POST automaticamente ao perder resposta | Consulta e repetição explícita com a mesma chave, porque a gravação pode ter ocorrido. |
| Reservar definitivamente ao clicar em um horário livre | Revalidar na confirmação transacional, sem criar bloqueios temporários cuja expiração complicaria o fluxo. |

Pagamentos exigiriam caixa e conciliação; estoque exigiria produtos e movimentos; integração automática com WhatsApp exigiria contas, eventos e dependências de um serviço externo. Foram adiados para concentrar a entrega na jornada de agendamento e finalização da recepção. Esses módulos não estão implementados. **A ausência de login é uma definição do enunciado, e não uma alternativa que o grupo resolveu descartar.**

### A API sustenta as decisões

O front consome a API em outra porta, com CORS de origens explícitas. A interface envia o contexto em `x-empresa-id`, e o servidor valida empresa ativa, DTOs, situação de cadastros, expediente, início futuro, sobreposição e finalização. Consultar disponibilidade não garante reserva: a transação confirma os vínculos e verifica novamente o intervalo.

Consultas e relações compostas restringem dados ao contexto da empresa. Escolher outra unidade é permitido pelo requisito sem login; isso não equivale a autorizar pessoas. O header não é credencial de identidade. As regras não ficam somente no front, e os erros públicos têm mensagens compreensíveis, códigos e campos quando aplicável. `routes.http`, as suítes HTTP, a integração MySQL e os testes de navegador permitem verificar os caminhos usados pela recepção. O detalhamento e o alcance dos testes estão em [VERIFICACAO.md](VERIFICACAO.md).

### Entrega e participação obrigatória

Back-end e front-end ficam no mesmo repositório; as instruções deste README permitem preparar banco, migrações, seed e processos. Os dados fictícios permitem iniciar sem cadastrar tudo manualmente. A apresentação completa e os guias são mantidos localmente em `docs/apresentacao/`. Toda a pasta `docs/`, incluindo os materiais de apresentação, é ignorada pelo Git.

**João, Helena e Victor devem todos apresentar**, conforme o documento. No roteiro de 10 minutos, João conduz produto, contexto e arquitetura (3min25s); Helena conduz operação, reserva e erros (2min50s); Victor conduz funções e evidências (3min05s). Todos devem entender a jornada completa. A divisão organiza a fala, não atribui autoria exclusiva de módulos. Funcionalidades adicionais devem ser justificadas pelo problema que resolvem: recuperação por chave evita duplicidade, histórico preserva o combinado e suporte a fuso mantém os horários da unidade coerentes.


### Matriz de cobertura das perguntas do documento

A apresentação de 10 minutos tem **20 slides**, com notas de fala: **9min20s de roteiro e 40s de margem**. Os tempos são estimativas para organizar a exposição. A tabela liga as 21 perguntas de produto e revisão da API às respostas do grupo. É um índice de cobertura do conteúdo, não uma certificação de usabilidade ou desempenho. A participação obrigatória dos três integrantes depende da apresentação oral.

| Pergunta do enunciado | Resposta adotada | Slides revisados |
| --- | --- | --- |
| Perfil, volume diário e dificuldades | Hipótese de recepção e de 20–40 registros, sem pesquisa ou carga medida. | 2 |
| Uso enquanto o cliente espera no telefone | Poucos campos, cadastro rápido, disponibilidade, revisão e preservação do pedido. | 2, 5, 7 |
| Empresa visível e recuperação da escolha errada | Contexto visível e ações específicas antes, durante e depois da gravação. | 3, 11 |
| O que conferir de manhã e à tarde | Mesma tela; pendências e organização de manhã; atrasos e desfechos durante o dia. | 4 |
| Significado e tratamento de pendência | AGENDADO exige desfecho humano; estados finais têm regras. | 4, 9, 17 |
| Urgência no dashboard | Atrasados destacados e antes dos demais, com indicadores globais. | 4 |
| Encontrar cliente com informação parcial | Busca por parte do nome ou telefone, com paginação. | 5, 7 |
| Quando e onde cadastrar cliente novo | Cadastro na área de clientes ou dentro da reserva. | 5, 7 |
| Profissional que saiu e tem histórico | Desativação, preservação e aviso de pendências. | 5 |
| Mudança de preço e agendamentos antigos | Dados contratados copiados e preservados. | 6, 15 |
| Passos aceitáveis para marcar | Seis etapas; cenário observado de dez interações de tarefa com escopo explícito. | 7 |
| Consultar horário antes de oferecer | Disponibilidade soma duração e revalida expediente e ocupação. | 8, 14 |
| O que pode dar errado ao marcar | Validação, conflito, inatividade e incerteza têm orientações específicas. | 10, 16 |
| Formas de terminar, quem decide e quando | Concluído, cancelado ou falta; decisão humana e validação temporal na API. | 9, 17 |
| API fora, lenta ou recusando | Capturas de rede, timeout e conflito real, com recuperação. | 10, 16 |
| Ações irreversíveis e proteção de clique | Revisão, confirmações e restrição de estados finais. | 9, 10, 17 |
| Front e API em portas diferentes | Comunicação HTTP direta com origens CORS explícitas. | 12 |
| Regras protegidas na API | DTOs, contexto, transações e finalização revalidada. | 13, 14, 15, 16, 17 |
| Isolamento entre empresas | Filtros e relações compostas; contexto não é autenticação. | 11, 13 |
| Verificar rotas e comportamento existente | Rotas documentadas e testes HTTP, MySQL e navegador com escopo declarado. | 12, 18, 20 |
| Mensagens úteis para a recepção | Erros por campo e recuperação sem detalhes internos. | 10 |

## Arquitetura e decisões

- API NestJS e TypeScript com Prisma e MySQL; front-end em React, TypeScript e Vite.
- Empresa corrente enviada pelo header x-empresa-id. A API valida o contexto e restringe as operações à empresa.
- Profissionais e serviços usam desativação para preservar histórico.
- A API copia os dados contratados e implementa a confirmação transacional de reservas; a confirmação foi exercitada pelos testes de integração com MySQL real.
- Agendamentos pendentes são resolvidos pela recepção como concluídos, cancelados ou faltas.
- Pagamentos, estoque e integração automática com WhatsApp ficam fora da primeira entrega.

O planejamento detalhado, a apresentação e os guias ficam na pasta local docs/, inteiramente ignorada pelo Git. As instruções de execução e as decisões de produto permanecem neste README.

## Requisitos

- Node.js 22.22.3 (versão registrada em .nvmrc), ou outra versão compatível com engines no package.json.
- npm 10 ou superior; lockfile mantido com npm 11.21.1.
- MySQL 8.4 para executar a API e os testes de integração.

As ferramentas Nest/Angular instaladas exigem uma revisão mais recente do Node 22. Não usar a versão 22.20 para uma instalação suportada. O compilador SWC nos testes preserva os metadados dos decorators exigidos pelo Nest, conforme a [documentação do NestJS](https://docs.nestjs.com/recipes/swc).

## Executar a API

1. Clonar o repositório e instalar as dependências na raiz:

   ```bash
   git clone https://github.com/JoaoPLS-1/trabalho-barbearia.git
   cd trabalho-barbearia
   npm ci
   ```

2. Copiar .env.example para .env e preencher DATABASE_URL com a conexão de desenvolvimento. Não versionar esse arquivo.
3. Criar um banco vazio no MySQL, por exemplo `CREATE DATABASE barbearia CHARACTER SET utf8mb4;`, e conceder ao usuário da conexão acesso a esse banco. Aplicar as migrações existentes:

   ```bash
   npm run db:generate
   npm run db:migrate
   ```

4. Para a demonstração, executar `npm run db:seed`. O seed é opcional e explícito; em um banco vazio, cria as empresas que aparecem na entrada. Depois, iniciar a API:

   ```bash
   npm run start:dev
   ```

5. Em outro terminal na raiz, executar `npm run dev:web` e abrir http://127.0.0.1:5173. Selecionar Aurora Centro ou Aurora Vila para começar.

Porta padrão: 3000. O front usará 5173. CORS_ORIGINS aceita origens HTTP separadas por vírgula, sem caminho ou barra final; os padrões permitem localhost e 127.0.0.1 na porta 5173. Essa configuração permite comunicação entre portas e não substitui regras de empresa na API.

Requisições de cadastro usam Content-Type: application/json e x-empresa-id. Campos extras são recusados; erros retornam statusCode, code, message e, quando aplicável, fieldErrors. Falhas inesperadas retornam mensagem genérica e são registradas apenas no servidor.

## Verificações sem banco

```bash
npm run db:generate
npm run build
npm run typecheck
npm run lint
npm test
npm run test:e2e
```

A suíte unitária cobre configuração, proteção do banco de testes e exclusão de serviços. A suíte HTTP inicializa os controllers e services reais com Prisma substituído; verifica CORS, DTOs, contexto de empresa e mensagens de erro sem abrir conexão MySQL. Esses testes não comprovam consultas SQL reais.

## Integração com MySQL

1. Preparar uma instância MySQL acessível e exclusiva para testes.
2. Copiar .env.test.example para .env.test.local.
3. Preencher DATABASE_TEST_URL. O nome do banco precisa terminar em _test e ser diferente do banco em DATABASE_URL.
4. Executar:

   ```bash
   npm run db:generate
   npm run test:integration
   ```

O runner valida o destino, aplica as migrações existentes e executa os testes HTTP com MySQL real. Não há fallback para o banco de desenvolvimento, reset automático, truncate ou limpeza global. A suíte cria seus dados e remove apenas seus próprios registros.

Os 86 testes de integração foram executados com sucesso no MySQL 8.4.0 local, em barbearia_trabalho_test. A seção Verificação local com MySQL registra as evidências.

## Cadastros da API

Clientes, profissionais e serviços agora retornam listas no formato { items, total, page, pageSize }. As queries aceitam busca, page (padrão 1) e pageSize (padrão 20, máximo 100). Nome e id definem a ordenação estável. A contagem respeita a empresa e os filtros, independentemente da página.

Clientes aceitam busca parcial por nome ou telefone. Cadastro e edição normalizam espaços do nome e a formatação do telefone; +55 é removido quando acompanhado de DDD e número completo. A API mantém 10 ou 11 dígitos e rejeita letras. O telefone é único por empresa, inclusive na edição e em tentativas simultâneas.

Profissionais e serviços aceitam ativo=true ou ativo=false; omitir o filtro retorna ambos. O parâmetro antigo ativos foi substituído por ativo. PATCH com { ativo: false } desativa sem apagar atendimentos existentes; PATCH com true permite reativar. A recepção resolverá manualmente as reservas de quem saiu da barbearia.

Preço de serviço é enviado e retornado como string com duas casas decimais, por exemplo "40.10". Aceita de "0.01" a "99999999.99". Duração é um inteiro entre 5 e 600 minutos. Nome, preço e duração contratados ficam copiados no item da reserva. Mudanças posteriores no catálogo não os atualizam.

As rotas DELETE legadas recusam clientes, profissionais e serviços com histórico ou reservas. As chaves estrangeiras também restringem a exclusão e os vínculos entre empresas no banco. Exemplos atualizados estão em routes.http.

## Migração dos cadastros

A migração 20261125230000_fortalecer_cadastros_e_historico foi aplicada com sucesso nos bancos novos de demonstração e testes. Migrar uma base legada com dados ainda exige conferir suas inconsistências e o backup.

Para migrar dados existentes, parar a API e conferir um backup. A migração verifica empresas obrigatórias, vínculos cruzados, telefones inválidos ou duplicados após normalização e valores monetários/durações incompatíveis antes de alterar tabelas do produto. Uma falha identifica a categoria por uma constraint com prefixo sanear_. Corrigir os registros indicados pela categoria antes de prosseguir; não atribuir órfãos a uma empresa arbitrária.

O MySQL não torna toda a sequência de alterações de estrutura atômica. Se uma migração falhar, examinar o estado e seguir o fluxo de recuperação de migrações antes de tentar novamente; não executar reset em um banco de uso normal.

A base antiga já preservava o preço cobrado, mas não o nome e a duração de cada serviço contratado. Para registros anteriores, a migração copia nome e duração do catálogo disponível no momento da migração, pois não é possível reconstruir alterações históricas perdidas. Novas reservas preservam esses três valores desde a criação.

## Agenda da API

O expediente padrão é segunda a sábado, 09h às 19h, no fuso America/Sao_Paulo. POST/PATCH de empresas aceita fusoHorario (IANA), aberturaMin, fechamentoMin e diasFuncionamento (1 = segunda, 7 = domingo). Abertura e fechamento usam minutos desde meia-noite, em múltiplos de 15, sem atravessar o dia. Por exemplo, 540 significa 09h. Alterações não remanejam reservas existentes.

| Ação                        | Rota                                                                              |
| --------------------------- | --------------------------------------------------------------------------------- |
| Disponibilidade             | GET /agendamentos/disponibilidade?data=AAAA-MM-DD&profissionalId=1&servicoIds=1,2 |
| Reservar                    | POST /agendamentos                                                                |
| Confirmar resultado incerto | GET /agendamentos/operacoes/:chave                                                |
| Agenda e histórico          | GET /agendamentos?data=AAAA-MM-DD&profissionalId=1&clienteId=1&status=AGENDADO    |
| Detalhes                    | GET /agendamentos/:id                                                             |
| Finalizar                   | PATCH /agendamentos/:id/status                                                    |
| Painel                      | GET /agendamentos/pendentes                                                       |

Todas essas rotas exigem x-empresa-id e empresa ativa. Agenda e painel aceitam page e pageSize, até 100 itens por página. Os filtros de cliente, profissional, data e estado são opcionais na consulta da agenda; o painel aceita data e profissional. GET /empresas?ativa=true permite listar as empresas disponíveis na entrada.

A disponibilidade soma os serviços ativos da empresa e retorna duração, total decimal e inícios/fins em ISO UTC. A data da consulta é interpretada no fuso da empresa. Horários passados, ocupados, ambíguos ou inexistentes em mudanças de fuso não são oferecidos. A duração inteira deve caber no expediente. Reservas adjacentes são aceitas. A disponibilidade é uma consulta: o horário é revalidado na confirmação.

Para reservar, enviar { clienteId, profissionalId, servicoIds, inicio } e o header Idempotency-Key com um UUID v4 novo para cada pedido lógico. inicio exige ISO com segundos e Z ou offset, por exemplo "2030-01-07T09:00:00-03:00". Preço, duração e fim são calculados pela API.

Reserva nova responde 201. Repetir a mesma chave com o mesmo pedido retorna 200 e a reserva existente, inclusive após seu início ou uma alteração de catálogo. A chave é isolada por empresa; pedido diferente com a mesma chave retorna 409 OPERACAO_DIVERGENTE. Preços e totais retornam como strings com duas casas. O hash interno do pedido não é exposto.

Em caso de demora ou resposta perdida, consultar /operacoes/:chave ou repetir exatamente o mesmo pedido com a mesma chave. Um 404 de consulta pode significar que a primeira requisição ainda está em andamento. Não gerar outra chave para a mesma tentativa incerta.

A confirmação usa transação com bloqueios parametrizados, primeiro na empresa e depois no profissional, com nova checagem de situação, expediente e sobreposição antes de gravar a reserva e os itens contratados. Alterações de empresa, profissionais e serviços usam a mesma coordenação. A serialização por empresa simplifica a consistência para o volume da recepção; empresas diferentes continuam independentes. Conflitos e falhas transacionais têm mensagens de recuperação, sem detalhes do banco. A suíte de integração verificou esses bloqueios nos cenários de concorrência e rollback com MySQL 8.4.0.

AGENDADO pode virar CONCLUIDO, CANCELADO ou FALTOU. Concluir e marcar falta exigem que o início previsto tenha chegado. Repetir o mesmo estado final não faz outra alteração; mudar um estado final para outro retorna 409 ESTADO_INVALIDO. Cancelar libera a ocupação sem apagar o histórico, mas só é permitido até o instante final, inclusive. Após esse prazo, a API retorna 409 PRAZO_CANCELAMENTO_ENCERRADO com orientação para concluir ou marcar falta. Repetir um cancelamento já confirmado continua seguro, inclusive depois do prazo, sem efetuar nova alteração. Não existe DELETE de agendamento nem edição de horário; para remarcar dentro do prazo, cancelar e cadastrar outra reserva.

O painel inclui todos os AGENDADOS, inclusive pendências de dias anteriores. Atrasado significa fim anterior ao instante atual. A lista prioriza atrasados e depois os demais, com paginação estável por início e id dentro de cada grupo. Indicadores pendentes, atrasados e hoje respeitam o profissional, mas ignoram o filtro de data da lista para manter as pendências globais visíveis. Hoje é o dia civil da empresa.

## Migração do expediente e das operações

A migração 20261126000000_expediente_e_operacoes foi aplicada com sucesso nos dois bancos novos. Ela preenche o expediente das empresas existentes, cria o padrão JSON no MySQL e adiciona chave/hash opcionais para preservar reservas legadas sem inventar chaves de operação. As novas reservas exigem a chave pela API.

A suíte de integração inclui testes de duas reservas simultâneas, repetição simultânea da mesma chave, rollback com itens contratados, finalizações divergentes e alterações concorrentes de preço ou situação. Esses testes devem rodar em banco exclusivo antes de considerar a concorrência validada. As suítes sem banco testam regras e HTTP, sem simular garantias reais de locks e rollback.

## Executar o front-end

O front fica em frontend/ e usa React, TypeScript, Vite e TanStack Query. O npm workspace mantém um único package-lock.json na raiz. Instalar tudo com npm ci na raiz, usando a versão de Node indicada em .nvmrc.

Com a API configurada e disponível na porta 3000, abrir outro terminal na raiz e executar:

```bash
npm run dev:web
```

Abrir http://127.0.0.1:5173. A URL da API é http://localhost:3000 por padrão. Para mudar, copiar frontend/.env.example para frontend/.env.local e ajustar VITE_API_URL. Não colocar senhas ou tokens em variáveis VITE_, pois elas são públicas no navegador.

O front acessa a API diretamente, sem proxy de desenvolvimento. Se mudar a origem do front, ajustar CORS_ORIGINS no ambiente da API. VITE_API_URL deve apontar para a raiz HTTP da API, sem barra final.

A primeira entrada exige escolher uma empresa ativa. O sistema guarda somente o id selecionado em sessionStorage e o valida na API ao abrir a recepção. Alterar empresa cancela consultas em andamento, limpa o cache e reinicia os filtros. Não há escolha automática da primeira empresa da lista.

O dashboard apresenta indicadores, pendências vencidas e futuras, filtros por data e profissional, paginação e detalhes dos serviços contratados. Os dados são atualizados a cada 30 segundos e podem ser atualizados manualmente. Erros de leitura não apagam os filtros; dados antigos ainda visíveis são identificados como última consulta. Empresa inativa bloqueia a lista e oferece outra seleção.

O menu lateral oferece os submenus de clientes, profissionais, serviços e agendamentos. Os cadastros web permitem buscar, paginar, cadastrar e editar dados da empresa selecionada. Profissionais e serviços podem ser filtrados por situação e desativados com confirmação, preservando reservas e histórico. A agenda permite consultar reservas e horários livres. A nova reserva oferece cadastro rápido de cliente, revisão e confirmação. Os detalhes permitem concluir, cancelar e marcar falta, cada ação com modal de confirmação antes do envio e atualização das pendências após o sucesso. O modal identifica cliente, unidade, profissional e intervalo e avisa que o desfecho não pode ser desfeito. O cancelamento fica indisponível após o fim previsto, com o motivo visível e uma explicação ao tentar acioná-lo. A confirmação aberta também acompanha o vencimento do prazo. O componente é compartilhado pelo painel, agenda, histórico geral e histórico do cliente.

```bash
npm run build:web
npm run typecheck:web
npm run lint:web
npm run test:web
```

O build fica em frontend/dist. A compilação e os testes da API continuam separados; npm run build, npm run typecheck, npm test e npm run test:e2e verificam o back-end.

## Testes de navegador

Os testes Playwright verificam desktop, celular, teclado, filtros, paginação, falhas de leitura e resposta atrasada após troca de empresa. Um dos fluxos abre o front contra a API NestJS real em outra porta, substituindo somente Prisma por dados isolados de teste. Os demais cenários controlam as respostas HTTP no navegador. Nenhuma dessas verificações comprova SQL, locks ou migrações MySQL.

Por padrão, instalar o navegador de teste uma vez:

```bash
npx playwright install chromium
npm run test:web:e2e
```

No Windows, é possível aproveitar o Chrome já instalado, sem baixar outro navegador. Em PowerShell:

```powershell
$env:PLAYWRIGHT_CHANNEL = "chrome"
npm run test:web:e2e
```

O comando gera o cliente Prisma, compila a API e inicia servidores de teste nas portas 5173 e 43117, encerrados pelo Playwright ao terminar. A API de teste só aceita NODE_ENV=test e não conecta ao MySQL. Não iniciar outro serviço nessas portas durante a verificação.

Os dados isolados dos testes sem SQL ficam em frontend/test e frontend/e2e; não há modo de demonstração com respostas fictícias no front de produção. Para usar o produto com dados persistidos, executar a API normal com seu MySQL configurado.

## Colaboração

Trabalhar em mudanças pequenas e revisar os arquivos preparados antes de cada commit. A autoria será decidida com o grupo antes de cada commit; o cronograma anterior não escolhe automaticamente quem assina as próximas alterações.

| Participante | Conta GitHub |
| --- | --- |
| João | JoaoPLS-1 |
| Helena | helenamoreto |
| Victor | Hcklz |

Nome e email configurados no Git definem autoria; a conta autenticada para o push é independente.


## Cadastros e histórico na recepção

A busca dos cadastros é enviada ao confirmar Buscar ou pressionar Enter; os filtros e a página ficam na URL e podem ser retomados ao voltar pelo navegador. Clientes aceitam nome ou telefone na busca. A API valida telefone brasileiro com DDD e impede duplicidade dentro da mesma empresa. Mensagens de validação aparecem junto ao campo, sem apagar o formulário. Atualizações dos filtros são sincronizadas para que limpar a situação e escolher uma data em sequência não restaure o filtro anterior.

O preço de serviço pode ser digitado com vírgula ou ponto e até duas casas decimais; ele é enviado como texto com centavos, sem aritmética de ponto flutuante. A duração deve ser inteira, de 5 a 600 minutos. Os novos dados do catálogo não substituem nome, duração e preço já contratados nas reservas existentes.

Ao desativar um profissional, a tela consulta a quantidade de atendimentos ainda AGENDADOS, incluindo pendências antigas, e avisa que eles não serão cancelados. A contagem orienta a recepção; ela não reserva nem bloqueia a agenda enquanto a confirmação está aberta. Não há exclusão de cadastros pela interface.

Formulários com alterações pedem confirmação antes de cancelar, voltar, navegar pelo menu ou trocar de empresa. A seleção e o cache só são limpos depois da navegação aceita. Fechar ou recarregar a aba usa a confirmação nativa do navegador quando disponível. Enquanto uma gravação está em andamento, o envio e a saída pela navegação interna ficam bloqueados. Falha de rede ou resposta de servidor incerta orienta consultar os cadastros antes de repetir o envio; as mutações não têm repetição automática.

O histórico pode ser aberto pela lista de clientes ou pelo submenu de agendamentos. Ele inclui todas as situações, com filtros por data e situação e paginação, na ordem do mais antigo ao mais recente. O horário usa o fuso da empresa, e os detalhes apresentam os serviços e valores registrados na reserva. A consulta de um cliente de outra empresa retorna indisponível.

Os testes de navegador também percorrem as gravações de cadastro e a validação de duplicidade pela API NestJS real, com somente a persistência substituída por dados isolados. Esses testes não acessam MySQL. As migrações e a suíte separada com MySQL real foram executadas com sucesso nos bancos locais indicados ao final.


## Reservas e finalização pela interface

A agenda abre no dia atual da empresa e permite filtrar data, profissional (inclusive inativos para consulta) e situação. Na seção de horários livres, selecionar até 20 serviços ativos e um profissional. Os horários vêm da API e consideram duração, expediente, fuso e reservas existentes. Um clique no horário abre a nova reserva com a seleção preenchida; a disponibilidade é consultada novamente.

No novo agendamento, buscar e selecionar um cliente existente ou cadastrar um cliente sem sair da tela. Telefone duplicado mantém os dados e busca o cadastro existente. Serviços e profissionais disponíveis para novas reservas são somente os ativos. O resumo mostra uma estimativa; os valores e serviços da confirmação são os devolvidos pela API. Conflito de horário preserva cliente e serviços, atualiza a disponibilidade e exige outra escolha.

Cada pedido de reserva usa uma chave UUID enviada em Idempotency-Key. Antes do envio, a chave e o corpo imutável são guardados em sessionStorage por empresa, sem nome ou telefone. Enquanto uma confirmação estiver incerta, o formulário bloqueia alterações e troca de contexto, oferecendo consulta do resultado. Se a consulta ainda retornar 404, a recepção pode repetir explicitamente o mesmo pedido com a mesma chave. Não há repetição automática de gravações. Após recarregar a mesma aba, abrir Novo agendamento na empresa original para recuperar a consulta pendente. Fechar a sessão do navegador ou limpar seu armazenamento elimina essa recuperação local; o atendimento eventualmente gravado continua consultável na agenda.

Nos detalhes do atendimento, concluir ou marcar falta só fica disponível a partir do início previsto. Cancelar é permitido até o instante final, inclusive, e mantém o histórico; após o fim previsto, só concluir ou marcar falta. As três ações exigem confirmação em modal, e a API revalida o estado e o prazo. Resposta incerta de finalização exige consultar a situação antes de repetir a mesma ação; as demais ações ficam bloqueadas até resolver a consulta. Uma atualização confirmada invalida as consultas da empresa para atualizar painel, agenda e histórico.

Os testes de navegador cobrem a reserva e o cancelamento contra NestJS com persistência isolada, conflitos controlados, perda de resposta antes e depois da gravação, recuperação após recarregar, chave e corpo reutilizados, cadastro rápido, conclusão, falta e tela de celular. Eles não comprovam transações MySQL; essa verificação foi feita pela suíte separada de 86 testes com banco real.

## Dados de demonstração

O seed foi executado e sua repetição foi validada no banco barbearia_trabalho_demo. Para preparar outro ambiente, configurar DATABASE_URL para um banco de desenvolvimento ou demonstração, aplicar as migrações e executar explicitamente:

```bash
npm run db:migrate
npm run db:seed
```

O comando gera Prisma, compila a API e executa scripts/seed.mjs pelo seed configurado no Prisma. Cada dia de demonstração prepara 10 atendimentos por empresa: 3 agendados (uma pendência antiga e duas reservas futuras), 3 concluídos, 2 cancelados e 2 faltas. Os estados finais usam datas anteriores, inseridas diretamente pelo seed para demonstração, sem passar pela restrição de agendar no passado da API. Não há seed automático ao iniciar a API. Os dados são fictícios: Aurora Centro (id 10001, fuso America/Sao_Paulo) e Aurora Vila (id 10002, fuso America/Manaus), com expediente de demonstração das 9h às 19h em todos os dias. Clientes têm nomes e telefones semelhantes nas duas empresas para demonstrar isolamento. Há profissionais e serviços ativos/inativos, serviços com durações diferentes, reservas futuras, pendências antigas e situações concluída, cancelada e falta. Um atendimento concluído mostra preço contratado de R$ 35,00, enquanto o catálogo atual mostra R$ 40,10.

Cadastros usam IDs reservados entre 10001 e 10104; os bancos ajustam sua sequência de IDs após as inserções. Colisão de empresa ou vínculo de outra empresa interrompe a transação sem sobrescrever registros. O seed não atualiza nem apaga cadastros e atendimentos existentes. Executá-lo outra vez no mesmo dia civil reaproveita os atendimentos; em outro dia, acrescenta cenários relativos à nova data, preservando o histórico anterior. Chaves de operação são determinísticas por empresa, data civil e cenário.

Alterações do usuário em catálogo, situação, expediente ou fuso são preservadas. Novos cenários incompatíveis com essas alterações ou com reservas existentes são omitidos e contados no resultado do comando. Um atendimento criado pelo seed e depois cancelado ou concluído não é reaberto em outra execução. O seed bloqueia execução com NODE_ENV=production e usa uma transação com a mesma ordem de coordenação por empresa.

O plano das datas, vínculos, chaves e snapshots é testado sem banco. Os testes de repetição, preservação de edições, colisão e rollback do seed em test/seed.integration-spec.ts passaram com MySQL real.

A configuração usa o [seed explícito do Prisma 7](https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/seeding).

## Verificação automatizada e CI

O workflow .github/workflows/ci.yml roda em pushes para main e parte/** e em pull requests. Ele instala pelo lockfile, gera Prisma, verifica tipagem, builds e lint da API/front/ferramentas, executa testes unitários e HTTP com persistência isolada e percorre os fluxos Playwright com Chromium. Em CI, um relatório HTML e as evidências disponíveis do navegador ficam como artefato por sete dias. Os resultados remotos ficam disponíveis nas [execuções da CI](https://github.com/JoaoPLS-1/trabalho-barbearia/actions/workflows/ci.yml).

A integração com MySQL foi validada localmente. Na CI, ela é um job manual: abrir Actions, selecionar Verificar aplicação e Run workflow na branch desejada, marcando mysql. Esse job cria MySQL 8.4 descartável, usa somente barbearia_test, aplica migrações, executa a integração, os dois ensaios de recepção com navegador e MySQL real e exercita o comando de seed duas vezes. Não utiliza credenciais pessoais nem o banco de desenvolvimento. As credenciais escritas no YAML são exclusivas do serviço temporário do job.

O job manual usa os [serviços descartáveis do GitHub Actions](https://docs.github.com/en/actions/tutorials/use-containerized-services/use-docker-service-containers). DATABASE_TEST_URL continua exigindo banco terminado em _test, diferente de DATABASE_URL. Os testes removem somente dados que a própria suíte criou; a suíte de seed recusa um namespace de demonstração previamente ocupado em vez de apagá-lo.

Para repetir localmente as verificações sem banco:

```bash
npm run db:generate
npm run typecheck
npm run build
npm run lint
npm run lint:tools
npm test
npm run test:e2e
npm run build:web
npm run lint:web
npm run test:web
npm run test:web:e2e
```

No Windows, configurar PLAYWRIGHT_CHANNEL=chrome para utilizar o navegador já instalado, conforme a seção Testes de navegador. npm run test:integration executa a suíte MySQL no banco exclusivo configurado em .env.test.local.

Os novos testes de interface percorrem reserva, consulta, cancelamento e troca de empresa pela API NestJS com persistência isolada. Também verificam que uma disponibilidade atrasada não aparece na empresa seguinte e que uma reserva incerta impede trocar de contexto até consultar seu resultado. Essas verificações não validam SQL, migrações ou locks. Os novos cenários de integração com MySQL cobrem pedidos divergentes com a mesma chave, reservas adjacentes simultâneas e disputa do intervalo completo de uma reserva com vários serviços; esses cenários passaram na execução local com MySQL real.

## Verificação local com MySQL

Em 26/11/2026, as cinco migrações foram aplicadas com sucesso em dois bancos novos no MySQL 8.4.0 local: barbearia_trabalho_demo, usado pela API, e barbearia_trabalho_test, exclusivo da suíte. Os bancos dos outros projetos não foram alterados.

Os 27 testes de integração passaram, cobrindo isolamento de empresas, concorrência, idempotência, rollback, reservas adjacentes, vários serviços, preservação de histórico e repetição do seed. A execução real identificou e corrigiu o campo de empresa repetido nos itens aninhados do seed; o Prisma já herda esse vínculo do agendamento.

O primeiro seed inseriu 12 atendimentos. A repetição inseriu zero e reaproveitou os mesmos 12. O banco de demonstração contém:

| Dados | Quantidade |
| --- | ---: |
| Empresas | 2 |
| Clientes | 6 |
| Profissionais | 6 |
| Serviços | 8 |
| Atendimentos | 12 |
| Itens contratados | 14 |

Há seis atendimentos AGENDADOS, dois CONCLUIDOS, dois CANCELADOS e dois FALTOU. Consultas pela API real confirmaram, por empresa, três clientes, três pendências (uma atrasada) e seis atendimentos no histórico. Consultar o cliente de uma empresa com o contexto da outra retornou 404. Ao final da suíte, o banco de testes ficou sem empresas e atendimentos criados pelos testes.

As conexões locais estão em .env e .env.test.local, ignorados pelo Git. Credenciais não são incluídas no repositório. Os resultados de MySQL acima são locais; o job de banco do GitHub é uma verificação independente, habilitada pela opção manual do workflow.

## Ensaio completo com MySQL real

Com `.env.test.local` configurado conforme Integração com MySQL e Chromium instalado, executar:

```bash
npm run test:acceptance
```

O comando valida o banco exclusivo terminado em `_test`, gera Prisma, aplica migrações, compila a API e inicia Vite na porta 5174 e NestJS na 43118. A API usa Prisma e MySQL reais, sem interceptar respostas. Manter essas portas livres. Não executar as suítes MySQL simultaneamente no mesmo banco.

O ensaio cria as duas empresas fictícias no banco de testes e recusa IDs de demonstração já ocupados. Ao terminar, remove somente os registros dessas empresas criados pelo ensaio. O banco apontado por `DATABASE_URL` permanece separado e preservado. Não executar seed manual nesse banco de testes antes do ensaio: o namespace precisa estar disponível.

Os dois cenários cobrem cadastro rápido, reserva com vários serviços, conclusão de pendência antiga, cancelamento, preço histórico após edição do catálogo, desativação com aviso, troca de empresa, isolamento e navegação no celular. Capturas ficam em `frontend/test-results/mysql/`. Com `CI=true`, o relatório HTML fica em `frontend/playwright-report/mysql/`; esses diretórios são ignorados pelo Git. Na CI manual, o relatório é disponibilizado como artefato por sete dias.

## Problemas comuns de instalação

- Entrada sem empresas: conferir `DATABASE_URL`, migrações e executar `npm run db:seed` no banco de demonstração.
- Erro de conexão: verificar serviço MySQL, banco existente e permissões do usuário indicado no `.env`. Senhas com caracteres reservados devem estar codificadas na URL.
- Erro de versão das ferramentas: conferir `node --version` e usar `.nvmrc`; instalar com `npm ci` na raiz.
- Falha de comunicação entre front e API: conferir porta 3000, `VITE_API_URL` e `CORS_ORIGINS`; reiniciar os processos após alterar os arquivos de ambiente.
- Porta ocupada nos testes: para manter a aplicação aberta, definir `PLAYWRIGHT_PORT=5175` no ambiente ao executar `npm run test:web:e2e`. Essa opção muda a porta do front e as origens dos cenários isolados. O ensaio MySQL continua usando suas portas próprias (5174 e 43118).

O sistema não possui autenticação por requisito do trabalho. O header de empresa controla o contexto e os vínculos, mas não identifica nem autoriza uma pessoa; uso público exige uma camada de autenticação e autorização.
