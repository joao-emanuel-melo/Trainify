import psycopg2
url = "postgresql://postgres:Adminstrador11@db.qlfgvzweztwzesxwqsrs.supabase.co:5432/postgres?sslmode=require"
conn = psycopg2.connect(url)
cur = conn.cursor()
cur.execute("SELECT email, password_hash FROM users;")
rows = cur.fetchall()
for r in rows:
    print(r)
