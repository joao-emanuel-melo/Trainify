from fastapi import APIRouter, Depends
from app.models.schemas import AssessmentGenerateRequest, AssessmentGenerateResponse
from app.dependencies import verify_service_token

router = APIRouter()

@router.post("/api/v1/ia/assessments/generate", response_model=AssessmentGenerateResponse, dependencies=[Depends(verify_service_token)])
def generate_assessment(request: AssessmentGenerateRequest):
    # Stub: Em produção chamaria GPT-4o para gerar JSON estruturado a partir do lessonId
    return AssessmentGenerateResponse(
        questions=[
            {
                "questionText": f"Pergunta mockada gerada pela IA para a aula {request.lessonId}?",
                "questionType": "MULTIPLE_CHOICE",
                "options": [
                    {"optionText": "Alternativa correta", "isCorrect": True},
                    {"optionText": "Alternativa errada", "isCorrect": False}
                ]
            }
        ]
    )
