# Modus Creative completo

Projeto com o front atual preservado e backend NestJS integrado.

Para Railway, use o arquivo `README-RAILWAY.md`.

## Estrutura

```txt
modus-creative/
  frontend/
    index.html
    style.css
    script.js

  backend/
    src/
    prisma/
    package.json
    docker-compose.yml
```

O frontend e o backend ficam separados no projeto, mas o backend serve o front.
Voce acessa tudo por:

```txt
http://localhost:3000
```

## Requisitos

Instale antes:

```txt
Node.js 20+
Docker Desktop
```

## Como executar

Entre na pasta do backend:

```bash
cd backend
```

Crie o arquivo de ambiente:

```bash
cp .env.example .env
```

Instale as dependencias:

```bash
npm install
```

Suba o PostgreSQL:

```bash
npm run db:up
```

Crie as tabelas:

```bash
npm run prisma:migrate -- --name init
```

Crie os usuarios e dados iniciais:

```bash
npm run prisma:seed
```

Rode o sistema:

```bash
npm run dev
```

Abra:

```txt
http://localhost:3000
```

## Logins

```txt
Ruan Miguel Moraes
E-mail: ruan@moduscreative.com
Senha: ruan123
Acesso: tudo
```

```txt
Caio Henrique Melodinif
E-mail: caio@moduscreative.com
Senha: caio123
Acesso: dashboard, produtos, sites, criativos de imagem, tarefas, ponto e comentarios
```

```txt
Matheus Mendes
E-mail: matheus@moduscreative.com
Senha: matheus123
Acesso: dashboard, criativos de video, tarefas, ponto e comentarios
```

## O que foi integrado

```txt
- Login saiu do JavaScript e foi para o backend
- Token JWT salvo no navegador
- Menu aparece conforme permissao do usuario
- Ruan ve tudo
- Caio ve sites e criativos de imagem
- Matheus ve criativos de video
- Dashboard continua liberado para todos
- Front manteve index.html, style.css e visual original
- Backend serve o frontend em http://localhost:3000
```

## Se precisar resetar o banco

Dentro de `backend/`:

```bash
npm run db:down
npm run db:up
npm run prisma:migrate -- --name init
npm run prisma:seed
```
