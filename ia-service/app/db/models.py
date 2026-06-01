import uuid
from sqlalchemy import Column, String, DateTime, ForeignKey, Integer
from sqlalchemy.dialects.postgresql import UUID, TEXT
from pgvector.sqlalchemy import Vector
from sqlalchemy.sql import func
from app.db.session import Base

class AiDocument(Base):
    __tablename__ = "ai_documents"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    tenant_id = Column(UUID(as_uuid=True), nullable=False)
    title = Column(String(200))
    course_id = Column(UUID(as_uuid=True), nullable=True)
    source_type = Column(String(30), default='TRANSCRIPTION')
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class AiEmbedding(Base):
    __tablename__ = "ai_embeddings"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    tenant_id = Column(UUID(as_uuid=True), nullable=False)
    document_id = Column(UUID(as_uuid=True), ForeignKey("ai_documents.id", ondelete="CASCADE"), nullable=False)
    content_chunk = Column(TEXT, nullable=False)
    embedding = Column(Vector(1536), nullable=False)
