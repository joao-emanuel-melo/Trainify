from pydantic import BaseModel, Field
from typing import Optional, List
import uuid

class ChatRequest(BaseModel):
    message: str
    tenantId: uuid.UUID
    courseId: Optional[uuid.UUID] = None
    userId: uuid.UUID

class SourceInfo(BaseModel):
    chunkId: uuid.UUID
    lessonTitle: str
    score: float

class ChatResponse(BaseModel):
    reply: str
    sources: List[SourceInfo] = []

class AssessmentGenerateRequest(BaseModel):
    lessonId: uuid.UUID
    tenantId: uuid.UUID
    numQuestions: int = Field(default=5, ge=1, le=20)

class AssessmentOptionResponse(BaseModel):
    optionText: str
    isCorrect: bool

class AssessmentQuestionResponse(BaseModel):
    questionText: str
    questionType: str
    options: List[AssessmentOptionResponse]

class AssessmentGenerateResponse(BaseModel):
    questions: List[AssessmentQuestionResponse]

class SuggestionTriggerRequest(BaseModel):
    userId: uuid.UUID
    tenantId: uuid.UUID
    enrollments: List[dict] = []

class JobAcceptedResponse(BaseModel):
    jobId: str
