from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
import logging
from app.worker.tasks import transcribe_media_task
from app.config import settings

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/media", tags=["media"])

class TranscribeRequest(BaseModel):
    media_asset_id: str
    s3_key: str
    tenant_id: str
    course_id: str

class ChatRequest(BaseModel):
    query: str
    tenant_id: str
    course_id: str

@router.post("/transcribe")
async def trigger_transcription(request: TranscribeRequest):
    """
    Endpoint para ser chamado pelo Backend (Spring) após o upload.
    Enfileira a transcrição no Celery.
    """
    try:
        # Enfileira task Celery
        task = transcribe_media_task.delay(
            media_asset_id=request.media_asset_id,
            s3_key=request.s3_key,
            tenant_id=request.tenant_id,
            course_id=request.course_id
        )
        logger.info(f"Queued transcription task {task.id} for media {request.media_asset_id}")
        
        return {"status": "enqueued", "job_id": task.id}
    except Exception as e:
        logger.error(f"Error queueing transcription task: {e}")
        raise HTTPException(status_code=500, detail="Internal error queueing task")

@router.post("/chat")
async def chat_rag(request: ChatRequest):
    """
    Endpoint para ser chamado pelo Backend (Spring) para o Chat RAG.
    Nesta fase, usamos um Mock inteligente do LangChain se OpenAI não estiver configurado.
    """
    try:
        # Aqui no futuro chamaremos a LLM real com vector store
        # db = PGVector(collection_name=request.course_id, connection_string=...)
        # qa_chain = RetrievalQA.from_chain_type(llm=OpenAI(), retriever=db.as_retriever())
        # response = qa_chain.run(request.query)

        # Mock provisório
        import time
        time.sleep(1) # Simular latência
        
        mock_response = f"Esta é uma resposta simulada para a sua pergunta: '{request.query}'. O contexto do curso ({request.course_id}) foi levado em consideração."

        return {"response": mock_response}
    except Exception as e:
        logger.error(f"Error in chat RAG: {e}")
        raise HTTPException(status_code=500, detail="Internal error in chat generation")
