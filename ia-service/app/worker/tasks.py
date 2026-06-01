from app.worker.celery_app import celery_app
from app.worker.webhooks import send_suggestion_webhook, send_transcription_webhook
from app.core.whisper import process_transcription
from langchain_openai import ChatOpenAI
from app.config import settings
import time

@celery_app.task(bind=True, max_retries=3)
def generate_suggestions_task(self, job_id: str, user_id: str, tenant_id: str, enrollments: list):
    try:
        # Mocking time logic
        time.sleep(2)
        
        if settings.OPENAI_API_KEY == "sk-mock-key":
            suggestion = f"Mocked suggestion for user {user_id} with {len(enrollments)} enrollments."
        else:
            # Em cenário real, analisaríamos a lista de enrollments com LLM.
            llm = ChatOpenAI(openai_api_key=settings.OPENAI_API_KEY, model=settings.OPENAI_MODEL)
            prompt = f"Analise o progresso deste aluno: {enrollments}. Gere um parágrafo de incentivo e recomendação de estudo."
            response = llm.invoke(prompt)
            suggestion = response.content

        # Chamar webhook do backend para entregar resultado
        send_suggestion_webhook(job_id, suggestion, user_id, tenant_id)
        return {"status": "success", "job_id": job_id}
        
    except Exception as exc:
        self.retry(exc=exc, countdown=10)

@celery_app.task(bind=True, max_retries=3)
def transcribe_media_task(self, media_asset_id: str, s3_key: str, tenant_id: str, course_id: str):
    try:
        result = process_transcription(media_asset_id, s3_key, tenant_id, course_id)
        send_transcription_webhook(
            media_asset_id=media_asset_id,
            status=result["status"],
            text=result["text"],
            subtitles_url=result["subtitles_url"],
            tenant_id=tenant_id
        )
        return result
    except Exception as exc:
        self.retry(exc=exc, countdown=60)
