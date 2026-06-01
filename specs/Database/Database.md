# Especificação Técnica: Database (Esquema de Dados)

## 1. Visão Geral e Extensões
Banco: **PostgreSQL 15**. Extensões obrigatórias:
```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS vector;
```

## 2. Padrões de Dados Estritos
- **Datas:** Uso exclusivo de `TIMESTAMPTZ` (Timestamp com Timezone), armazenando universalmente em UTC e casando com a tipagem `java.time.Instant` no Backend.
- **Otimismo e Concorrência:** Adição do campo genérico `version_id INT DEFAULT 0` nas tabelas principais (como `courses` e `users`) para mapear com o `@Version` do JPA.
- **Restrições Rígidas:** As colunas como `email` devem ter `VARCHAR(150)` explícito, casando com a validação `@Size(max=150)` do Java.
- **UUIDs:** Todas as PKs usam `UUID` gerado por `uuid_generate_v4()`. No JPA: `@GeneratedValue(strategy = GenerationType.UUID)`.
- **Soft Delete:** Tabelas com coluna `deleted_at` (NULL = ativo, preenchido = deletado). O Backend filtra via `@Where(clause = "deleted_at IS NULL")` no Hibernate. 
- **Nomenclatura:** Todas as tabelas e colunas em `snake_case`. No JPA, o Hibernate converte automaticamente de `camelCase` via `PhysicalNamingStrategy`.

