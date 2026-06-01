from celery import Celery
from app.config import settings

celery_app = Celery(
    "ia_worker",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND
)

celery_app.conf.update(
    task_routes={
        "app.worker.tasks.generate_suggestions_task": {"queue": "ia_suggestions"},
        "app.worker.tasks.transcribe_media_task": {"queue": "ia_transcription"},
    },
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
)

# Configurar auto-discovery (opcional, ou importar diretamente as tasks)
import app.worker.tasks
