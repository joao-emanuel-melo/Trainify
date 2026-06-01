# Trainify LMS - Quickstart Guide

Este guia descreve como inicializar o ambiente de desenvolvimento local para todas as stacks do Trainify LMS.

## Pré-requisitos

Certifique-se de ter as seguintes ferramentas instaladas em sua máquina local:
- Docker e Docker Compose v2+ (para orquestração de banco e serviços de infra)
- Java 17 (JDK) e Maven 3.9+ (para o Backend Spring Boot)
- Node.js (v18+) e npm/pnpm (para o Frontend React)
- Python 3.11+ e pip (para o Serviço de IA)

## 1. Inicializando a Infraestrutura Base (Docker)

No diretório raiz do projeto, inicie os serviços de banco de dados (PostgreSQL com extensão `pgvector`), broker de mensagens (Redis) e storage (MinIO).

```bash
docker-compose up -d postgres redis minio
```

Aguarde os containers ficarem saudáveis:
```bash
docker-compose ps
# Todos os serviços devem estar "healthy" ou "Up"
```

**Portas padrão:**
| Serviço | Porta | Credenciais |
|---|---|---|
| PostgreSQL | 5432 | user: `trainify` / pass: `trainify123` / db: `trainify_db` |
| Redis | 6379 | Sem senha (dev) |
| MinIO (S3) | 9000 (API) / 9001 (Console) | user: `minioadmin` / pass: `minioadmin` |

**Após o MinIO subir**, acesse o Console (`http://localhost:9001`) e crie o bucket `trainify-media`. Habilite a policy de CORS para aceitar PUTs do `http://localhost:5173` (frontend).

## 2. Configurando o Backend (Spring Boot)

O backend depende do banco de dados estar no ar. O Liquibase cuidará de rodar as migrações automaticamente no startup.

```bash
cd backend

# Copie as configurações de exemplo
cp src/main/resources/application-example.yml src/main/resources/application-dev.yml

# Edite application-dev.yml com as credenciais locais (ver tabela acima)

# Inicie o backend
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
```

A API estará disponível em `http://localhost:8080`.

**Variáveis essenciais (`application-dev.yml`):**
```yaml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/trainify_db
    username: trainify
    password: trainify123
  data:
    redis:
      host: localhost
      port: 6379

app:
  ai:
    service-url: http://localhost:8000
    service-token: dev-ai-token-123
  s3:
    bucket: trainify-media
    region: us-east-1
    endpoint: http://localhost:9000
    access-key: minioadmin
    secret-key: minioadmin
  jwt:
    secret: dev-jwt-secret-key-must-be-256-bits-long-for-hs256
    expiration-ms: 900000        # 15 min
    refresh-expiration-ms: 604800000  # 7 dias
```

## 3. Configurando o Serviço de IA (FastAPI)

O serviço de IA requer as dependências do Python para os pipelines de RAG, Whisper e Celery.

```bash
cd ia-service

# Crie e ative o ambiente virtual
python3 -m venv venv
source venv/bin/activate

# Instale as dependências
pip install -r requirements.txt

# Configure o .env (copie do exemplo)
cp .env.example .env
# Edite .env com: POSTGRES_URL, REDIS_URL, AI_SERVICE_TOKEN, OPENAI_API_KEY, AWS_*
```

**Inicie o Celery Worker (terminal separado):**
```bash
cd ia-service && source venv/bin/activate
celery -A app.worker.celery_app worker --queues=ia_transcription,ia_suggestions --loglevel=info
```

**Inicie a API do FastAPI:**
```bash
cd ia-service && source venv/bin/activate
uvicorn app.main:app --reload --port 8000
```

O Swagger da API de IA estará em `http://localhost:8000/docs`.

## 4. Configurando o Frontend (React + Vite)

O Frontend se comunicará com o Backend via URL configurada no `.env`.

```bash
cd frontend

# Instale dependências
npm install

# Configure o .env
cp .env.example .env
# Conteúdo padrão:
# VITE_API_BASE_URL=http://localhost:8080
# VITE_ENVIRONMENT=development
# VITE_DEFAULT_LOCALE=pt-BR

# Inicie o servidor de desenvolvimento
npm run dev
```

O Frontend estará acessível em `http://localhost:5173`.

## 5. Dados de Seed (Desenvolvimento)

Após o backend estar rodando, execute os seeds para ter dados iniciais:
```bash
# Liquibase já cria o tenant e admin padrão no startup
# Credenciais padrão:
#   Email: admin@trainify.dev
#   Password: Admin@123
#   Role: ADMIN
#   Tenant: Trainify Dev
```

---
**Troubleshooting Geral:**
- **RLS:** Erros de permissão no PostgreSQL geralmente significam que o `tenant_id` não foi injetado na sessão. Verifique se o token JWT contém o claim `tenantId` e se o `TenantInterceptor` está ativo.
- **Upload falha:** Verifique se o MinIO tem o bucket `trainify-media` criado e com CORS configurado para a origin `http://localhost:5173`.
- **Celery não processa:** Verifique se o Redis está rodando (`redis-cli ping` deve retornar `PONG`) e se o Worker do Celery está escutando as queues corretas.
- **IA 401:** O `AI_SERVICE_TOKEN` deve ser idêntico entre `application-dev.yml` (backend) e `.env` (ia-service).
