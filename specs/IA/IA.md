# Especificação Técnica: IA (Microsserviço Inteligente)

## 1. Arquitetura do Serviço e Segurança

- **Framework:** FastAPI (Python 3.11).
- **Consumo Híbrido da IA:**
  - **Serviço Backend Proxy:** Componentes menores do Frontend (como o Chat Widget flutuante) e webhooks assíncronos consomem a IA através do Backend Java (Proxy em `POST /api/chat`), que por sua vez roteia para o microsserviço FastAPI via OpenFeign com `Authorization: Bearer <AI_SERVICE_TOKEN>`.
  - **Acesso Direto via Client-Side (Assistente Completo):** A nova tela principal do Assistente de IA (`/assistant` no Frontend) consome diretamente a API do provedor (ex: SDK `@google/genai` com `GEMINI_API_KEY`) contornando o backend.
    > [!WARNING]
    > **Atenção de Segurança:** A injeção da `GEMINI_API_KEY` diretamente no build do frontend (Vite) expõe a credencial do provedor de IA aos usuários finais. Em ambientes produtivos rigorosos, recomenda-se que essa integração direta seja substituída por um mecanismo de *Token Vending* ou que a página de assistente retorne a consumir o backend proxy. Por ora, o contrato oficial assume esse acesso direto para a tela principal de IA no Frontend.
- **Segurança da Rede (Microsserviço):** O FastAPI opera numa subnet privada (DMZ) acessível apenas pelo Backend. O CORS deve ser **totalmente desativado** (`allow_origins=[]`).
- **Health Check:** Endpoint `GET /health` (PermitAll) retornando `200: { "status": "ok", "version": "1.0.0" }`.

## 2. Contratos REST

O FastAPI deve ser configurado para padronizar seus erros em compatibilidade com o formato RFC 7807 que o Backend Java espera.

### 2.1. Endpoints Expostos

| Método | Path | Auth | Request Body | Response 2xx |
|---|---|---|---|---|
| POST | `/api/v1/ia/chat` | Bearer Token | `{ "message": "...", "tenantId": "uuid", "courseId": "uuid?", "userId": "uuid" }` | `200: { "reply": "...", "sources": [{"chunkId": "uuid", "lessonTitle": "...", "score": 0.92}] }` |
| POST | `/api/v1/ia/assessments/generate` | Bearer Token | `{ "lessonId": "uuid", "tenantId": "uuid", "numQuestions": 5 }` | `200: { "questions": [{ "questionText": "...", "questionType": "MULTIPLE_CHOICE", "options": [{ "optionText": "...", "isCorrect": true }] }] }` |
| POST | `/api/v1/ia/suggestions/trigger` | Bearer Token | `{ "userId": "uuid", "tenantId": "uuid", "enrollments": [...] }` | `202: { "jobId": "uuid" }` |
| GET | `/api/v1/ia/jobs/{jobId}` | Bearer Token | - | `200: { "jobId": "uuid", "status": "PENDING|PROCESSING|COMPLETED|FAILED", "result": {...}? }` |
| GET | `/health` | PermitAll | - | `200: { "status": "ok" }` |

### 2.2. Tratamento de Erros (RFC 7807)

| Cenário | Status | Resposta JSON |
|---|---|---|
| Token inválido ou ausente | 401 | `{"title": "Unauthorized", "status": 401, "detail": "Token de serviço ausente ou inválido"}` |
| Quota OpenAI excedida | 429 | `{"title": "Too Many Requests", "status": 429, "detail": "Limite de processamento da IA atingido. Tente novamente mais tarde."}` |
| Contexto do curso vazio (sem embeddings) | 404 | `{"title": "Not Found", "status": 404, "detail": "Documentos não encontrados para RAG no curso especificado."}` |
| Timeout do LLM Provider | 504 | `{"title": "Gateway Timeout", "status": 504, "detail": "LLM Provider não respondeu a tempo."}` |

## 3. Funcionalidades (Pipelines)

### 3.1. RAG (Chatbot Proxy)
- Para as chamadas originadas via Backend (Widget), o LangChain busca vetores na tabela `ai_embeddings` no PostgreSQL (`pgvector`).
- **Isolamento de Tenant:** Todas as buscas vetoriais recebem obrigatoriamente o `tenant_id` no filtro SQL (`WHERE tenant_id = :tid`).
- **Limites:** Máximo de `4096` tokens no contexto recuperado. Máximo de `1024` tokens na resposta.

### 3.2. Análise Sugestiva de Desempenho (Celery + Redis)
- **Fluxo (Job Assíncrono):**
  1. O Backend chama `POST /api/v1/ia/suggestions/trigger` com dados de progresso.
  2. Retorna `202 Accepted` imediatamente.
  3. Worker do Celery processa a consulta contra o LLM.
  4. Ao concluir, o Worker chama via HTTP o endpoint do Backend (`POST /api/webhooks/ia/suggestions`).

### 3.3. Transcrição e Processamento de Mídia (Whisper)
- Worker processa arquivo S3, gera `.vtt` e embeddings via text-embedding. Ao concluir, chama webhook.

### 3.4. Geração Automática de Avaliações (Auto-Quiz)
- Acesso síncrono para retornar JSON de perguntas e respostas.

## 4. Consistência do Modelo de Dados
- **ORM:** `SQLAlchemy` com driver `asyncpg` ou `psycopg2`.
- O SQLAlchemy deve realizar `SET LOCAL app.current_tenant_id = ?` ao abrir transação para compatibilidade com o RLS da tabela `ai_embeddings`.

## 5. Configurações (Variáveis de Ambiente)
```env
# Conexões Compartilhadas
POSTGRES_URL=postgresql://user:pass@postgres:5432/trainify_db
REDIS_URL=redis://redis:6379/0

# Serviço e Integração
AI_SERVICE_TOKEN=token_super_secreto_compartilhado_com_java
BACKEND_WEBHOOK_URL=http://backend:8080/api/webhooks/ia/suggestions
OPENAI_API_KEY=sk-proj-...
OPENAI_MODEL=gpt-4o
WHISPER_MODEL=whisper-1
```
