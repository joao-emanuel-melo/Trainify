# Tasks: Trainify LMS B2B

**Input**: Design documents from `/specs/002-initial-plan/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/api.md

**Organization**: Tasks agrupadas por user story com dependências explícitas, Story Points (Fibonacci), critérios de aceite e indicadores de paralelismo.

## Format: `[ID] [P?] [SP] [Story?] Description`

- **[P]**: Pode rodar em paralelo (arquivos distintos, sem dependência)
- **[SP]**: Story Points (Fibonacci: 1, 2, 3, 5, 8, 13)
- **[Story]**: User Story associada (US1-US8)

---

## Phase 1: Setup (Shared Infrastructure) — Total: 19 SP

**Purpose**: Inicialização do projeto, estrutura do monorepo e infraestrutura Docker.
**Depende de**: Nada (primeira fase).

- [x] T001 [P] (3 SP) Inicializar monorepo com pastas `backend/`, `frontend/`, `ia-service/` e `.gitignore` na raiz. (CA: Pastas criadas com READMEs).
- [x] T002 (5 SP) Configurar `docker-compose.yml` com PostgreSQL 15 (pgvector), Redis e MinIO. Incluir healthchecks, volumes persistentes e portas documentadas no `quickstart.md`. (CA: `docker-compose up -d` sobe os 3 serviços saudáveis. `psql` conecta e `CREATE EXTENSION vector` funciona).
- [x] T003 (5 SP) Inicializar Spring Boot 3 + Java 17 no `backend/` com dependências: Web, Security, Data JPA, Postgres, Liquibase, Redis, Validation, Resilience4j. Configurar `application.yml` e profile `dev`. (CA: `./mvnw spring-boot:run` sobe na porta 8080 conectado ao banco).
- [x] T004 (3 SP) Inicializar React 18 + Vite no `frontend/` com TypeScript, TailwindCSS, Zustand, Axios, react-router-dom, react-i18next. Configurar `.env` com `VITE_API_BASE_URL`. (CA: `npm run dev` roda na porta 5173).
- [x] T005 (3 SP) Inicializar FastAPI + Python 3.11 no `ia-service/` com `requirements.txt` (FastAPI, uvicorn, celery, redis, sqlalchemy, pgvector, langchain, openai, boto3, pydantic-settings). Criar endpoint `/health`. (CA: `uvicorn app.main:app` responde na porta 8000. `/health` retorna 200).

---

## Phase 2: Foundational (Blocking Prerequisites) — Total: 21 SP

**Purpose**: Infraestrutura core obrigatória antes de qualquer user story.
**Depende de**: Phase 1 concluída.

- [x] T006 [P] (8 SP) Criar changelog Liquibase completo com tabelas `tenants`, `users`, `notifications`, `activity_logs`. Habilitar RLS e criar policies de isolamento em `users`, `notifications`, `activity_logs`. Criar extensões `uuid-ossp` e `vector`. Inserir seed (tenant + admin padrão). (CA: Liquibase roda sem erro. RLS comprovado: query sem tenant retorna 0 rows).
- [x] T007 [P] (5 SP) Implementar `TenantInterceptor` (Hibernate `StatementInspector`) que executa `SET LOCAL app.current_tenant_id = ?` extraindo do `SecurityContextHolder`. (CA: Queries filtradas automaticamente por tenant sem WHERE explícito).
- [x] T008 [P] (3 SP) Implementar `GlobalExceptionHandler` (`@ControllerAdvice` + RFC 7807 `ProblemDetail`). Tratar: `MethodArgumentNotValid` (422 + validationErrors), `AccessDeniedException` (403), `EntityNotFoundException` (404), `OptimisticLockException` (409), `BusinessException` customizada. (CA: Todos os erros retornam JSON ProblemDetail).
- [x] T009 (5 SP) Configurar roteamento React Router com `<PrivateRoute>`, `<RoleGuard>`, layout com Sidebar/Navbar. Configurar Zustand provider e i18n. Definir CSS Custom Properties para tematização. (CA: Rotas públicas (/login) e privadas (/) funcionam. Redirect para login se não autenticado).

**Checkpoint**: Foundation ready — user story implementation can begin.

---

## Phase 3: User Story 1 — Autenticação, RBAC e Gestão de Usuários — Total: 45 SP

**Goal**: Login seguro JWT e navegação baseada em roles.
**Depende de**: Phase 2 (RLS, GlobalExceptionHandler).

- [x] T010 [P] (3 SP) [US1] Criar entidades JPA `Tenant` e `User` com `@Version`, `@Where(deleted_at IS NULL)`, `@SQLDelete`, CHECK constraints mapeados. (CA: Tabelas mapeadas, testes unitários das constraints).
- [x] T011 (5 SP) [US1] Implementar `SecurityConfig` (SecurityFilterChain default-deny), `JwtUtil` (geração/validação com claims: sub, tenantId, role, email), `JwtAuthenticationFilter`. (CA: Senhas BCrypt, rotas bloqueadas por default, JWT válido libera acesso).
- [x] T012 (3 SP) [US1] Criar `POST /api/v1/auth/login` retornando `{token, refreshToken, user}`. Incluir rate limiting (5 tentativas/min). Tratar conta desativada (423). (CA: Login com credenciais corretas retorna JWT. Login errado retorna 401. Rate limit funciona).
- [x] T013 (5 SP) [US1] Criar `POST /api/v1/auth/refresh`. Token antigo entra na blacklist Redis (chave: `blacklist:<jti>`, TTL: tempo restante). Refresh blacklisted retorna 401. (CA: Refresh funciona. Token antigo é rejeitado).
- [x] T014 (5 SP) [US1] Criar CRUD `GET/POST/PUT/DELETE /api/v1/users` e `GET/POST/PUT /api/v1/tenants` com `@PreAuthorize`. Soft delete em users. UNIQUE(tenant_id, email). (CA: ADMIN lista/cria/edita users. STUDENT recebe 403. Email duplicado retorna 409).
- [x] T015 [P] (5 SP) [US1] Criar interceptor Axios (`frontend/src/config/api.ts`): injeta Bearer, captura 401 → refresh transparente com fila de requests pendentes → retry. Se refresh falha → logout. Captura 409 → toast conflito. Captura 422 → erros inline. (CA: Token expirado é renovado sem o usuário perceber. Requests paralelos durante refresh são enfileirados e reenviados).
- [x] T016 (3 SP) [US1] Criar `authStore` Zustand: `{user, token, refreshToken, isAuthenticated, login(), logout(), refreshSession()}`. Persistir token em memória (não localStorage por segurança). (CA: State reativo, logout limpa estado).
- [x] T017 (5 SP) [US1] Implementar Tela de Login com validação de formulário, loading state, tratamento de erros (401, 423), redirect pós-login para `/`. (CA: Login funcional E2E. Erros exibidos inline).
- [x] T018 [P] (3 SP) [US1] Desenvolver Tela de Perfil do Usuário com edição de nome e senha. (CA: Usuário edita dados, salva com sucesso).
- [x] T019 (8 SP) [US1] Desenvolver Tela de Gestão de Usuários (data table paginada, filtros por role, modal de criação/edição, ação de desativação). (CA: ADMIN lista, cria, edita role, desativa usuários. Paginação funciona).

---

## Phase 4: User Story 2 — Catálogo de Cursos — Total: 34 SP

**Goal**: Criação de trilhas de aprendizado e catálogo público.
**Depende de**: Phase 3 (Auth funcional).

- [x] T020 [P] (5 SP) [US2] Criar entidades JPA `Course`, `Module`, `Lesson`, `Assessment`, `AssessmentQuestion`, `AssessmentOption` com cascades, orphanRemoval e constraints. (CA: Relações mapeadas, cascade delete funciona).
- [x] T021 (5 SP) [US2] Criar changelog Liquibase para `courses`, `modules`, `lessons`, `assessments`, `assessment_questions`, `assessment_options`, `enrollments` com índices, RLS e CHECK constraints. (CA: Migração sem erros, RLS ativo).
- [x] T022 (5 SP) [US2] Implementar `CourseService` com regras: publishCourse valida ≥1 módulo com ≥1 lição cada. Implementar `EnrollmentService` com UNIQUE(tenant,user,course). Cache Redis na listagem pública (`@Cacheable/@CacheEvict`). (CA: Publicação sem módulo retorna 422. Matrícula duplicada retorna 409).
- [x] T023 (5 SP) [US2] Criar endpoints `GET/POST/PATCH/DELETE /courses`, `PATCH /courses/{id}/publish`, `POST /courses/{id}/enroll`, `POST /courses/{courseId}/modules`, `POST /modules/{moduleId}/lessons`. (CA: CRUD funcional com @PreAuthorize, Optimistic Locking, paginação).
- [x] T024 [P] (5 SP) [US2] Construir Tela "Catálogo de Cursos" (grid paginado com cards, filtros, busca). Exibir progresso se matriculado. (CA: Listagem paginada funcional, filtros aplicam).
- [x] T025 (8 SP) [US2] Construir Tela "Course Builder" (wizard multi-step: dados → módulos/lições → revisão → publicar). Restrita a INSTRUCTOR/ADMIN. (CA: Instrutor cria curso DRAFT, adiciona módulos e lições, publica).
- [x] T025.5 (1 SP) [US2] Criar Tela "Detalhe do Curso" com ementa, módulos e botão "Matricular-se". (CA: Aluno se matricula com sucesso, botão muda para "Continuar").

---

## Phase 5: User Story 3 — Upload de Mídia (S3-First) — Total: 15 SP

**Goal**: Upload de vídeos via S3 Presigned URLs.
**Depende de**: Phase 4 (Courses existem).

- [x] T026 [P] (3 SP) [US3] Criar entidade JPA `MediaAsset` e changelog Liquibase com `transcription_status`, `s3_key` UNIQUE, RLS. (CA: Tabela criada com constraints).
- [x] T027 (5 SP) [US3] Implementar `GET /api/v1/media/upload-url` (gera Presigned PUT URL via AWS SDK), `POST /upload-complete` (salva MediaAsset + enfileira job IA), `GET /media/{id}/play` (gera Presigned GET URL + subtitlesUrl). Configurar `@PostRemove` EntityListener para deleção assíncrona no S3. (CA: Presigned URL válida. Upload-complete registra no banco e enfileira job).
- [x] T028 (5 SP) [US3] Construir componente `UploadMedia.tsx`: validação de tipo/tamanho, barra de progresso real (XHR progress event), fluxo presigned → PUT → confirm. (CA: Upload de vídeo 500MB funciona. Barra de progresso real. Erros de tipo/tamanho exibidos antes do upload).
- [x] T028.5 (2 SP) [US3] Integrar `MediaAsset` no `LessonForm` do Course Builder: field para selecionar/fazer upload de vídeo por lição. (CA: Instrutor associa vídeo a uma lição).

---

## Phase 6: User Story 4 — Assincronia, Whisper e SSE — Total: 23 SP

**Goal**: Transcrição automática e notificações em tempo real.
**Depende de**: Phase 5 (MediaAsset existe, job enfileirado).

- [x] T029 [P] (8 SP) [US4] Implementar Celery tasks no `ia-service`: `transcribe_media` (download S3 → Whisper → upload .vtt → chunking → embeddings → webhook ao Backend). Configurar queues `ia_transcription` e `ia_suggestions`. (CA: Worker processa vídeo, legendas aparecem no S3, embeddings inseridos no banco com tenant_id correto).
- [x] T030 [P] (3 SP) [US4] Implementar `GET /api/v1/notifications/stream` (SseEmitter por userId). Registry em memória com cleanup de emitters mortos. (CA: SSE conecta e recebe eventos em tempo real).
- [x] T031 (3 SP) [US4] Implementar webhook `POST /api/v1/webhooks/ia/suggestions` e `POST /api/webhooks/ia/transcriptions`. (CA: Webhook recebido → notificação criada → SSE disparado → front recebe).
- [x] T032 (2 SP) [US4] Integrar disparo do job Celery no `upload-complete` do Backend (enfileira via Redis). (CA: Upload-complete dispara job automaticamente).
- [x] T033 (5 SP) [US4] Implementar `useNotifications.ts` hook com `EventSource`, reconexão com backoff exponencial, fallback REST ao reconectar. Drawer de notificações com badge de unread. (CA: SSE recebido exibe toast. Reconexão funciona após queda de rede. Notificações pendentes carregadas via REST).
- [x] T033.5 (2 SP) [US4] Criar changelog Liquibase adicionando RLS em `notifications`. Criar `NotificationService` no Backend. (CA: Notifications isoladas por tenant).

---

## Phase 7: User Story 5 — Player e Chat IA — Total: 44 SP

**Goal**: Player com heartbeat e chatbot RAG contextual.
**Depende de**: Phase 4 (Enrollments), Phase 6 (Embeddings existem para RAG).

- [x] T034 (5 SP) [US5] Implementar `POST /api/v1/progress/heartbeat` (upsert `lesson_progress`). Emitir `@Async` event para consolidar `enrollment.progress_percentage`. Marcar enrollment COMPLETED ao atingir 100%. Criar changelog para `lesson_progress` com UNIQUE(enrollment_id, lesson_id). (CA: Heartbeat grava progresso. Percentage recalculado. 100% marca COMPLETED).
- [x] T035 (3 SP) [US5] Implementar proxy `POST /api/v1/ia/chat` no Backend com OpenFeign + Resilience4j CircuitBreaker (timeout 5s). Fallback retorna mensagem amigável. Rate limiting: 30 req/min. (CA: Chat funciona. Timeout retorna fallback amigável 200. Rate limit funciona).
- [ ] T036 (8 SP) [US5] Implementar endpoint `POST /api/v1/ia/chat` real no FastAPI com LangChain RAG + pgvector. Filtro `tenant_id` + `course_id` opcional. Prompt engineering com system message, proteção contra injection, limite de tokens. (CA: Chat responde baseado no conteúdo do curso. Tenant isolation comprovado. Prompt injection bloqueado).
- [x] T037 (8 SP) [US5] Construir Player UI (`Player.tsx`): video.js/HTML5, heartbeat 10s resiliente (pausa se offline, retoma ao reconectar, refresh transparente de token), sidebar com lista de lições (checkmarks de progresso), panel de leitura. (CA: Vídeo reproduz. Heartbeat a cada 10s comprovado nos logs. Progresso visual atualiza).
- [/] T038 (5 SP) [US5] Integrar componente Chat IA no sidebar do Player (`IAAssistant.tsx`): UI tipo chat, lista mensagens, envia com courseId para contextualizar. Tratar fallback 503. (CA: Chat funcional dentro do Player. Fallback exibido quando IA offline).
- [x] T039 (5 SP) [US5] Criar CRUD `/api/v1/courses/{courseId}/forums/threads` e `/forums/threads/{id}/posts` com `@PreAuthorize` (inscrito no curso). Changelog para `forum_threads` e `forum_posts` com RLS. (CA: Threads e posts criados e listados. Acesso restrito a inscritos).
- [x] T040 (5 SP) [US5] Construir Tela de Fórum (`Forum.tsx`): listagem de threads paginada, criação de thread, visualização de posts com respostas. (CA: Fórum funcional E2E).
- [x] T040.5 (5 SP) [US5] Criar página dedicada do Assistente IA (`IAAssistant.tsx` full page) com seleção de curso e histórico de conversa. (CA: Página acessível pela sidebar. Chat funcional com seleção de contexto).

---

## Phase 8: User Story 6 — Avaliação e Certificados — Total: 31 SP

**Goal**: Quizzes e certificação automática.
**Depende de**: Phase 7 (Heartbeat/Progress para calcular 100%).

- [ ] T041 (5 SP) [US6] Criar `POST /api/v1/assessments/submit`: valida matrícula, verifica se já aprovado (409), salva respostas em `user_assessment_answers`, calcula score, publica evento `AssessmentSubmittedEvent`. Criar changelog para `user_assessment_answers` e `certifications` com UNIQUEs e RLS. (CA: Submissão correta calcula score. Resubmissão bloqueada após aprovação).
- [ ] T042 (5 SP) [US6] Implementar `CertificateEventListener` (`@Async @EventListener`): escuta `AssessmentSubmittedEvent`, valida progress 100% + score >= passing_score, cria `Certification`, cria `Notification` ao aluno. (CA: Certificado emitido automaticamente. Aluno notificado via SSE).
- [ ] T043 (5 SP) [US6] Criar `GET /api/v1/assessments/{id}` (sem is_correct nas options), `POST /assessments/{id}/questions` (INSTRUCTOR cria questões), `GET /api/v1/certifications` e `GET /certifications/{id}/download`. (CA: Quiz renderizável sem respostas. Instrutor cria questões. Certificados listáveis e downloadáveis).
- [/] T044 (5 SP) [US6] Construir UI de Quiz (`AssessmentForm.tsx`): renderiza questões, seleção de alternativas, submit, exibe score. Bloqueia reenvio se já aprovado. (CA: Quiz funcional. Reenvio bloqueado. Score exibido).
- [/] T045 (3 SP) [US6] Renderizar botão "Baixar Certificado" condicional na UI (visível se certification existe). Construir Carteira de Certificados (`Certifications.tsx`). (CA: Certificado baixável. Carteira lista todos os certificados do aluno).
- [ ] T046 (8 SP) [US6] Implementar `POST /api/v1/ia/assessments/generate` no FastAPI: lê embeddings da lesson, gera quiz JSON compatível com assessment_questions/options. Timeout 30s no OpenFeign. Construir UI "Gerar com IA" no Assessment Builder. (CA: Quiz gerado pela IA. JSON compatível com insert no banco. Instrutor pode editar antes de salvar).

---

## Phase 9: Backoffice & Analytics — Total: 18 SP

**Purpose**: Ferramentas de análise para Gestores.
**Depende de**: Fases 3-8 (dados reais necessários para métricas).

- [ ] T047 [P] (5 SP) Implementar `GET /api/v1/analytics/dashboards` (SQL agregado + Cache Redis TTL 5min): totalUsers, activeCourses, completionRate, avgScore, topCourses, engagementByDepartment. (CA: Métricas corretas e cacheadas).
- [ ] T048 [P] (3 SP) Implementar `GET /api/v1/activity-logs` com paginação, filtros por actionType e dateRange. Implementar `AuditEventListener` que grava ações relevantes. (CA: Logs registrados automaticamente. Listagem paginada com filtros).
- [/] T049 (5 SP) Construir Tela de Dashboards (`Dashboards.tsx`) com gráficos (recharts). Cards KPI, gráfico de barras (conclusão por curso), gráfico de linha (engajamento no tempo). (CA: Gráficos renderizam dados reais).
- [ ] T050 (3 SP) Construir Tela de Log de Auditoria (`ActivityLogs.tsx`): data table paginada com filtros de data e tipo. (CA: Tabela paginada funcional com filtros).
- [ ] T050.5 (2 SP) Construir Tela de Configuração de Tenants (`TenantSettings.tsx`): edição de nome, cores, logo. (CA: ADMIN edita tenant e cores aplicam na UI).

---

## Phase 10: Polish & Cross-Cutting — Total: 21 SP

**Purpose**: Qualidade, testes e refinamentos.
**Depende de**: Pode rodar em paralelo a partir da Phase 4.

- [ ] T051 [P] (5 SP) Validar cobertura de unit tests (JUnit 5 + Mockito) para `AuthService`, `CourseService`, `EnrollmentService`, `AssessmentService`. (CA: ≥80% cobertura nos services).
- [ ] T052 (8 SP) Escrever testes E2E (Playwright) para fluxos: Login → Criar Curso → Publicar → Matricular → Player → Heartbeat → Quiz → Certificado. (CA: Fluxo completo automatizado passa verde).
- [ ] T053 [P] (3 SP) Refinar i18n: extrair todas as strings hardcoded para arquivos de tradução (pt-BR, en-US). (CA: Nenhuma string hardcoded na UI. Switch de idioma funciona).
- [ ] T054 [P] (3 SP) Implementar Lazy Loading (React.lazy + Suspense) nas páginas admin, player e assessment builder. (CA: Bundle inicial reduzido. Chunks carregam sob demanda).
- [ ] T055 (2 SP) Revisar acessibilidade (ARIA labels, keyboard navigation, contraste) e SEO (meta tags, titles). (CA: Lighthouse accessibility ≥ 85).

---

## Dependencies & Execution Order

```mermaid
graph TD
    P1[Phase 1: Setup] --> P2[Phase 2: Foundation]
    P2 --> P3[Phase 3: Auth/RBAC]
    P3 --> P4[Phase 4: Cursos]
    P4 --> P5[Phase 5: Upload S3]
    P5 --> P6[Phase 6: SSE/Whisper]
    P4 --> P7[Phase 7: Player/Chat]
    P6 --> P7
    P7 --> P8[Phase 8: Quiz/Cert]
    P3 --> P9[Phase 9: Analytics]
    P4 --> P10[Phase 10: Polish]
