import requests
from app.config import settings
import logging

logger = logging.getLogger(__name__)

def send_suggestion_webhook(job_id: str, suggestion_text: str, user_id: str, tenant_id: str):
    payload = {
        "jobId": job_id,
        "suggestionText": suggestion_text,
        "userId": user_id,
        "tenantId": tenant_id
    }
    headers = {
        "Authorization": f"Bearer {settings.AI_SERVICE_TOKEN}",
        "Content-Type": "application/json"
    }
    try:
        response = requests.post(settings.BACKEND_WEBHOOK_URL, json=payload, headers=headers, timeout=10)
        response.raise_for_status()
        logger.info(f"Webhook sent successfully for Job {job_id}")
    except requests.exceptions.RequestException as e:
        logger.error(f"Failed to send webhook for Job {job_id}: {e}")

def send_transcription_webhook(media_asset_id: str, status: str, text: str, subtitles_url: str, tenant_id: str):
    payload = {
        "mediaAssetId": media_asset_id,
        "status": status,
        "text": text,
        "subtitlesUrl": subtitles_url,
        "tenantId": tenant_id
    }
    headers = {
        "Authorization": f"Bearer {settings.AI_SERVICE_TOKEN}",
        "Content-Type": "application/json"
    }
    try:
        response = requests.post(settings.BACKEND_TRANSCRIPTION_WEBHOOK_URL, json=payload, headers=headers, timeout=10)
        response.raise_for_status()
        logger.info(f"Transcription webhook sent successfully for media {media_asset_id}")
    except requests.exceptions.RequestException as e:
        logger.error(f"Failed to send transcription webhook for media {media_asset_id}: {e}")
