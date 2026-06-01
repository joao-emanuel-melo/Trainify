# Especificação Técnica: Frontend (Aplicação Cliente)

## 1. Arquitetura Geral

O Frontend do Trainify LMS é uma Single Page Application (SPA) desenvolvida com **React 18** e **Vite**, utilizando **TypeScript**.

### 1.1. Estrutura de Pastas
```text
src/
├── assets/         # Imagens, ícones, fontes
├── components/     # Componentes reutilizáveis (UI e de negócios)
│   ├── ui/         # Componentes base (Botões, Cards, Inputs, Toasts, Modals)
│   └── layout/     # Sidebars, Navbars, MainLayout
├── config/         # Configurações globais (Axios, constantes de paginação)
├── hooks/          # Custom hooks React (useNotifications, useAuth, usePagination)
├── pages/          # Páginas roteadas (Agrupadas por domínio/role)
├── routes/         # Configuração do React Router (Private/Public Routes, RoleGuard)
├── services/       # Chamadas de API com Axios (separadas por domínio: authService, courseService, etc.)
├── store/          # Zustand stores para gerenciamento de estado
├── styles/         # index.css (Tailwind), tokens globais
├── types/          # Interfaces TypeScript (DTOs mapeados estritamente ao Backend)
└── utils/          # Formatadores de data (ISO 8601), moeda, validações
```

## 2. Design System e UX

- **Tematização Dinâmica (White-label):** O Tailwind é estendido com CSS Custom Properties (Variáveis CSS). No response do login, o Frontend recebe os dados do Tenant (cores, logo). As cores são injetadas no `:root` (ex: `--color-primary`), permitindo que a plataforma assuma a identidade visual da empresa cliente.
- **Dark Mode Suportado:** Introduzido suporte a modo escuro nativo (Dark Mode) através de classes do Tailwind e um gerenciador no Zustand (`themeStore`). Componentes como o `ThemeToggle` ajustam o `:root` ou `html.dark` para reestilização em tempo real.
- **Cores Default (Tailwind):** Primary (`var(--color-primary, #4B2C92)`), Secondary (`var(--color-secondary, #9D84B7)`), Tertiary (`#E0D7EE`), Neutral (`#F8F9FA`), Error (`#EF4444`), Success (`#10B981`), Warning (`#F59E0B`).
- **Tipografia:** `Roboto` (via Google Fonts).
- **Internacionalização (i18n):** O projeto utiliza `react-i18next` para suporte nativo a múltiplos idiomas (pt-BR, en-US). Todos os textos de UI devem usar `t('chave')` ao invés de strings hardcoded.
- **Renderização Condicional (RBAC Visual):** O estado da UI é reativo. Botões destrutivos ou de edição são desabilitados/ocultos se a role for menor que a necessária.
- **Loading States:** Todos os componentes que fazem chamadas de API devem exibir skeleton loaders durante o carregamento.

## 3. Padrões de Comunicação e Tratamento de Erros

O frontend espera que **todos** os erros não-2xx sigam a RFC 7807 (Problem Details).
```typescript
interface ApiError {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance: string;
  validationErrors?: { field: string; message: string }[];
}
```
- **Paginação Global:** Uso estrito de `?page=0&size=10&sort=createdAt,desc`. O response segue o formato Spring: `{ content: [...], page: { number, size, totalElements, totalPages } }`.
- **Renovação Transparente de Token (401):** Interceptor Axios captura o erro `401`, pausa a requisição, realiza o `POST /api/auth/refresh`, atualiza o header e reenvia.

## 4. Stores Zustand

| Store | Responsabilidade | Estado Gerenciado |
|---|---|---|
| `authStore` | Sessão e autenticação | `user`, `token`, `refreshToken`, `isAuthenticated`, `login()`, `logout()`, `refreshSession()` |
| `courseStore` | Catálogo e builder | `courses`, `selectedCourse`, `modules`, `isLoading`, `fetchCourses()`, `createCourse()` |
| `enrollmentStore` | Matrículas e progresso | `enrollments`, `currentProgress`, `enroll()`, `updateProgress()` |
| `notificationStore` | Notificações SSE | `notifications`, `unreadCount`, `markAsRead()`, `addNotification()` |
| `uiStore` | Estado visual (sidebar) | `sidebarOpen`, `locale` |
| `themeStore` | Estado visual (tema) | `isDarkMode`, `toggleDarkMode()` |

