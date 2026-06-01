from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from app.api import health, chat, assessments, suggestions, media
from starlette.middleware.cors import CORSMiddleware
import traceback

app = FastAPI(title="Trainify IA Service", version="1.0.0")

# Totalmente desativado CORS - Somente backend chama a IA em rede privada
app.add_middleware(
    CORSMiddleware,
    allow_origins=[], 
    allow_credentials=False,
    allow_methods=[],
    allow_headers=[],
)

# Custom Exception Handler (RFC 7807)
@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(
        status_code=422,
        content={
            "title": "Unprocessable Entity",
            "status": 422,
            "detail": "Erro de validação nos campos fornecidos.",
            "errors": exc.errors()
        }
    )

@app.exception_handler(Exception)
async def generic_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={
            "title": "Internal Server Error",
            "status": 500,
            "detail": str(exc)
        }
    )

app.include_router(health.router)
app.include_router(chat.router)
app.include_router(assessments.router)
app.include_router(suggestions.router)
app.include_router(media.router)
