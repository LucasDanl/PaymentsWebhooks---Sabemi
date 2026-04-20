# Webhook de Pagamentos

Sistema para recebimento e processamento de notificações de pagamentos (Webhooks) de um banco parceiro. Garante idempotência, registra logs brutos e exibe status em painel administrativo.

## Tecnologias

- **Backend:** .NET 9 (C#) — porta 5165
- **Frontend:** React + Vite — porta 5173
- **Banco de Dados:** PostgreSQL 15 via Docker

---

## Pré-requisitos

Certifique-se de ter instalado:

- [Docker Desktop](https://www.docker.com/products/docker-desktop)
- [.NET 9 SDK](https://dotnet.microsoft.com/download)
- [Node.js 18+](https://nodejs.org/)

---

## Como executar

### 1. Clone o repositório

```bash
git clone <url-do-repositorio>
cd webhook-pagamentos
```

### 2. Suba o banco de dados

```bash
docker-compose up -d
```

### 3. Inicie o backend

```bash
cd backend
dotnet run
```

A API estará disponível em: `http://localhost:5165`  
Swagger (documentação interativa): `http://localhost:5165/swagger`

> No Swagger, clique em **Authorize** e insira a ApiKey: `minha-chave-secreta-123`

### 4. Inicie o frontend

Abra um novo terminal:

```bash
cd frontend
npm install
npm run dev
```

O painel estará disponível em: `http://localhost:5173`

---

## Autenticação

Todas as requisições precisam do header:

X-Api-Key: minha-chave-secreta-123


---

## Endpoints

| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/webhooks/pagamento` | Recebe notificação de pagamento |
| GET | `/webhooks/pagamentos` | Lista status dos contratos |
| GET | `/webhooks/logs` | Lista logs brutos de eventos |

### GET /webhooks/pagamentos — Filtros disponíveis
- `?status=LIQUIDADO`
- `?idContrato=101`

### GET /webhooks/logs — Filtros disponíveis
- `?status=ERRO`
- `?idContrato=101`

---

## Exemplos de requisições

### Enviar um pagamento
```bash
curl -X POST http://localhost:5165/webhooks/pagamento \
  -H "Content-Type: application/json" \
  -H "X-Api-Key: minha-chave-secreta-123" \
  -d '{
    "idTransacao": 1,
    "idContrato": 101,
    "valor": 1500.00,
    "dataPagamento": "2024-01-15T10:30:00Z",
    "status": "LIQUIDADO"
  }'
```

### Testar idempotência (mesmo idTransacao)
```bash
curl -X POST http://localhost:5165/webhooks/pagamento \
  -H "Content-Type: application/json" \
  -H "X-Api-Key: minha-chave-secreta-123" \
  -d '{
    "idTransacao": 1,
    "idContrato": 101,
    "valor": 1500.00,
    "dataPagamento": "2024-01-15T10:30:00Z",
    "status": "LIQUIDADO"
  }'
```

### Testar sem ApiKey (deve retornar 401)
```bash
curl -X POST http://localhost:5165/webhooks/pagamento \
  -H "Content-Type: application/json" \
  -d '{
    "idTransacao": 2,
    "idContrato": 102,
    "valor": 500.00,
    "dataPagamento": "2024-01-15T10:30:00Z",
    "status": "LIQUIDADO"
  }'
```

### Listar pagamentos com filtro
```bash
curl http://localhost:5165/webhooks/pagamentos?status=LIQUIDADO \
  -H "X-Api-Key: minha-chave-secreta-123"
```

### Listar logs
```bash
curl http://localhost:5165/webhooks/logs \
  -H "X-Api-Key: minha-chave-secreta-123"
```

---

## Banco de Dados

### Tabela `log_eventos_brutos`
Registra todos os eventos recebidos, incluindo duplicatas e erros.

| Campo | Tipo | Descrição |
|-------|------|-----------|
| Id | int | PK auto-increment |
| IdTransacao | int | ID da transação |
| IdContrato | int | ID do contrato (FK) |
| Valor | float | Valor do pagamento |
| Status | text | PENDENTE / SUCESSO / DUPLICADO / ERRO |
| StatusContrato | text | Status do contrato no momento |
| DataRegistro | timestamp | Data/hora do registro |

### Tabela `status_contrato`
Reflete o estado atual de cada contrato após processamento.

| Campo | Tipo | Descrição |
|-------|------|-----------|
| IdContrato | int | PK |
| Status | text | LIQUIDADO / PENDENTE / ERRO |
| ValorTotal | float | Valor acumulado |
| DataCriacao | timestamp | Data de criação |
| DataUltimaAtualizacao | timestamp | Última atualização |

---

## Estrutura do projeto

webhook-pagamentos/
├── docker-compose.yml
├── README.md
├── backend/
│   ├── Controllers/
│   │   └── WebhooksController.cs
│   ├── Data/
│   │   └── AppDbContext.cs
│   ├── DTOs/
│   │   └── TransacaoDTO.cs
│   ├── Models/
│   │   ├── LogEventosBrutos.cs
│   │   └── StatusContrato.cs
│   ├── Migrations/
│   ├── appsettings.json
│   └── Program.cs
└── frontend/
├── src/
│   ├── App.jsx
│   └── api.js
└── package.json