## 5. Roteamento e Proteção de Rotas

```typescript
// Rotas Públicas
/login
/forgot-password

// Rotas Protegidas
/                           → Dashboard (Home)
/courses                    → Catálogo de Cursos
/courses/:id                → Detalhe do Curso
/courses/:id/player/:lessonId → Player (Sala de Aula)
/profile                    → Perfil do Usuário e Certificados Recentes
/certifications             → Carteira de Certificados
/notifications              → Central de Notificações
/assistant                  → Assistente IA (página dedicada)
/settings                   → Configurações da Conta
/support                    → Suporte e Ajuda
```

## 6. Contratos de API Consumidos

Todas as chamadas Axios injetam os headers globais:
`Content-Type: application/json` e `Authorization: Bearer <TOKEN>`.
A `BASE_URL` utilizada é referenciada em `api.ts` (ex: `http://localhost:3333/api`). Note que o prefixo `/v1` foi removido das rotas da API em relação às versões anteriores.

### 6.1. Autenticação e Perfis
| Ação | Método | Path | Body | Response / Erro |
|---|---|---|---|---|
| Login | POST | `/api/auth/login` | `{"email":"a@b", "password":"123"}` | `200 OK`: `{token, refreshToken, user: {id, name, email, role, tenantId, avatar}}` |
| Refresh | POST | `/api/auth/refresh` | `{"refreshToken":"jwt_antigo"}` | `200 OK`: `{token, refreshToken}` |
| Atualizar Perfil | PUT | `/api/users/{id}/avatar` | `{ avatarBase64 ou URL }` | `200 OK`: `UserDto` |

### 6.2. Cursos e Conteúdo
| Ação | Método | Path | Parâmetros/Body | Response |
|---|---|---|---|---|
| Listar | GET | `/api/courses` | Query: `?page=0&size=10&sort=createdAt,desc&status=PUBLISHED` | `200`: `Page<CourseDto>` |
| Detalhe | GET | `/api/courses/{id}` | - | `200`: `CourseDetailDto` |
| Criar | POST | `/api/courses` | `{title, description}` | `201`: `CourseDto` |

### 6.3. Notificações e IA (Híbrido)
| Ação | Método | Path | Parâmetros/Body | Response |
|---|---|---|---|---|
| Chat IA Widget | POST | `/api/chat` | `{message, courseId?}` | `200`: `{reply}` |

> **Nota sobre Integração com IA:** A aplicação possui dois fluxos distintos de consumo de Inteligência Artificial:
> 1. **Chat Widget (Flutuante):** Continua consumindo o endpoint de backend proxy (`POST /api/chat`), que deve ser disponibilizado para contornar problemas de CORS caso necessário ou para registro de uso no servidor.
> 2. **Página Assistente Completa (`/assistant`):** Utiliza diretamente o SDK `@google/genai` e invoca o modelo no navegador do cliente sem passar pelo backend. Isso exige a definição de `process.env.GEMINI_API_KEY` (injetada no Vite build) e é essencial considerar a implicação de segurança disso para ambientes produtivos, embora seja a estrutura homologada nesta versão.

## 7. Configurações e Deploy

**Variáveis de Ambiente (`vite.config.ts` e `.env` conceitual):**
- O arquivo `vite.config.ts` injeta `process.env.GEMINI_API_KEY` carregando variáveis do `.env`.
- A `VITE_API_URL` pode ser especificada, caindo em fallback para `http://localhost:3333/api` (conforme `api.ts`).

## 8. Especificação das Telas do Sistema
- **Perfil do Usuário:** Gerencia a visualização de conquistas (Cursos concluídos, estatísticas) e troca de avatar do usuário.
- **Assistente de IA:** Nova interface que providencia acesso full-page ao modelo LLM (Gemini), gerenciando histórico reativo.
- **Tematização:** O botão de `ThemeToggle` fica na `TopBar`.
