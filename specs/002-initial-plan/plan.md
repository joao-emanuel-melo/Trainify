# Implementation Plan: 002-initial-plan

**Branch**: `002-initial-plan` | **Date**: 2026-05-26 | **Spec**: [spec.md](file:///home/joaoemanuelmbs/Documentos/LMS/Trainify/specs/002-initial-plan/spec.md)

**Input**: Feature specification from `/specs/002-initial-plan/spec.md` (and existing specifications in Backend, Frontend, Database, IA folders).

## Summary

O objetivo principal desta fase é planejar o início do desenvolvimento de código do Trainify LMS (SaaS B2B). Esta etapa consolida as 4 camadas arquitetônicas especificadas anteriormente (Frontend React, Backend Spring Boot, Database Postgres, e IA FastAPI) em um roadmap claro de repositórios/diretórios, definindo os próximos passos do desenvolvimento.

## Technical Context

**Language/Version**: 
- Backend: Java 17
- Frontend: TypeScript / JavaScript (Node >= 18)
- IA: Python 3.11
- Database: SQL (PostgreSQL 15)

**Primary Dependencies**: 
- Backend: Spring Boot 3, Spring Security, Hibernate, OpenFeign.
- Frontend: React 18, Vite, TailwindCSS, Zustand, Axios, react-i18next.
- IA: FastAPI, Celery, LangChain, Whisper.

**Storage**: PostgreSQL 15 (com extensão pgvector para IA), Redis (Cache e Broker de mensagens), AWS S3/MinIO (Armazenamento de arquivos via Presigned URLs).

**Testing**: JUnit 5, Mockito (Java); PyTest (Python); Vitest, React Testing Library (React).

**Target Platform**: Arquitetura orientada a serviços rodando em containers Docker (Linux).

**Project Type**: Plataforma Web SaaS (Frontend SPA + API REST + Microsserviço de IA).

**Performance Goals**: Suportar multi-tenancy eficiente (RLS no banco), baixa latência no gateway de IA via proxy, upload e streaming de vídeos direto por S3 para desafogar o backend.

**Constraints**: Isolamento estrito de dados entre tenants. Backend nunca lida diretamente com os bytes de mídia.

**Scale/Scope**: Múltiplas empresas clientes. Sistema deve aguentar grandes transações no log de auditoria via Event-Driven Architecture.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- A arquitetura está dividida e modularizada adequadamente (Backend, Frontend, IA, DB).
- O RLS resolve o isolamento de locatário exigido pela política de SaaS B2B.

## Project Structure

### Documentation (this feature)

```text
specs/002-initial-plan/
├── plan.md              # Este arquivo (/speckit-plan command output)
├── research.md          # Output de pesquisas e resoluções de arquitetura
├── data-model.md        # Consolidação final do schema do banco
├── quickstart.md        # Instruções de setup para a equipe técnica
├── contracts/           # Interfaces de API e Webhooks
└── tasks.md             # Tarefas desmembradas para implementação
```

### Source Code (repository root)

```text
trainify/
├── backend/            # Spring Boot 3 + Java 17
│   ├── src/main/java/
│   │   ├── config/     # RLS interceptors, Security, JWT
│   │   ├── controllers/# API REST endpoints
│   │   ├── services/   # Regras de Negócio e Event Listeners
│   │   └── models/     # Entidades JPA
│   ├── src/main/resources/
│   │   └── db/changelog/ # Liquibase Scripts
│   └── pom.xml
│
├── frontend/           # React 18 + Vite
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── store/
│   ├── index.html
│   └── package.json
│
├── ia-service/         # FastAPI + Python 3.11
│   ├── app/
│   │   ├── api/        # Routers
│   │   ├── core/       # Whisper, LangChain pipelines
│   │   └── worker/     # Celery tasks
│   └── requirements.txt
│
└── docker-compose.yml  # Orquestração local (DB, Redis, Backend, IA)
```

**Structure Decision**: A estrutura foi dividida em diretórios monolíticos separados por responsabilidade tecnológica (Frontend, Backend API e IA Service). Todos ficarão no mesmo monorepo para facilitar as alterações de contrato e build, orquestrados primariamente por um Docker Compose global para desenvolvimento.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Múltiplos frameworks (Java + Python + React) | Requisitos distintos. Python domina o ecossistema de IA, Java traz robustez empresarial para ERP/SaaS e React domina SPA dinâmica. | Monolito inteiro em Python ou Java foi rejeitado porque limitaria o potencial de um dos lados (escalabilidade de negócio vs capacidades nativas de IA e RAG). |
