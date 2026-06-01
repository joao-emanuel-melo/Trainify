from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.models.schemas import ChatRequest, ChatResponse
from app.dependencies import verify_service_token
from app.db.session import get_db
from app.core.rag import generate_chat_response

router = APIRouter()

@router.post("/api/v1/ia/chat", response_model=ChatResponse, dependencies=[Depends(verify_service_token)])
def chat(request: ChatRequest, db: Session = Depends(get_db)):
    result = generate_chat_response(db, request.model_dump())
    return result
