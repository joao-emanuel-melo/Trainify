import logging
import time
import boto3
from app.config import settings
import io

logger = logging.getLogger(__name__)

# Configuração do Boto3 caso queira testar real. Se as credenciais forem mock, ele pode falhar, 
# então colocamos num try-except ou fazemos upload real.
def upload_mock_vtt_to_s3(s3_key: str, vtt_content: str) -> str:
    if settings.OPENAI_API_KEY == "sk-mock-key" or not settings.AWS_ACCESS_KEY_ID:
        logger.info(f"Skipping actual S3 upload. Returning mock URL for {s3_key}")
        return f"https://mock-bucket.s3.amazonaws.com/{s3_key}.vtt"
    
    try:
        s3 = boto3.client(
            's3',
            region_name=settings.AWS_REGION,
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY
        )
        
        vtt_key = s3_key + ".vtt"
        s3.upload_fileobj(
            io.BytesIO(vtt_content.encode('utf-8')),
            settings.AWS_S3_BUCKET,
            vtt_key,
            ExtraArgs={'ContentType': 'text/vtt'}
        )
        
        url = f"https://{settings.AWS_S3_BUCKET}.s3.{settings.AWS_REGION}.amazonaws.com/{vtt_key}"
        logger.info(f"VTT successfully uploaded to {url}")
        return url
    except Exception as e:
        logger.error(f"Error uploading VTT to S3: {e}")
        return ""

def process_transcription(media_asset_id: str, s3_key: str, tenant_id: str, course_id: str):
    """
    Mock do processamento do Whisper e Upload S3.
    """
    logger.info(f"Starting mocked whisper transcription for media {media_asset_id} (s3: {s3_key})")
    
    # 1. Simula delay do download e transcrição (3 segundos)
    time.sleep(3)
    
    # 2. Transcribe via Whisper (Mock)
    text = f"This is a mocked transcription for {s3_key}. Welcome to the course."
    vtt_content = f"WEBVTT\n\n1\n00:00:00.000 --> 00:00:10.000\n{text}"
    
    # 3. Upload .vtt
    subtitles_url = upload_mock_vtt_to_s3(s3_key, vtt_content)
    
    # 4. Generate Embeddings & Insert DB (Mock)
    logger.info("Mock chunking and embeddings generated.")
    
    logger.info("Mock transcription pipeline completed successfully.")
    return {
        "status": "COMPLETED",
        "text": text,
        "subtitles_url": subtitles_url,
        "media_asset_id": media_asset_id,
        "tenant_id": tenant_id
    }
