# Research & Architectural Decisions

Este documento sumariza as decisões técnicas de alto nível aprovadas e detalhadas nas especificações originais, servindo como o registro principal das escolhas feitas (Architecture Decision Records - ADRs) para este projeto.

## 1. Banco de Dados e Multi-Tenancy

**Decisão:** O banco de dados central é o PostgreSQL 15, operando com **Row-Level Security (RLS)** para garantir isolamento de multi-tenancy.
**Motivação:** Como um SaaS B2B, vazar dados de clientes é uma falha crítica inaceitável. Filtragem via RLS no próprio banco (injetando `tenant_id` nas sessões via aplicação) garante que, mesmo que um desenvolvedor esqueça um `WHERE tenant_id = ?` em uma Query, o banco de dados barre o vazamento.
**Alternativas Consideradas:** Schema por tenant (rejeitado pela complexidade de gerir migrações para centenas de tenants); Database por tenant (rejeitado por custo).

## 2. Processamento e Streaming de Mídia

**Decisão:** Utilizar **AWS S3 / Presigned URLs** para gerenciar os uploads e consumo de vídeos pesados.
**Motivação:** O backend em Java/Spring Boot não deve atuar como proxy de bytes para streaming de vídeos em alta definição. Gerar URLs assinadas temporariamente e devolver ao frontend (que faz o PUT ou o GET direto no bucket) é infinitamente mais performático e mais barato.
**Alternativas Consideradas:** Upload Multipart direto no backend (rejeitado devido a alto uso de RAM e CPU no Spring Boot).

## 3. Integração de IA e Embedding (RAG)

**Decisão:** O microserviço FastAPI rodando Python com LangChain e pgvector acoplado diretamente na mesma instância Postgres do sistema core.
**Motivação:** Python e FastAPI são os padrões da indústria para Machine Learning. Usar a extensão `pgvector` no próprio banco transacional permite que a RLS de tenant nativa também se aplique para a camada semântica e busca vetorial.
**Alternativas Consideradas:** Uso do Pinecone ou outro banco vetor externo (rejeitado pois aumentaria o custo de infra e dificultaria o enforcing da segurança RLS de Multi-tenancy).

## 4. Pipeline Assíncrono e Event-Driven

**Decisão:** **SSE (Server-Sent Events)** via `SseEmitter` do Spring (Backend → Frontend) e Broker **Redis + Celery** (Backend → IA).
**Motivação:** Processamento de vídeos via Whisper e geração de Quiz via LLM demoram minutos. A arquitetura exige que o cliente não fique esperando a resposta (timeout). O SSE foi escolhido por ser unidirecional, leve e sem necessidade de gerenciamento de sessões stateful (como WebSockets exigiria). O Frontend consome via `EventSource` nativo do navegador.
