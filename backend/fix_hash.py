import psycopg2

url = "postgresql://postgres:Adminstrador11@db.qlfgvzweztwzesxwqsrs.supabase.co:5432/postgres?sslmode=require"

conn = psycopg2.connect(url)
cur = conn.cursor()

cur.execute("SELECT password_hash FROM users WHERE email='admin@trainify.com';")
hash = cur.fetchone()[0]

if hash.startswith('$2b$'):
    new_hash = '$2a$' + hash[4:]
    cur.execute("UPDATE users SET password_hash = %s WHERE email='admin@trainify.com';", (new_hash,))
    conn.commit()
    print("Hash updated to $2a$")
else:
    print("Hash is not $2b$")

