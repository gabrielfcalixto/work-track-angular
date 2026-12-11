# WorkTrack (front)

Este é o front do WorkTrack, um sistema de projetos, horas e faturamento mensal que eu uso como vitrine. Fiz em Angular 17 com PrimeNG porque é a stack que uso no trabalho e queria um lugar pra mostrar como eu organizo esse tipo de projeto fora do dia a dia.

A API (Java 21 e Spring Boot) está em [work-track-api](https://github.com/gabrielfcalixto/work-track-api), e o README de lá conta a parte mais interessante: outbox, Kafka, emissão de NFS-e, concorrência. Aqui eu falo do que fiz do lado do navegador.

![Faturamento](docs/faturamento.png)

## O que tem aqui

- Login, dashboard, projetos, tarefas, lançamento de horas e perfil (a parte que existia desde a primeira versão).
- **Clientes**: cadastro com busca. CPF e CNPJ são validados na API e a mensagem de erro aparece do jeito que ela devolve.
- **Faturamento**: lista de faturas com filtro, diálogo de "fechar mês" com prévia do valor antes de confirmar, acompanhamento do status até a nota sair, download do PDF e botão de reprocessar nota (só admin).
- **Painel admin**: métricas, gráficos, trilha de auditoria paginada no servidor, eventos do outbox e botões pra rodar os jobs na mão.

![Fechamento do mês](docs/fechamento.png)
![Painel admin](docs/painel-admin.png)

## Como rodar

Com a API de pé (o jeito mais fácil é o `docker compose up -d` do repositório da API):

```bash
npm install
npm start          # http://localhost:4200
```

Usuários de demonstração: `admin`, `gestor`, `dev`, com a senha que foi definida em `DEMO_PASSWORD` na API.

Também dá pra subir tudo junto: clone os dois repositórios lado a lado e, na pasta da API, rode `docker compose --profile web up -d --build`. O front fica em http://localhost:4200, servido pelo nginx.

## Decisões que valem explicar

### Refresh token sem o usuário perceber

O access token dura 15 minutos. Quando uma requisição volta 401, o interceptor chama `/auth/refresh`, guarda os tokens novos e repete a requisição original. Se o refresh também falhar, aí sim desloga.

O detalhe que me pegou: a tela do painel admin faz várias requisições ao mesmo tempo. Se o token venceu, todas tomam 401 juntas, e cada uma chamava o refresh. Como a API troca o refresh token a cada uso, a segunda chamada já usava um token morto e derrubava a sessão. Resolvi guardando o refresh em andamento num observable compartilhado (`shareReplay`), então quem chega depois espera o mesmo resultado. Tem teste unitário só pra esse caso.

### Fechar o mês sem duplicar

O botão de confirmar manda um header `Idempotency-Key`. A chave é gerada quando o diálogo abre, não quando o botão é clicado. Assim, se a pessoa clicar duas vezes ou a requisição for repetida, é a mesma chave, e a API devolve a mesma fatura em vez de criar outra.

Depois de fechar, a emissão da nota e o e-mail acontecem em segundo plano. Como isso leva alguns segundos, a tela consulta a fatura a cada 3 segundos por até um minuto e mostra o status mudando. Sei que dava pra fazer com SSE ou WebSocket, mas pra um processo que leva segundos e acontece uma vez por mês, polling simples resolve e é mais fácil de entender.

### Nada de URL fixa e nada de CORS em produção

Antes cada service tinha `http://localhost:8080` escrito no código. Agora vem do `environment`. No build de produção a URL é `/api`, e o nginx repassa pra API. Como o navegador vê tudo na mesma origem, não precisa de CORS.

Isso rendeu um bug que achei pelo E2E: o login funcionava no `ng serve` e dava 403 no nginx. O nginx estava repassando o host sem a porta, o Spring comparava `localhost:8081` (origem) com `localhost` (host), achava que era uma requisição de outro site e bloqueava. Repassar `X-Forwarded-Host` com a porta resolveu. Deixei comentado no `docker/nginx.conf.template`.

### Telas novas carregadas sob demanda

O build de produção já estourava o limite de tamanho antes de eu mexer (por causa do PrimeNG e do Chart.js). Em vez de só aumentar o limite, coloquei Clientes, Faturamento e Painel admin em módulos lazy. Quem é só desenvolvedor nunca baixa o código do painel admin. As rotas também têm guard por papel, mas quem garante a permissão de verdade é a API.

### Formato brasileiro

Registrei o locale `pt-BR` e o real como moeda padrão. Parece detalhe, mas a primeira versão do faturamento mostrava "R$4,550.00", e numa tela de dinheiro isso passa uma impressão ruim.

## Testes

- **Unitários** (Jasmine e Karma): interceptor (token no header, refresh e repetição, um refresh só pra várias requisições, logout quando o refresh falha) e a função que transforma o erro da API em mensagem. `npm run test:ci`.
- **E2E** (Playwright): rodam contra a stack inteira, com API, MySQL, Kafka, Redis e Mailpit de verdade. O teste principal cria um cliente, lança horas, fecha o mês pela tela e espera a fatura chegar em "Enviada", o que só acontece se o outbox, o Kafka, a nota, o PDF e o e-mail funcionaram. Os outros cobrem login, senha errada, permissão por papel, sessão continuando depois que o token vence, cadastro de cliente com CNPJ inválido e o painel admin.

```bash
# com a API e o front rodando
E2E_PASSWORD=<sua DEMO_PASSWORD> npm run e2e
```

No CI, o workflow baixa o repositório da API, sobe tudo com o docker compose e roda os testes E2E contra o build de produção servido pelo nginx.

## Stack

Angular 17, PrimeNG 17, Chart.js, RxJS, Jasmine e Karma, Playwright, nginx, Docker e GitHub Actions.