```

- **Phases 1-3**: Sequenciais e bloqueantes. A infraestrutura, RLS e autenticação são pré-requisitos absolutos.
- **Phases 4-5**: Sequenciais (Upload depende de Courses existir).
- **Phase 6**: Depende de Phase 5 (MediaAsset + job Celery).
- **Phase 7**: Depende de Phase 4 (Enrollments) e Phase 6 (Embeddings para RAG).
- **Phase 8**: Depende de Phase 7 (Heartbeat para calcular 100% de progresso).
- **Phase 9**: Depende de Phase 3 (Users para métricas), pode iniciar UI em paralelo com mocks.
- **Phase 10**: Pode iniciar gradualmente a partir da Phase 4.

## Resumo de Esforço

| Fase | SP | % do Total |
|---|---|---|
| Phase 1: Setup | 19 | 7% |
| Phase 2: Foundation | 21 | 8% |
| Phase 3: Auth/RBAC | 45 | 17% |
| Phase 4: Cursos | 34 | 13% |
| Phase 5: Upload S3 | 15 | 6% |
| Phase 6: SSE/Whisper | 23 | 9% |
| Phase 7: Player/Chat | 44 | 17% |
| Phase 8: Quiz/Cert | 31 | 12% |
| Phase 9: Analytics | 18 | 7% |
| Phase 10: Polish | 21 | 8% |
| **Total** | **271** | **100%** |
