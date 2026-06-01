from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from app.config import settings

security = HTTPBearer()

def verify_service_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if credentials.credentials != settings.AI_SERVICE_TOKEN:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token de serviço ausente ou inválido"
        )
    return credentials.credentials
