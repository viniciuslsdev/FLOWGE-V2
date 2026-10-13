# FlowGE

Gestão profissional para engenharia civil e rotina de obras: projetos, obras, equipes, medições, financeiro e documentos em um único lugar.

Monorepo com dois aplicações independentes:

```
FlowGE/
├── backend/    API Express + Prisma (porta 3000)
├── frontend/   TanStack Start em modo SPA + Tailwind v4 (porta 5173)
├── docker-compose.yml
└── .env.example
```

## Pré-requisitos

- Node.js 22+ e npm 10+
- PostgreSQL 14+ (ou Docker/Podman para subir via `docker compose`)
- `git`

## Configuração

```bash
# 1. Variáveis de ambiente
cp .env.example .env                 # raiz (usado pelo docker compose)
cp backend/.env.example backend/.env # API local

# 2. Gere um segredo forte e cole em backend/.env e .env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

# 3. Bancos de dados (postgreSQL local)
sudo -u postgres createuser --interactive --pwprompt flowge   # senha: flowge
sudo -u postgres createdb -O flowge flowge_v2
sudo -u postgres createdb -O flowge flowge_v2_test

# 4. Dependências
cd backend  && npm install
cd ../frontend && npm install
```

As variáveis são validadas com Zod na inicialização da API. Se algo estiver
errado, a aplicação não sobe e lista o que corrigir.

## Comandos

### Backend (`backend/`)

| Comando | Descrição |
| --- | --- |
| `npm run dev` | API em desenvolvimento com reload (`tsx watch`) |
| `npm run build` | Gera o cliente Prisma e compila para `dist/` |
| `npm start` | Sobe a API compilada |
| `npm test` | Testes Jest (`TEST=true`, usa `flowge_v2_test`) |
| `npm run typecheck` | Checagem de tipos sem gerar saída |
| `npm run prisma:migrate` | Cria/aplica migration em desenvolvimento |
| `npm run prisma:deploy` | Aplica migrations pendentes (produção) |
| `npm run prisma:seed` | Povoa o banco com dados de demonstração |
| `npm run prisma:studio` | Interface web do banco |

### Frontend (`frontend/`)

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Dev server em `http://localhost:5173` |
| `npm run build` | Build de produção em `dist/` |
| `npm run preview` | Serve o build de produção |
| `npm run typecheck` | Checagem de tipos |

### Com Docker/Podman

Na raiz (usa o `.env` da raiz):

```bash
docker compose up -d        # sobe postgres + api
docker compose ps           # status
docker compose logs -f api  # logs
docker compose down         # para (mantém volumes)
docker compose down -v      # para e apaga os volumes
```

> Sem Docker nesta máquina? O Podman atende o mesmo arquivo:
> `systemctl --user start podman.socket` e
> `DOCKER_HOST=unix:///run/user/$UID/podman/podman.sock docker compose up -d`.

## Arquitetura

- `Route → Controller → Service → Repository`: controllers não importam
  repositories, services não dependem de Express.
- Rotas sob o prefixo `/api/v1`.
- Erros respondem sempre `{ "erro": { "codigo": "...", "mensagem": "..." } }`.
- Frontend acessa a API apenas pela camada central em `frontend/src/services/api.ts`
  (token em `localStorage`, headers, tratamento de erro e redirecionamento).

## Endpoints de saúde

```bash
curl http://localhost:3000/api/v1/saude   # {"ok":true}
curl http://localhost:5173/                # shell SPA
```

## Padrões do projeto

- Commits no formato Conventional Commits (`feat(backend): ...`).
- `.env` e `backend/src/generated/` nunca entram no repositório.
- Português brasileiro na UI, nos comentários e nos identificadores.
