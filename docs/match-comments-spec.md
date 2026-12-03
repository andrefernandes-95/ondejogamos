# Comentários por jogo

Estado: implementado localmente; por publicar · 2026-12-03

## Problema e público
Organizadores e jogadores precisam de esclarecer detalhes práticos de uma futebolada no próprio link do jogo. A hipótese é que conversas curtas reduzam dúvidas antes da inscrição e ajudem o jogo a acontecer. Ainda não há dados que comprovem esse efeito.

## Decisões de produto
- Os comentários são públicos para quem abrir o jogo. O nome de apresentação do autor também é público; não expor email. O utilizador é informado antes de publicar.
- Qualquer utilizador autenticado pode escrever, mesmo sem inscrição, para fazer perguntas antes de participar. Ler não exige conta. Voltar ao jogo depois de entrar.
- Texto simples, 1–1000 caracteres após remover espaços exteriores; sem HTML, anexos, respostas encadeadas ou notificações. Mostrar os mais recentes primeiro, com acesso aos anteriores.
- Autor e organizador podem remover comentários; o servidor verifica permissões. Jogos cancelados mantêm o histórico de leitura, mas não aceitam novos comentários. Jogos passados continuam abertos para conversa. A remoção é permanente.
- Comentários não são inscrições nem prova de presença. Sem métricas ou notificações novas nesta versão. Rever uso e necessidades de moderação com organizadores antes de expandir.

## Critérios de aceitação
1. Na página de um jogo, visitantes veem a conversa e uma mensagem útil quando vazia; falhas são indicadas e recuperáveis.
2. Uma pessoa autenticada publica e vê o resultado, com validação e estados de envio. Quem não tem sessão encontra acesso à autenticação com retorno ao jogo.
3. Conteúdo e nome são apresentados como texto; o servidor rejeita entrada inválida, jogo inexistente ou cancelado e escrita anónima.
4. Apenas o autor ou organizador remove um comentário. A página continua funcional em pt-PT e inglês e em ecrãs pequenos.
5. A migração é aditiva e os testes cobrem validação, isolamento por jogo, autorização e estado do jogo.

## Plano
- [x] Criar migração e serviço de persistência com validação e controlo de concorrência com cancelamento.
- [x] Expor API autenticada para alterações e leitura pública limitada por páginas.
- [x] Acrescentar conversa aos detalhes do jogo, com estados de erro, vazio e autenticação.
- [x] Testar com PostgreSQL descartável e verificações do projeto; rever o diff e documentar limitações.

## Registo
- 2026-12-03: pedido da funcionalidade e escolha explícita: leitura pública; escrita por utilizadores autenticados. Spec única reúne decisões, plano e resultados.
- 2026-12-03: implementada e aplicada migração local; validação no navegador de leitura anónima, retorno após início de sessão e publicação. Um comentário de teste permanece no jogo local 1.

## Mudanças e verificação
- Migração aditiva, API e serviço para ler, publicar e remover, com paginação de 50 comentários e bloqueio concorrente com cancelamento; UI localizada em pt-PT e en.
- Passaram 60 testes, incluindo integração PostgreSQL isolada; passaram TypeScript, lint e build. A compilação mantém um aviso existente sobre rastreio de ficheiros de retratos. Teste adicional cobre rejeição de caracteres nulos.
- Revisão: controlo de acesso e validação no servidor; texto apresentado sem HTML; histórico preservado após cancelamento. Ainda não existem mecanismos automáticos de denúncia, limitação de ritmo ou notificações: avaliar moderação e abuso com os organizadores antes de divulgação alargada. Verificação manual realizada no navegador local, sem auditoria formal de acessibilidade ou teste em vários dispositivos.
- A migração precisa de ser aplicada em produção no processo de deploy antes de usar a funcionalidade; não foi feito push nem deploy.
