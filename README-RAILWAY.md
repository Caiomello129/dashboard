# Deploy no Railway

Esta versao esta preparada para rodar no Railway sem Docker no seu PC.

## 1. Subir no GitHub

Na pasta principal do projeto:

```bash
git init
git add .
git commit -m "primeira versao modus creative"
git branch -M main
git remote add origin LINK_DO_REPOSITORIO
git push -u origin main
```

## 2. Criar projeto no Railway

1. Acesse Railway.
2. Clique em `New Project`.
3. Escolha `Deploy from GitHub repo`.
4. Selecione o repositorio do projeto.
5. Adicione um banco em `Add Service` > `Database` > `PostgreSQL`.

## 3. Variaveis do app

No servico do app, va em `Variables` e adicione:

```env
DATABASE_URL=${{Postgres.DATABASE_URL}}
JWT_SECRET=troque-por-uma-chave-grande-e-secreta
JWT_EXPIRES_IN=7d
PORT=${{PORT}}
```

Se o nome do banco no Railway nao for `Postgres`, clique no banco e copie a variavel `DATABASE_URL`.

## 4. Comandos no Railway

Se o Railway nao detectar sozinho, configure:

Build Command:

```bash
npm run build
```

Start Command:

```bash
npm run start
```

Pre-deploy Command:

```bash
npm run railway:predeploy
```

O `pre-deploy` cria as tabelas no PostgreSQL e roda o seed com Ruan, Caio e Matheus.

## 5. Logins

```txt
Ruan: ruan@moduscreative.com / ruan123
Caio: caio@moduscreative.com / caio123
Matheus: matheus@moduscreative.com / matheus123
```

## 6. Abrir o sistema

Depois do deploy, abra a URL gerada pelo Railway.

O backend serve o frontend automaticamente, entao a URL principal ja abre o sistema.
