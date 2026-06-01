import psycopg2
import bcrypt

url = "postgresql://postgres:Adminstrador11@db.qlfgvzweztwzesxwqsrs.supabase.co:5432/postgres?sslmode=require"

try:
    conn = psycopg2.connect(url)
    cur = conn.cursor()
    
    # Create Tenant
    cur.execute("""
        INSERT INTO tenants (name, domain) 
        VALUES ('Trainify Admin', 'trainify.com')
        ON CONFLICT (domain) DO UPDATE SET name = EXCLUDED.name
        RETURNING id;
    """)
    tenant_id = cur.fetchone()[0]
    
    # Create Admin User
    password = b"admin123"
    # Spring security expects bcrypt hash
    salt = bcrypt.gensalt(10)
    hashed = bcrypt.hashpw(password, salt).decode('utf-8')
    
    cur.execute("""
        INSERT INTO users (tenant_id, name, email, password_hash, role) 
        VALUES (%s, 'Administrador Master', 'admin@trainify.com', %s, 'ADMIN')
        ON CONFLICT (tenant_id, email) DO UPDATE 
        SET password_hash = EXCLUDED.password_hash
        RETURNING id;
    """, (tenant_id, hashed))
    
    conn.commit()
    print("Admin user created successfully! Email: admin@trainify.com | Password: admin123")
    cur.close()
    conn.close()

except Exception as e:
    print("Error:", e)
