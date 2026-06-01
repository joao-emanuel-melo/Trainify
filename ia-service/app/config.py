from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    FASTAPI_ENV: str = "production"
    FASTAPI_LOG_LEVEL: str = "info"
    
    POSTGRES_URL: str = "postgresql://postgres:Adminstrador11@db.qlfgvzweztwzesxwqsrs.supabase.co:5432/postgres?sslmode=require"
    REDIS_URL: str = "redis://localhost:6379/0"
    
    AI_SERVICE_TOKEN: str = "token_super_secreto_compartilhado_com_java"
    BACKEND_WEBHOOK_URL: str = "http://backend:8080/api/v1/webhooks/ia/suggestions"
    BACKEND_TRANSCRIPTION_WEBHOOK_URL: str = "http://backend:8080/api/webhooks/ia/transcriptions"
    
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o"
    WHISPER_MODEL: str = "whisper-1"
    
    AWS_REGION: str = "us-east-1"
    AWS_S3_BUCKET: str = "trainify-bucket"
    AWS_ACCESS_KEY_ID: Optional[str] = None
    AWS_SECRET_ACCESS_KEY: Optional[str] = None
    
    CELERY_BROKER_URL: str = "redis://localhost:6379/0"
    CELERY_RESULT_BACKEND: str = "redis://localhost:6379/1"
    
    class Config:
        env_file = ".env"

settings = Settings()
