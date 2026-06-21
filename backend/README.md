# Modus Creative Backend

Backend inicial em NestJS para testar login, hierarquia e permissoes da Modus Creative.

## Stack

- NestJS + TypeScript
- PostgreSQL
- Prisma
- JWT

## Usuarios de teste

| Pessoa | E-mail | Senha | Acesso |
|---|---|---|---|
| Ruan Miguel Moraes | `ruan@moduscreative.com` | `ruan123` | Tudo |
| Caio Henrique Melodinif | `caio@moduscreative.com` | `caio123` | Sites + criativos de imagem |
| Matheus Mendes | `matheus@moduscreative.com` | `matheus123` | Criativos de video |

## Rodar local

```bash
cp .env.example .env
npm install
docker compose up -d
npm run prisma:migrate -- --name init
npm run prisma:seed
npm run dev
```

Sistema:

```txt
http://localhost:3000
```

API:

```txt
http://localhost:3000/api
```

## Rotas principais

Login:

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "ruan@moduscreative.com",
  "password": "ruan123"
}
```

Usar o token retornado:

```http
Authorization: Bearer SEU_TOKEN
```

Rotas:

```txt
GET   /api/auth/me
GET   /api/dashboard/summary
GET   /api/users
PATCH /api/profile/me
PATCH /api/profile/password
GET   /api/creatives
GET   /api/websites
GET   /api/tasks
```

## Regras de permissao

- Dashboard: todos acessam.
- Ruan: acesso total.
- Caio: sites, produtos, criativos de imagem, tarefas e perfil.
- Matheus: criativos de video, tarefas e perfil.
- A permissao fica no banco, na tabela `permissions`.

O frontend fica em `../frontend` e e servido pelo proprio NestJS.
