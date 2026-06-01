# Especificação Técnica: Backend (API e Lógica de Negócio)

## 1. Arquitetura e Padrões de Comunicação
O Backend utiliza **Spring Boot 3** e **Java 17**.
- **Multi-Tenancy (Isolamento de Dados):** O sistema opera em modelo SaaS White-label. Todas as rotas autenticadas filtram automaticamente dados pelo `tenant_id` extraído do Token JWT, impedindo vazamento entre empresas clientes.
- **Event-Driven Architecture:** Uso extensivo de Spring Application Events (`@EventListener` assíncrono) para emissão de certificados, envio de e-mails transacionais e gravação de logs de auditoria sem bloquear a thread HTTP.
- **Tempo Real (SSE):** O backend provê suporte a Server-Sent Events (SSE) nativo (`SseEmitter` do Spring) em endpoints de notificação para informar o frontend instantaneamente sobre conclusão de jobs da IA ou novas menções em fóruns, sendo mais leve e unidirecional em comparação a WebSockets.
- **Datas:** Todas as datas são armazenadas e trafegadas como `java.time.Instant` (UTC). O Jackson está configurado para serializar `Instant` como ISO 8601 (`2026-05-25T23:00:00Z`).
- **Paginação:** Suporte nativo a `Pageable` do Spring Data (`page`, `size`, `sort`). O output JSON deve envelopar a lista em um objeto paginado (`content`, `page`).
- **Tratamento de Erros (RFC 7807):** Uso do `@ControllerAdvice` estendendo `ResponseEntityExceptionHandler` com suporte a `ProblemDetail`. Todos os retornos de erro 4xx e 5xx possuem `type`, `title`, `status`, `detail`, `instance`. Para erros de validação (`422`), inclui `validationErrors: [{field, message}]`.

## 2. Segurança (RBAC) e Permissões Granulares

- **Princípio Default-Deny:** Qualquer rota não listada explicitamente no `SecurityFilterChain` exige autenticação (`anyRequest().authenticated()`).
- **Roles Disponíveis:** `ADMIN`, `MANAGER`, `INSTRUCTOR`, `STUDENT`. Hierarquia de permissão: ADMIN > MANAGER > INSTRUCTOR > STUDENT.
- **JWT Claims:** O token JWT contém: `sub` (userId), `tenantId`, `role`, `email`, `iat`, `exp`. O `tenantId` é extraído pelo `TenantInterceptor` para injeção no RLS.
- **Renovação de Token:** O Access Token tem TTL curto (15 min). O Refresh Token tem prazo longo (7 dias) e a cada renovação (`POST /api/auth/refresh`), o token antigo entra na blacklist do Redis (chave: `blacklist:<jti>`, TTL: tempo restante do token). Se o Refresh Token estiver na blacklist, retorna `401`.

## 3. Contratos REST Estritos

Os endpoints exigem header `Content-Type: application/json`. Todas as respostas paginadas seguem o formato Spring. **Nota Importante:** O Frontend modificado utiliza o prefixo `/api` sem o versionamento de versão explícito `/v1/` no base path (Base URL padrão configurado em `api.ts` é `http://localhost:3333/api`).

### 3.1. Autenticação
| Método | Path | Roles | Response 2xx | Erros |
|---|---|---|---|---|
| POST | `/api/auth/login` | PermitAll | 200: `{ token, refreshToken, user: {id, name, email, role, tenantId, avatar} }` | 401 (Credenciais Inválidas), 423 (Conta Desativada) |
| POST | `/api/auth/refresh` | PermitAll | 200: `{ token, refreshToken }` | 401 (Token expirado/blacklisted) |

