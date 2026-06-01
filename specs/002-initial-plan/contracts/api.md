# API Contracts & Webhooks

Este documento detalha os principais contratos expostos e consumidos pelo sistema (Frontend ↔ Backend ↔ IA). Para os contratos REST completos com roles, payloads e status codes, consulte `Backend.md` (Seção 3) e `Frontend.md` (Seção 6).

## 1. Backend REST API (Consumido pelo Frontend)

### 1.1. Autenticação
- **`POST /api/v1/auth/login`**: Retorna `{token, refreshToken, user: {id, name, email, role, tenantId}}`.
- **`POST /api/v1/auth/refresh`**: Troca refreshToken por novos tokens. Token antigo entra na blacklist Redis.

### 1.2. CRUD de Recursos
- **Cursos:** `GET/POST/PATCH/DELETE /api/v1/courses` — Paginação Spring. PATCH inclui `versionId` para Optimistic Locking.
- **Módulos:** `POST /api/v1/courses/{courseId}/modules` — Criação dentro do curso.
- **Lições:** `POST /api/v1/modules/{moduleId}/lessons` — Criação dentro do módulo.
- **Usuários:** `GET/POST/PUT/DELETE /api/v1/users` — Roles: ADMIN, MANAGER.
- **Tenants:** `GET/POST/PUT /api/v1/tenants` — Role: ADMIN.
- **Avaliações:** `GET /api/v1/assessments/{id}` e `POST /api/v1/assessments/submit`.

### 1.3. Mídia (Upload Assíncrono)
- **`GET /api/v1/media/upload-url`**: Retorna `{presignedUrl, key, expiresIn}`.
- **`POST /api/v1/media/upload-complete`**: Chamado pelo Frontend após o upload S3 terminar.
  - Request: `{"key": "uuid.mp4", "courseId": "..."}`
  - Response: `202 Accepted: {"mediaId": "uuid"}`
  - Efeito Colateral: Backend salva registro de MediaAsset e envia job de transcrição para IA via fila Celery/Redis.
- **`GET /api/v1/media/{id}/play`**: Retorna `{playUrl, expiresIn, subtitlesUrl?}`.

### 1.4. Progresso e Certificados
- **`POST /api/v1/progress/heartbeat`**: Body: `{enrollmentId, lessonId, watchedSeconds}`. Response: `204`.
- **`GET /api/v1/certifications`**: Lista certificados do usuário logado.
- **`GET /api/v1/certifications/{id}/download`**: Retorna `{downloadUrl}`.

### 1.5. SSE (Server-Sent Events)
- **`GET /api/v1/notifications/stream`**: Endpoint que retorna cabeçalho `text/event-stream`.
  - Frontend conecta e recebe payloads: `data: {"type": "TRANSCRIPTION_DONE", "message": "Vídeo transcrito com sucesso", "referenceId": "uuid"}`.
- **`GET /api/v1/notifications`**: REST fallback para buscar notificações não lidas após reconexão.
- **`PATCH /api/v1/notifications/{id}/read`**: Marca notificação como lida.

### 1.6. Fórum
- **`GET/POST /api/v1/courses/{courseId}/forums/threads`**: CRUD de threads vinculados a um curso.
- **`GET/POST /api/v1/forums/threads/{id}/posts`**: CRUD de posts dentro de um thread.

### 1.7. Analytics
- **`GET /api/v1/analytics/dashboards`**: Retorna métricas agregadas para gestores.
- **`GET /api/v1/activity-logs`**: Log de auditoria paginado.

## 2. IA API (Consumido exclusivamente pelo Backend)

Todos os endpoints exigem `Authorization: Bearer <AI_SERVICE_TOKEN>`.

- **`POST /api/v1/ia/chat`**: Chat RAG contextualizado.
  - Request: `{"message": "...", "tenantId": "uuid", "courseId": "uuid?", "userId": "uuid"}`
  - Response: `{"reply": "...", "sources": [{"chunkId": "uuid", "lessonTitle": "...", "score": 0.92}]}`

- **`POST /api/v1/ia/suggestions/trigger`**: Enfileira análise no Celery. Retorna `{"jobId": "uuid"}`.

- **`POST /api/v1/ia/assessments/generate`**: Geração automática de quiz.
  - Request: `{"lessonId": "uuid", "tenantId": "uuid", "numQuestions": 5}`
  - Response: `{"questions": [{"questionText": "...", "questionType": "MULTIPLE_CHOICE", "options": [...]}]}`

- **`GET /api/v1/ia/jobs/{jobId}`**: Status de um job assíncrono.

## 3. Webhooks Internos (IA → Backend)

- **`POST /api/v1/webhooks/ia/suggestions`**: Chamado pelo Worker Celery quando finaliza a tarefa de análise.
  - Body: `{"jobId": "...", "suggestionText": "...", "userId": "uuid", "tenantId": "uuid"}`
  - Auth: Exige `Authorization: Bearer <AI_SERVICE_TOKEN>`
  - Efeito Colateral: Backend salva no banco e notifica o Front via SSE.

- **Webhook de Transcrição:** O Worker Celery chama endpoint do Backend para atualizar `media_assets.transcription_status` e disparar notificação SSE ao instrutor.

## 4. Fluxo Completo de Integração: Upload → Transcrição → Notificação

```mermaid
sequenceDiagram
    participant F as Frontend
    participant B as Backend
    participant S3 as S3/MinIO
    participant IA as IA Service
    participant R as Redis

    F->>B: GET /api/v1/media/upload-url?filename=aula.mp4
    B->>S3: Generate Presigned URL
    B-->>F: {presignedUrl, key}
    F->>S3: PUT <presignedUrl> (upload direto)
    S3-->>F: 200 OK
    F->>B: POST /api/v1/media/upload-complete {key, courseId}
    B->>B: Salva MediaAsset (status=PENDING)
    B->>R: Enfileira job Celery (ia_transcription)
    B-->>F: 202 Accepted {mediaId}
    R->>IA: Worker pega job da fila
    IA->>S3: Download temporário do vídeo
    IA->>IA: Whisper transcrição + chunking + embeddings
    IA->>S3: Upload legendas .vtt
    IA->>B: POST /webhook (status=COMPLETED)
    B->>B: Atualiza MediaAsset + cria Notification
    B-->>F: SSE event: {type: "TRANSCRIPTION_DONE"}
```
