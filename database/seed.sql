-- seed.sql: Dados Iniciais para testes do Trainify LMS

BEGIN;

-- 1. Inserir Tenant de Teste
INSERT INTO tenants (id, name, domain, primary_color, secondary_color)
VALUES (
    '50d440db-9fc1-4602-abcf-4fde76f9d78a',
    'Trainify Dev Corp',
    'dev.trainify.com',
    '#4B2C92',
    '#9D84B7'
) ON CONFLICT DO NOTHING;

-- 2. Habilitar RLS temporariamente na sessão para inserir dados associados ao tenant
SET LOCAL app.current_tenant_id = '50d440db-9fc1-4602-abcf-4fde76f9d78a';

-- 3. Inserir Usuários (Admin, Instrutor, Estudante)
INSERT INTO users (id, tenant_id, name, email, password_hash, role)
VALUES 
    (
        'b79d231a-6379-44fb-a5de-8df8b39d1bfa', 
        '50d440db-9fc1-4602-abcf-4fde76f9d78a', 
        'Administrador Global', 
        'admin@trainify.dev', 
        '$2a$10$wYFq.A1BvB.xX1yZk7zN0eG0Tj1Y9lM4x5Y2tK1L9o1P3qR5sW', 
        'ADMIN'
    ),
    (
        'c8ad131a-6379-44fb-a5de-8df8b39d1bfb', 
        '50d440db-9fc1-4602-abcf-4fde76f9d78a', 
        'Professor Silva', 
        'instrutor@trainify.dev', 
        '$2a$10$wYFq.A1BvB.xX1yZk7zN0eG0Tj1Y9lM4x5Y2tK1L9o1P3qR5sW', 
        'INSTRUCTOR'
    ),
    (
        'd9be131a-6379-44fb-a5de-8df8b39d1bfc', 
        '50d440db-9fc1-4602-abcf-4fde76f9d78a', 
        'Aluno Modelo', 
        'aluno@trainify.dev', 
        '$2a$10$wYFq.A1BvB.xX1yZk7zN0eG0Tj1Y9lM4x5Y2tK1L9o1P3qR5sW', 
        'STUDENT'
    )
ON CONFLICT DO NOTHING;

-- 4. Inserir Curso (DRAFT e PUBLISHED)
INSERT INTO courses (id, tenant_id, instructor_id, title, description, status)
VALUES
    (
        'e0af131a-6379-44fb-a5de-8df8b39d1bfd',
        '50d440db-9fc1-4602-abcf-4fde76f9d78a',
        'c8ad131a-6379-44fb-a5de-8df8b39d1bfb',
        'Introdução à IA Corporativa',
        'Aprenda como a inteligência artificial pode otimizar processos na sua empresa.',
        'PUBLISHED'
    )
ON CONFLICT DO NOTHING;

-- 5. Inserir Módulos e Lições
INSERT INTO modules (id, tenant_id, course_id, title, order_index)
VALUES
    (
        'f1bf131a-6379-44fb-a5de-8df8b39d1bfe',
        '50d440db-9fc1-4602-abcf-4fde76f9d78a',
        'e0af131a-6379-44fb-a5de-8df8b39d1bfd',
        'Módulo 1: Fundamentos',
        1
    )
ON CONFLICT DO NOTHING;

INSERT INTO lessons (id, tenant_id, module_id, title, content, order_index)
VALUES
    (
        'a2cf131a-6379-44fb-a5de-8df8b39d1bff',
        '50d440db-9fc1-4602-abcf-4fde76f9d78a',
        'f1bf131a-6379-44fb-a5de-8df8b39d1bfe',
        'O que é IA?',
        'Nesta lição, vamos abordar os conceitos básicos de Inteligência Artificial.',
        1
    )
ON CONFLICT DO NOTHING;

-- 6. Inserir Matrícula
INSERT INTO enrollments (id, tenant_id, user_id, course_id, progress_percentage, status)
VALUES
    (
        'b3df131a-6379-44fb-a5de-8df8b39d1bf0',
        '50d440db-9fc1-4602-abcf-4fde76f9d78a',
        'd9be131a-6379-44fb-a5de-8df8b39d1bfc',
        'e0af131a-6379-44fb-a5de-8df8b39d1bfd',
        0,
        'IN_PROGRESS'
    )
ON CONFLICT DO NOTHING;

COMMIT;
