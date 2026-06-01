# Feature Specification: Trainify LMS B2B (MVP)

Esta especificação define as User Stories em ordem de prioridade para o desenvolvimento do SaaS Trainify LMS. Cada história está mapeada para sua stack, critérios de aceitação de alto nível e dependências.

## P1: Infraestrutura Multi-Tenant e Setup Base
Como administrador do sistema, quero ter uma infraestrutura que isole totalmente os dados entre tenants (empresas clientes), para garantir a segurança da informação.

- **Backend:** Setup Spring Boot 3, configuração do Interceptor `StatementInspector` para injetar `tenant_id` (RLS). Liquibase inicial com tabelas base. `GlobalExceptionHandler` (RFC 7807).
- **Frontend:** Setup React/Vite com roteamento base (Public/Private routes), i18n configurado e tematização de CSS (Custom Properties) baseada no tenant.
- **Database:** Criação das tabelas base (`tenants`, `users`, `notifications`, `activity_logs`) com policies de RLS habilitadas e extensões `uuid-ossp` + `pgvector`.
- **IA:** Setup FastAPI com health check, autenticação de máquina (Bearer token), e conexão ao PostgreSQL/Redis.
- **Critérios de Aceite:** Docker Compose sobe todos os serviços. RLS comprovado: query sem tenant_id retorna 0 rows. Liquibase roda sem erros.

## P2: Autenticação, RBAC e Gestão de Usuários
Como usuário corporativo, quero realizar login de forma segura e ver funcionalidades apenas condizentes com minha Role (ADMIN, MANAGER, INSTRUCTOR, STUDENT).

- **Backend:** Autenticação JWT (Access 15min, Refresh 7d), `POST /api/v1/auth/login` e `/refresh`, blacklist de Refresh Token no Redis, `@PreAuthorize` por método, Rate Limiting no login. CRUD de Users e Tenants.
- **Frontend:** Tela de Login, interceptor Axios com refresh transparente + fila de requests, `authStore` Zustand, `<PrivateRoute>` e `<RoleGuard>`, Tela de Perfil, Tela de Gestão de Usuários (Backoffice).
- **Database:** Tabela `users` com `UNIQUE(tenant_id, email)`, `CHECK(role IN (...))`, `version_id`.
- **Critérios de Aceite:** Login retorna JWT. Refresh funciona transparentemente. Role errada retorna 403. Admin consegue listar/criar/editar usuários. Heartbeat do player continua funcionando mesmo com token expirado (renovado automaticamente).

## P3: Estrutura do Catálogo de Cursos
Como instrutor, quero criar e organizar o conteúdo em trilhas lógicas (Cursos, Módulos, Lições e Avaliações).

- **Backend:** CRUD em `/api/v1/courses` (com `@Version` e Optimistic Locking), endpoints para criar módulos (`/courses/{id}/modules`) e lições (`/modules/{id}/lessons`). Regra: DRAFT → PUBLISHED só com ≥1 módulo e ≥1 lição por módulo. Endpoint de enrollment. Cache Redis na listagem pública.
- **Database:** Tabelas `courses`, `modules`, `lessons`, `assessments`, `enrollments` com cascades e índices.
- **Frontend:** Tela "Course Builder" (wizard multi-step restrito a INSTRUCTOR/ADMIN), Tela "Catálogo de Cursos" (grid paginado para todos), Tela "Detalhe do Curso" com botão de matrícula.
- **Critérios de Aceite:** Instrutor cria curso DRAFT. Publicação bloqueada sem módulos (422). Aluno se matricula. Edição concorrente gera 409.

## P4: Upload de Mídia (S3-First)
Como instrutor, quero realizar upload de vídeos de aulas sem gargalos de conexão.

- **Backend:** `GET /api/v1/media/upload-url` (Presigned URL) e `POST /api/v1/media/upload-complete` (registra MediaAsset e dispara job IA). `GET /api/v1/media/{id}/play` (Presigned URL de leitura + URL de legendas se disponível).
- **Frontend:** Componente de upload com barra de progresso real (`XMLHttpRequest.progress`), validação de tipo (mp4, webm) e tamanho (max 2GB). Fluxo: pegar URL → PUT direto no S3 → confirmar.
- **Database:** Tabela `media_assets` com `transcription_status` (PENDING/PROCESSING/COMPLETED/FAILED).
- **Critérios de Aceite:** Upload de 500MB funciona sem timeout. Arquivo aparece no MinIO. MediaAsset registrado no banco. Job de transcrição enfileirado.