### 3.2. Gestão de Usuários e Tenants
| Método | Path | Roles | Response 2xx | Erros |
|---|---|---|---|---|
| GET | `/api/users` | ADMIN, MANAGER | 200: `Page<UserDto>` | 403 |
| GET | `/api/users/{id}` | ADMIN, MANAGER, ou próprio | 200: `UserDto` | 403, 404 |
| POST | `/api/users` | ADMIN, MANAGER | 201: `UserDto` | 403, 409 (email duplicado), 422 |
| PUT | `/api/users/{id}` | ADMIN, MANAGER | 200: `UserDto` | 403, 404, 409 |
| PUT | `/api/users/{id}/avatar` | Autenticado (Próprio usuário) | 200: `UserDto` | 403, 404, 422 |
| DELETE | `/api/users/{id}` | ADMIN | 204 No Content (Soft Delete) | 403, 404 |
| GET | `/api/tenants` | ADMIN | 200: `Page<TenantDto>` | 403 |
| POST | `/api/tenants` | ADMIN | 201: `TenantDto` | 403, 409 (domínio duplicado), 422 |
| PUT | `/api/tenants/{id}` | ADMIN | 200: `TenantDto` | 403, 404, 422 |

### 3.3. Cursos e Conteúdo
| Método | Path | Roles | Response 2xx | Erros |
|---|---|---|---|---|
| GET | `/api/courses` | PermitAll (Listagem pública: apenas PUBLISHED) | 200: `Page<CourseDto>` | 400 |
| GET | `/api/courses/{id}` | Autenticado | 200: `CourseDetailDto` (inclui modules e lessons) | 404 |
| POST | `/api/courses` | ADMIN, INSTRUCTOR | 201: `CourseDto` | 422, 403 |
| PATCH | `/api/courses/{id}` | ADMIN, INSTRUCTOR (dono) | 200: `CourseDto` | 404, 403, 409 (Conflito versão) |
| PATCH | `/api/courses/{id}/publish` | ADMIN, INSTRUCTOR (dono) | 200: `CourseDto` | 422 (sem módulos), 403, 404 |
| DELETE | `/api/courses/{id}` | ADMIN | 204 No Content (Soft Delete) | 403, 404 |
| POST | `/api/courses/{courseId}/modules` | ADMIN, INSTRUCTOR (dono) | 201: `ModuleDto` | 403, 404, 422 |
| POST | `/api/modules/{moduleId}/lessons` | ADMIN, INSTRUCTOR (dono) | 201: `LessonDto` | 403, 404, 422 |
| POST | `/api/courses/{courseId}/enroll` | Autenticado (STUDENT) | 201: `EnrollmentDto` | 409 (já matriculado), 403, 404 |

### 3.4. Avaliações
| Método | Path | Roles | Response 2xx | Erros |
|---|---|---|---|---|
| GET | `/api/assessments/{id}` | Autenticado (Inscrito) | 200: `AssessmentDto` (sem is_correct nas options) | 403, 404 |
| POST | `/api/assessments/submit` | Autenticado (Inscrito) | 200: `{ score: 80, passed: true, totalQuestions: 5, correctAnswers: 4 }` | 400, 403, 409 (já respondeu), 422 |
| POST | `/api/assessments/{id}/questions` | ADMIN, INSTRUCTOR (dono) | 201: `QuestionDto` | 403, 404, 422 |

### 3.5. Mídia
| Método | Path | Roles | Response 2xx | Erros |
|---|---|---|---|---|
| GET | `/api/media/upload-url` | ADMIN, INSTRUCTOR | 200: `{ presignedUrl, key, expiresIn }` | 403 |
| POST | `/api/media/upload-complete` | ADMIN, INSTRUCTOR | 202 Accepted: `{ mediaId }` | 400 (key inválida), 403 |
| GET | `/api/media/{id}/play` | Autenticado (Inscrito no curso) | 200: `{ playUrl, expiresIn, subtitlesUrl }` | 403, 404 |

### 3.6. Progresso e Certificados
| Método | Path | Roles | Response 2xx | Erros |
|---|---|---|---|---|
| POST | `/api/progress/heartbeat` | Autenticado (Inscrito) | 204 No Content | 403, 404 |
| GET | `/api/enrollments/{id}/progress` | Autenticado (Dono ou ADMIN/MANAGER) | 200: `EnrollmentProgressDto` | 403, 404 |
| GET | `/api/certifications` | Autenticado | 200: `Page<CertificationDto>` | - |
| GET | `/api/certifications/{id}/download` | Autenticado (Dono) | 200: `{ downloadUrl }` | 403, 404 |

