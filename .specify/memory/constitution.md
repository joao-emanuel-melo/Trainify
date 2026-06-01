# Trainify LMS Constitution

## Core Principles

### I. Isolamento Rígido de Multi-Tenancy (NON-NEGOTIABLE)
Nenhum dado de um Tenant (Cliente B2B) deve vazar para outro. A arquitetura aplica isso no nível do banco de dados (Row-Level Security) e repassa os controles para as camadas lógicas (IA, Backend). Queries sem o RLS injetado são barradas pelo banco.

### II. Comunicação IA via Proxy
O Frontend nunca fala diretamente com os serviços de IA (ex: FastAPI ou OpenAI) por questões de segurança (exposição de API Keys). Todas as requisições passam pelo Backend e trafegam internamente na rede VPC de contêineres.

### III. S3-First para Assets Pesados
O Backend Spring Boot jamais trafega bytes de vídeo. Uploads de aulas são sempre feitos diretamente do navegador pro bucket (S3/MinIO) via **Presigned URLs**. O Player consome diretamente da CDN ou Bucket público/privado de leitura.

### IV. Tolerância a Falhas de IA (Circuit Breaker)
O LMS e seus recursos primários de curso *não devem* parar se a IA cair. O Spring Boot implementa Circuit Breaker com Resilience4j em todas as chamadas HTTP via OpenFeign. Se houver Timeout ou 5xx, o sistema degrada graciosamente (ex: retorna fallback padrão no Chat).

## Qualidade e Desenvolvimento

### V. Testabilidade
- Cobertura de Testes Unitários mínima de 80% nos Services do Backend.
- Mockito para todas as integrações com OpenFeign.

### VI. Consistência Assíncrona
Tudo o que demorar mais que 1 segundo deve ser assíncrono.
Exemplos: Emissão de certificado (ApplicationEvent), Sugestão IA (Celery), Transcrição de áudio Whisper (Celery). O Frontend é notificado do retorno por **Server-Sent Events (SSE)**.

## Governance

O não-cumprimento do **Isolamento de Tenant (RLS)** ou do **S3-First** em PRs é motivo de rejeição automática na esteira de Continuous Integration.

**Version**: 1.0.0 | **Ratified**: 2026-05-26 | **Last Amended**: 2026-05-26