## P5: Reprodutor e Progresso (Player & Heartbeat)
Como aluno, quero assistir ao curso em um player fluido, onde meu progresso seja salvo em tempo real.

- **Backend:** `POST /api/v1/progress/heartbeat` (upsert em `lesson_progress`). Evento assíncrono recalcula `enrollment.progress_percentage`. Ao atingir 100%, marca enrollment como COMPLETED.
- **Frontend:** Player com `video.js` ou HTML5 nativo. Heartbeat a cada 10s (resiliente a perda de rede e expiração de token). Sidebar com lista de lições e checkmarks de progresso. Materiais de leitura.
- **Database:** Tabelas `enrollments` e `lesson_progress` com `UNIQUE(enrollment_id, lesson_id)`.
- **Critérios de Aceite:** Heartbeat a cada 10s registra progresso. Progresso consolidado corretamente. Barra de progresso não avança se aluno pular vídeo. Token expirado é renovado sem interromper o heartbeat.

## P6: Assincronia, SSE e Whisper IA
Como aluno, quero que minhas aulas tenham legenda automaticamente, e ser notificado quando estiverem prontas.

- **IA Service:** Celery task `ia_transcription`: download S3 → Whisper → upload .vtt → chunking → embeddings → webhook ao Backend. Celery task `ia_suggestions`: análise de padrões → webhook.
- **Backend:** Webhook `POST /api/v1/webhooks/ia/suggestions` (atualiza MediaAsset, cria Notification, dispara SSE). `GET /api/v1/notifications/stream` (SseEmitter por userId). REST `GET /api/v1/notifications` (fallback).
- **Frontend:** Drawer de Notificações consumindo `EventSource` com reconexão (backoff exponencial). Fallback REST ao reconectar. Toast ao receber evento.
- **Critérios de Aceite:** Upload → Whisper processa em background → legendas aparecem no S3 → instrutor recebe notificação SSE → embeddings disponíveis para chat. Reconexão SSE funciona após queda de rede.

## P7: Chatbot (RAG) e Fórum
Como aluno, quero tirar dúvidas diretamente na aula ou em um fórum com outros alunos e receber ajuda imediata da IA (treinada no material do meu curso/tenant).

- **IA Service:** Endpoint `POST /api/v1/ia/chat` com LangChain + pgvector. Filtro RLS por `tenant_id` e opcionalmente `course_id`. Prompt injection protection.
- **Backend:** Proxy `POST /api/v1/ia/chat` com Resilience4j CircuitBreaker (timeout 5s, fallback amigável). CRUD do fórum: `GET/POST /courses/{id}/forums/threads` e `/threads/{id}/posts`.
- **Frontend:** Componente Chat IA no sidebar do Player e página dedicada. Tela de Fórum com threads e respostas paginadas. Botão "Gerar Quiz com IA" no Assessment Builder.
- **Critérios de Aceite:** Chat responde com base no conteúdo transcrito do curso. Isolamento de tenant comprovado. Fallback funciona quando IA está offline. Fórum funcional com criação de tópicos e respostas.

## P8: Avaliação e Emissão de Certificados
Como aluno, quero resolver um teste ao final do curso e, caso atinja 100% de progressão e nota aprovativa (>= passing_score), obter um certificado.

- **Backend:** Submissão de quiz: valida matrícula, salva respostas em `user_assessment_answers`, calcula score, publica evento. `CertificateEventListener`: escuta evento, valida progressão 100% + nota >= passing_score, cria registro em `certifications`, cria notificação.
- **IA Service:** `POST /api/v1/ia/assessments/generate`: gera quiz de N perguntas baseado nas transcrições. Output JSON compatível com `assessment_questions` + `assessment_options`.
- **Database:** Tabelas `assessment_questions`, `assessment_options`, `user_assessment_answers`, `certifications` com constraints UNIQUE.
- **Frontend:** UI de Quiz com timer visual, bloqueio de reenvio após aprovação, botão condicional "Baixar Certificado" (visível só se `certification` existir), Carteira de Certificados.
- **Critérios de Aceite:** Aluno com 100% de progresso + nota >= 70 recebe certificado automaticamente. Aluno reprovado pode retomar o quiz. Certificado é baixável como URL. Quiz gerado pela IA é editável pelo instrutor antes de publicar.