### 3.7. Fórum
| Método | Path | Roles | Response 2xx | Erros |
|---|---|---|---|---|
| GET | `/api/courses/{courseId}/forums/threads` | Autenticado (Inscrito) | 200: `Page<ThreadDto>` | 403, 404 |
| POST | `/api/courses/{courseId}/forums/threads` | Autenticado (Inscrito) | 201: `ThreadDto` | 403, 404, 422 |
| GET | `/api/forums/threads/{id}/posts` | Autenticado | 200: `Page<PostDto>` | 403, 404 |
| POST | `/api/forums/threads/{id}/posts` | Autenticado | 201: `PostDto` | 403, 404, 422 |

### 3.8. IA (Proxy), Notificações e Webhooks
| Método | Path | Roles | Response 2xx | Erros |
|---|---|---|---|---|
| POST | `/api/chat` | Autenticado | 200: `{ reply, sources: [{lessonTitle, timestamp}] }` | 429 (Rate limit), 503 (IA indisponível) |
| GET | `/api/notifications/stream` | Autenticado | 200: `text/event-stream` (SSE) | 401 |
| GET | `/api/notifications` | Autenticado | 200: `Page<NotificationDto>` | - |
| PATCH | `/api/notifications/{id}/read` | Autenticado (Dono) | 204 No Content | 404 |
| POST | `/api/webhooks/ia/suggestions` | API_SERVICE | 200 OK | 401 |

### 3.9. Analytics e Auditoria
| Método | Path | Roles | Response 2xx | Erros |
|---|---|---|---|---|
| GET | `/api/analytics/dashboards` | ADMIN, MANAGER | 200: `DashboardMetricsDto` | 403 |
| GET | `/api/activity-logs` | ADMIN | 200: `Page<ActivityLogDto>` | 403 |

*Nota sobre Upload de Mídia:* O backend **não trafega bytes de vídeo**. A rota `/upload-url` retorna uma Presigned URL (AWS S3). O Frontend faz o PUT direto pro S3 e depois chama `POST /api/media/upload-complete` para que o Backend registre no banco de dados e notifique a IA (job Whisper).

## 4. Integração com IA e Fallbacks
O backend comunica-se com o serviço Python (`IA.md`) via **OpenFeign**.
- **Header:** Injeta `Authorization: Bearer <AI_SERVICE_TOKEN>`.
- **Resiliência (Circuit Breaker):** Uso do `Resilience4j`. Caso a IA retorne `503` ou dê *Timeout* (> 5s), o backend implementa um método de fallback.
- **Novos Padrões de IA:** Apenas a requisição originada do Chat Widget (balão flutuante) transita pelo `POST /api/chat`. A Interface principal do "Assistente de IA" (`/assistant`) do Frontend agora acessa a API de GenAI (Gemini) diretamente, bypassando este proxy para fins de escalabilidade do navegador.

## 5. Implementação de Row-Level Security (RLS) no JPA
Para injeção transparente do `tenant_id` na sessão do banco PostgreSQL:
- **Interceptor Hibernate (`StatementInspector`):** O backend utiliza um interceptor Hibernate customizado que, antes de cada query, executa `SET LOCAL app.current_tenant_id = ?` pegando o tenant da sessão ativa do JWT (via `SecurityContextHolder`). O banco aplica o `CREATE POLICY` em todas as consultas subsequentes.

## 6. Modelo de Domínio JPA Mapeado
As entidades refletem as restrições do banco (ver `Database.md`).
- **Campos e Tamanhos:** Uso estrito de `@Column(length = 150, nullable = false)`.
- **User DTOs:** Adicionado o campo `avatar` (`@Column(length = 500)`) na entidade `User` e correspondente nos DTOs para refletir suporte à nova funcionalidade do Perfil no frontend.

## 7. Configurações e Deploy (Cross-cutting)
- **Variáveis de Ambiente (`application.yml`):**
  - `SPRING_DATASOURCE_URL` (JDBC URL Postgres)
  - `AI_SERVICE_URL` (ex: `http://ia-service:8000`)
  - `JWT_SECRET` / `JWT_EXPIRATION_MS`
- **Liquibase:** A sequência de changelogs não admite comandos isolados na base de dados. Ordem rigorosa a ser executada no startup da aplicação. O changelog deve criar as tabelas na ordem de dependência.
