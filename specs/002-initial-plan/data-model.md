# Trainify LMS - Data Model

Este documento consolida as entidades identificadas nas especificações cruzadas (Backend, Database, Frontend e IA) para o LMS B2B (Multi-tenant).

## 1. Entidades de Isolamento e Acesso
- **Tenant:** Entidade raiz (Empresa cliente). Sem RLS (é a tabela base). Atributos: ID, Nome, Domínio, Cores (Primary/Secondary), Logo URL, Max Users.
- **User:** Usuário do sistema (Admin, Manager, Instrutor, Aluno). Possui vínculo obrigatório com um Tenant. Soft-delete habilitado. Atributos: Nome, Email (unique por tenant), Role (CHECK constraint), IsActive, VersionId.

## 2. Entidades de Estrutura de Aprendizagem
- **Course:** Curso. Pertence a um Tenant e a um Instrutor (User). Soft-delete habilitado. Atributos: Título, Descrição, Status (DRAFT/PUBLISHED/ARCHIVED), VersionId.
- **Module:** Agrupador de lições. Pertence a um Curso. CASCADE delete. Atributos: Título, OrderIndex.
- **Lesson:** Aula efetiva. Pertence a um Módulo. CASCADE delete. Pode referenciar um `MediaAsset`. Atributos: Título, Content, VideoAssetId (FK nullable), OrderIndex.
- **Assessment:** Avaliação associada a uma Lição (unique por lesson). CASCADE delete. Atributos: Título, PassingScore (default 70, CHECK 0-100).
- **AssessmentQuestion:** Pergunta dentro de um Assessment. CASCADE delete. Atributos: QuestionText, QuestionType (MULTIPLE_CHOICE/TRUE_FALSE), OrderIndex.
- **AssessmentOption:** Alternativa de uma Question. CASCADE delete. Atributos: OptionText, IsCorrect (boolean).
- **UserAssessmentAnswer:** Resposta individual do aluno. UNIQUE por (enrollment, question). Atributos: EnrollmentId, QuestionId, SelectedOptionId, IsCorrect, AnsweredAt.

## 3. Entidades de Mídia e Inteligência
- **MediaAsset:** Representa um arquivo físico no S3 (ex: Vídeo HD). Atributos: S3Key (unique), OriginalFilename, MimeType, FileSize, DurationSeconds, TranscriptionStatus (PENDING/PROCESSING/COMPLETED/FAILED).
- **AiDocument:** Documento fonte para RAG (ex: transcrição). Possui `tenant_id` para RLS. Atributos: Title, CourseId (FK nullable), SourceType.
- **AiEmbedding:** Pedaço (chunk) de contexto com vetor. `tenant_id` desnormalizado para performance e RLS. CASCADE delete via AiDocument. Atributos: DocumentId, ContentChunk, Embedding (VECTOR 1536).

## 4. Entidades de Engajamento e Avaliação
- **Enrollment:** Matrícula de um Aluno em um Curso. UNIQUE por (tenant, user, course). Atributos: ProgressPercentage (0-100, CHECK), Status (IN_PROGRESS/COMPLETED/CANCELLED), EnrolledAt, CompletedAt.
- **LessonProgress:** Tempo assistido e status de conclusão (Heartbeat do Player). UNIQUE por (enrollment, lesson). Atributos: Status (NOT_STARTED/IN_PROGRESS/COMPLETED), WatchedSeconds, UpdatedAt.
- **Certification:** Registro imutável de aprovação. UNIQUE por (tenant, user, course). Emitido via Evento Assíncrono ao bater 100% de progressão e score na avaliação. Atributos: Score, IssuedAt, CertificateUrl.

## 5. Entidades de Comunicação
- **ForumThread:** Tópico de discussão vinculado a um Curso. Atributos: AuthorId, Title, CreatedAt.
- **ForumPost:** Resposta dentro de um Thread. CASCADE delete. Atributos: AuthorId, Content, CreatedAt.
- **Notification:** Alerta ao usuário (SSE + REST). Atributos: Type, Title, Message, IsRead, ReferenceId (genérico), CreatedAt.
- **ActivityLog:** Registro de auditoria. Atributos: UserId (nullable), ActionType, EntityType, EntityId, Details (JSONB), IpAddress, CreatedAt.

*Nota:* Para a visão física de colunas, índices, CHECK constraints e políticas de Row-Level Security, consulte `Database.md`.
