from datetime import datetime
from pydantic import BaseModel


class CaseCreate(BaseModel):
    title: str
    description: str = ""
    severity: str = "Medium"
    investigator: str = "Alex Morgan"


class CaseResponse(BaseModel):
    id: int
    title: str
    description: str
    status: str
    severity: str
    investigator: str
    created_at: datetime

    model_config = {"from_attributes": True}


class EvidenceResponse(BaseModel):
    id: int
    filename: str
    sha256: str
    size: int
    file_type: str
    uploaded_at: datetime

    model_config = {"from_attributes": True}


class FindingResponse(BaseModel):
    id: int
    title: str
    description: str
    severity: str
    indicator: str
    confidence: float
    created_at: datetime

    model_config = {"from_attributes": True}
