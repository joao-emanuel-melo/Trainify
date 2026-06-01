from fastapi import APIRouter, Depends, status
from fastapi.responses import JSONResponse
from app.models.schemas import SuggestionTriggerRequest, JobAcceptedResponse
from app.dependencies import verify_service_token
from app.worker.tasks import generate_suggestions_task
import uuid

router = APIRouter()

@router.post("/api/v1/ia/suggestions/trigger", response_model=JobAcceptedResponse, status_code=status.HTTP_202_ACCEPTED, dependencies=[Depends(verify_service_token)])
def trigger_suggestions(request: SuggestionTriggerRequest):
    job_id = str(uuid.uuid4())
    
    # Enfileirar tarefa Celery
    generate_suggestions_task.apply_async(
        args=[job_id, str(request.userId), str(request.tenantId), request.enrollments]
    )
    
    return JSONResponse(
        status_code=status.HTTP_202_ACCEPTED,
        content={"jobId": job_id}
    )