## 3. Row-Level Security (RLS)
Uso nativo de políticas do Postgres nas tabelas que possuem `tenant_id` (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`). O `tenant_id` é injetado na sessão da transação (`SET LOCAL app.current_tenant_id = ?`) via Interceptor do Backend.

```sql
-- Exemplo aplicado a TODAS as tabelas com tenant_id:
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_policy ON users
  USING (tenant_id = current_setting('app.current_tenant_id')::UUID);

-- A tabela `tenants` NÃO possui RLS (é a raiz do modelo).
```

**Tabelas com RLS habilitado:** `users`, `courses`, `modules`, `lessons`, `assessments`, `assessment_questions`, `assessment_options`, `user_assessment_answers`, `enrollments`, `lesson_progress`, `certifications`, `media_assets`, `forum_threads`, `forum_posts`, `notifications`, `activity_logs`, `ai_documents`, `ai_embeddings`.

## 4. Diagrama Entidade-Relacionamento

```mermaid
erDiagram
    TENANTS ||--o{ USERS : has
    TENANTS ||--o{ COURSES : owns

    USERS ||--o{ ENROLLMENTS : has
    USERS ||--o{ CERTIFICATIONS : earns
    USERS ||--o{ COURSES : teaches
    USERS ||--o{ NOTIFICATIONS : receives
    
    COURSES ||--o{ MODULES : contains
    COURSES ||--o{ ENROLLMENTS : has
    COURSES ||--o{ FORUM_THREADS : contains
    COURSES ||--o{ MEDIA_ASSETS : contains
    
    MODULES ||--o{ LESSONS : contains
    LESSONS ||--o{ ASSESSMENTS : may_have
    ASSESSMENTS ||--o{ ASSESSMENT_QUESTIONS : contains
    ASSESSMENT_QUESTIONS ||--o{ ASSESSMENT_OPTIONS : has
    
    ENROLLMENTS ||--o{ LESSON_PROGRESS : tracks
    ENROLLMENTS ||--o{ USER_ASSESSMENT_ANSWERS : submits
    ASSESSMENT_QUESTIONS ||--o{ USER_ASSESSMENT_ANSWERS : answers
    
    FORUM_THREADS ||--o{ FORUM_POSTS : has
    USERS ||--o{ FORUM_POSTS : writes
    USERS ||--o{ FORUM_THREADS : creates
    
    AI_DOCUMENTS ||--o{ AI_EMBEDDINGS : chunks
    COURSES ||--o{ AI_DOCUMENTS : references
```

## 5. Esquema Físico (Reflexo exato do Liquibase)

### 5.1. Tabela `tenants` (Raiz — Sem RLS)
| Coluna | Tipo | Constraints | Comentário |
|---|---|---|---|
| `id` | `UUID` | PK, DEFAULT uuid_generate_v4() | |
| `name` | `VARCHAR(150)` | NOT NULL | Nome da empresa |
| `domain` | `VARCHAR(100)` | UNIQUE | Subdomínio white-label |
| `primary_color` | `VARCHAR(7)` | DEFAULT '#4B2C92' | Hex da cor primária |
| `secondary_color` | `VARCHAR(7)` | DEFAULT '#9D84B7' | Hex da cor secundária |
| `logo_url` | `VARCHAR(500)` | NULL | URL do logo (S3) |
| `max_users` | `INT` | DEFAULT 100 | Limite de licenças |
| `created_at` | `TIMESTAMPTZ` | DEFAULT now() | |
| `deleted_at` | `TIMESTAMPTZ` | NULL | Soft Delete |

### 5.2. Tabela `users`
| Coluna | Tipo | Constraints | Comentário |
|---|---|---|---|
| `id` | `UUID` | PK, DEFAULT uuid_generate_v4() | |
| `tenant_id` | `UUID` | FK (tenants.id) NOT NULL | Isolamento de dados |
| `name` | `VARCHAR(100)` | NOT NULL | |
| `email` | `VARCHAR(150)` | NOT NULL | |
| `password_hash` | `VARCHAR(255)` | NOT NULL | BCrypt hash |
| `avatar` | `VARCHAR(500)` | NULL | URL da foto de perfil |
| `role` | `VARCHAR(30)` | NOT NULL, CHECK (role IN ('ADMIN','MANAGER','INSTRUCTOR','STUDENT')) | |
| `created_at` | `TIMESTAMPTZ` | DEFAULT now() | |
| `deleted_at` | `TIMESTAMPTZ` | NULL | Soft Delete |
| `is_active` | `BOOLEAN` | DEFAULT true | |
| `version_id` | `INT` | NOT NULL DEFAULT 0 | Optimistic Locking |

**Constraints:** `UNIQUE(tenant_id, email)` — o email é único por tenant, não globalmente.

### 5.3. Tabela `courses`
| Coluna | Tipo | Constraints | Comentário |
|---|---|---|---|
| `id` | `UUID` | PK, DEFAULT uuid_generate_v4() | |
| `tenant_id` | `UUID` | FK (tenants.id) NOT NULL | Isolamento de dados |
| `instructor_id` | `UUID` | FK (users.id) ON DELETE SET NULL | Instrutor pode ser desativado |
| `title` | `VARCHAR(200)` | NOT NULL | |
| `description` | `TEXT` | NULL | Descrição longa do curso |
| `status` | `VARCHAR(20)` | DEFAULT 'DRAFT', CHECK (status IN ('DRAFT','PUBLISHED','ARCHIVED')) | |
| `created_at` | `TIMESTAMPTZ` | DEFAULT now() | |
| `deleted_at` | `TIMESTAMPTZ` | NULL | Soft Delete |
| `version_id` | `INT` | NOT NULL DEFAULT 0 | Optimistic Locking |

### 5.4. Tabela `enrollments`
| Coluna | Tipo | Constraints | Comentário |
|---|---|---|---|
| `id` | `UUID` | PK, DEFAULT uuid_generate_v4() | |
| `tenant_id` | `UUID` | FK (tenants.id) NOT NULL | Isolamento de dados |
| `user_id` | `UUID` | FK (users.id) NOT NULL | Aluno matriculado |
| `course_id` | `UUID` | FK (courses.id) NOT NULL | Curso alvo |
| `progress_percentage` | `INT` | DEFAULT 0, CHECK (progress_percentage BETWEEN 0 AND 100) | Calculado via lesson_progress |
| `status` | `VARCHAR(30)` | DEFAULT 'IN_PROGRESS', CHECK (status IN ('IN_PROGRESS','COMPLETED','CANCELLED')) | |
| `enrolled_at` | `TIMESTAMPTZ` | DEFAULT now() | |
| `completed_at` | `TIMESTAMPTZ` | NULL | Preenchido ao atingir 100% |

**Constraint Única:** `UNIQUE(tenant_id, user_id, course_id)` — um aluno não pode se matricular duas vezes no mesmo curso dentro do mesmo tenant.

### 5.5. Estrutura do Curso (Modules, Lessons, Assessments)
- **`modules`**: `id` (UUID, PK), `tenant_id` (UUID, FK), `course_id` (UUID, FK ON DELETE CASCADE), `title` (VARCHAR 200, NOT NULL), `order_index` (INT, NOT NULL DEFAULT 0), `created_at` (TIMESTAMPTZ).
- **`lessons`**: `id` (UUID, PK), `tenant_id` (UUID, FK), `module_id` (UUID, FK ON DELETE CASCADE), `title` (VARCHAR 200, NOT NULL), `content` (TEXT), `video_asset_id` (UUID, FK media_assets.id, NULLABLE), `order_index` (INT, NOT NULL DEFAULT 0), `created_at` (TIMESTAMPTZ).
- **`assessments`**: `id` (UUID, PK), `tenant_id` (UUID, FK), `lesson_id` (UUID, FK ON DELETE CASCADE), `title` (VARCHAR 200), `passing_score` (INT, NOT NULL DEFAULT 70, CHECK (passing_score BETWEEN 0 AND 100)), `created_at` (TIMESTAMPTZ). **Constraint:** `UNIQUE(tenant_id, lesson_id)` — no máximo um assessment por lesson.
- **`assessment_questions`**: `id` (UUID, PK), `tenant_id` (UUID, FK), `assessment_id` (UUID, FK ON DELETE CASCADE), `question_text` (TEXT, NOT NULL), `question_type` (VARCHAR 30, DEFAULT 'MULTIPLE_CHOICE', CHECK (question_type IN ('MULTIPLE_CHOICE','TRUE_FALSE'))), `order_index` (INT, NOT NULL DEFAULT 0).
- **`assessment_options`**: `id` (UUID, PK), `tenant_id` (UUID, FK), `question_id` (UUID, FK ON DELETE CASCADE), `option_text` (TEXT, NOT NULL), `is_correct` (BOOLEAN, NOT NULL DEFAULT false).
- **`user_assessment_answers`**: `id` (UUID, PK), `tenant_id` (UUID, FK), `enrollment_id` (UUID, FK), `question_id` (UUID, FK), `selected_option_id` (UUID, FK assessment_options.id), `is_correct` (BOOLEAN, NOT NULL), `answered_at` (TIMESTAMPTZ, DEFAULT now()). **Constraint:** `UNIQUE(enrollment_id, question_id)` — aluno responde cada pergunta uma vez por tentativa.

### 5.6. Mídia e Assets (Uploads via S3 Presigned URLs)
- **`media_assets`**: `id` (UUID, PK), `tenant_id` (UUID, FK), `course_id` (UUID, FK, NULLABLE), `s3_key` (VARCHAR 500, NOT NULL, UNIQUE), `original_filename` (VARCHAR 255), `mime_type` (VARCHAR 50, NOT NULL), `file_size` (BIGINT), `duration_seconds` (INT, NULLABLE), `transcription_status` (VARCHAR 30, DEFAULT 'PENDING', CHECK (transcription_status IN ('PENDING','PROCESSING','COMPLETED','FAILED'))), `created_at` (TIMESTAMPTZ).

### 5.7. Acompanhamento e Certificações
- **`lesson_progress`**: `id` (UUID, PK), `tenant_id` (UUID, FK), `enrollment_id` (UUID, FK), `lesson_id` (UUID, FK), `status` (VARCHAR 30, DEFAULT 'NOT_STARTED', CHECK (status IN ('NOT_STARTED','IN_PROGRESS','COMPLETED'))), `watched_seconds` (INT, DEFAULT 0), `updated_at` (TIMESTAMPTZ, DEFAULT now()). **Constraint:** `UNIQUE(enrollment_id, lesson_id)` — um registro por lição por matrícula.
- **`certifications`**: `id` (UUID, PK), `tenant_id` (UUID, FK), `user_id` (UUID, FK), `course_id` (UUID, FK), `score` (INT, NOT NULL), `issued_at` (TIMESTAMPTZ, DEFAULT now()), `certificate_url` (VARCHAR 500). **Constraint:** `UNIQUE(tenant_id, user_id, course_id)` — um certificado por aluno por curso.

### 5.8. Tabelas de Fórum/Discussão
- **`forum_threads`**: `id` (UUID, PK), `tenant_id` (UUID, FK), `course_id` (UUID, FK), `author_id` (UUID, FK users.id), `title` (VARCHAR 200, NOT NULL), `created_at` (TIMESTAMPTZ, DEFAULT now()).
- **`forum_posts`**: `id` (UUID, PK), `tenant_id` (UUID, FK), `thread_id` (UUID, FK ON DELETE CASCADE), `author_id` (UUID, FK users.id), `content` (TEXT, NOT NULL), `created_at` (TIMESTAMPTZ, DEFAULT now()).

### 5.9. Notificações e Auditoria
- **`notifications`**: `id` (UUID, PK), `tenant_id` (UUID, FK), `user_id` (UUID, FK), `type` (VARCHAR 50, NOT NULL), `title` (VARCHAR 200), `message` (TEXT), `is_read` (BOOLEAN DEFAULT false), `reference_id` (UUID, NULLABLE — link genérico a curso/certificado/thread), `created_at` (TIMESTAMPTZ, DEFAULT now()).
- **`activity_logs`**: `id` (UUID, PK), `tenant_id` (UUID, FK), `user_id` (UUID, FK, NULLABLE — ações de sistema), `action_type` (VARCHAR 50, NOT NULL), `entity_type` (VARCHAR 50 — ex: 'COURSE', 'USER'), `entity_id` (UUID, NULLABLE), `details` (JSONB), `ip_address` (VARCHAR 45, NULLABLE), `created_at` (TIMESTAMPTZ, DEFAULT now()).

### 5.10. Tabelas de IA
- **`ai_documents`**: `id` (UUID, PK), `tenant_id` (UUID, FK, NOT NULL), `title` (VARCHAR 200), `course_id` (UUID, FK, NULLABLE), `source_type` (VARCHAR 30, DEFAULT 'TRANSCRIPTION'), `created_at` (TIMESTAMPTZ, DEFAULT now()).
- **`ai_embeddings`**: `id` (UUID, PK), `tenant_id` (UUID, FK, NOT NULL — Desnormalizado para performance e RLS), `document_id` (UUID, FK ON DELETE CASCADE), `content_chunk` (TEXT, NOT NULL), `embedding` (VECTOR(1536), NOT NULL).

*Nota sobre Cascade:* `modules`, `lessons`, `assessments`, `assessment_questions`, `assessment_options` e `forum_posts` possuem `ON DELETE CASCADE` para garantir integridade física alinhada à anotação JPA `orphanRemoval = true`.

## 6. Índices de Alta Performance
```sql
-- Tenant isolation (aplicado a todas as tabelas com RLS)
CREATE INDEX idx_users_tenant ON users(tenant_id);
CREATE INDEX idx_courses_tenant ON courses(tenant_id);
CREATE INDEX idx_enrollments_tenant ON enrollments(tenant_id);

-- Consultas de matrículas por aluno
CREATE INDEX idx_enroll_user_course ON enrollments(user_id, course_id);

-- Agilidade em deleção e listagem de árvore do curso
CREATE INDEX idx_modules_course ON modules(course_id);
CREATE INDEX idx_lessons_module ON lessons(module_id);
CREATE INDEX idx_assessments_lesson ON assessments(lesson_id);
CREATE INDEX idx_questions_assessment ON assessment_questions(assessment_id);

-- Progresso e certificações
CREATE INDEX idx_lesson_progress_enrollment ON lesson_progress(enrollment_id);
CREATE INDEX idx_certifications_user_course ON certifications(user_id, course_id);

-- Fórum: threads por curso, posts por thread
CREATE INDEX idx_forum_threads_course ON forum_threads(course_id);
CREATE INDEX idx_forum_posts_thread ON forum_posts(thread_id);

-- Notificações: não-lidas por user
CREATE INDEX idx_notifications_user_unread ON notifications(user_id, is_read) WHERE is_read = false;

-- Auditoria: filtro por tenant e data
CREATE INDEX idx_activity_logs_tenant_date ON activity_logs(tenant_id, created_at DESC);

-- Mídia: busca por curso
CREATE INDEX idx_media_course ON media_assets(course_id);

-- Índice HNSW para busca semântica vetorial (IA)
CREATE INDEX idx_ai_embeddings_vector ON ai_embeddings USING hnsw (embedding vector_cosine_ops);
CREATE INDEX idx_ai_embeddings_tenant ON ai_embeddings(tenant_id);
CREATE INDEX idx_ai_documents_course ON ai_documents(course_id);
```

## 7. Pool de Conexões (HikariCP)
Configurações recomendadas para o Backend Spring Boot:
```yaml
spring:
  datasource:
    hikari:
      minimum-idle: 5
      maximum-pool-size: 20
      idle-timeout: 300000      # 5 min
      max-lifetime: 1800000     # 30 min
      connection-timeout: 20000 # 20s
```

## 8. Configurações e Variáveis de Ambiente
As variáveis esperadas pelo orquestrador de contêiner ou DBA:
- `POSTGRES_DB` (ex: `trainify_db`)
- `POSTGRES_USER`
- `POSTGRES_PASSWORD`
- `POSTGRES_HOST` (default: `localhost`)
- `POSTGRES_PORT` (default: `5432`)

As strings de conexão devem seguir o padrão: `jdbc:postgresql://<host>:<port>/<db>?currentSchema=public&stringtype=unspecified`.
