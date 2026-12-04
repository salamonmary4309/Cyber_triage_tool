import hashlib
import os
import re
import shutil
from pathlib import Path

from fastapi import FastAPI, Depends, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database import Base, engine, get_db
from app.models import Case, Evidence, Finding
from app.schemas import CaseCreate, CaseResponse, EvidenceResponse, FindingResponse

UPLOAD_DIR = Path("uploads")
REPORT_DIR = Path("reports")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
REPORT_DIR.mkdir(parents=True, exist_ok=True)

Base.metadata.create_all(bind=engine)
app = FastAPI(title="CyberTriage Investigation API", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])


def seed(db: Session):
    if db.query(Case).first():
        return
    case = Case(title="Endpoint Compromise — WKSTN-042", description="Suspicious PowerShell activity and unauthorized authentication attempts.", status="In Progress", severity="Critical", investigator="Alex Morgan")
    db.add(case)
    db.flush()
    db.add_all([
        Finding(case_id=case.id, title="Suspicious PowerShell Execution", description="Encoded PowerShell command was executed by an unusual process chain.", severity="Critical", indicator="powershell.exe -enc", confidence=96),
        Finding(case_id=case.id, title="Unusual Failed Login Pattern", description="Multiple failed authentication attempts originated from a single workstation.", severity="High", indicator="192.168.1.42", confidence=88),
        Finding(case_id=case.id, title="Outbound Beaconing Detected", description="Periodic network traffic matches command-and-control beacon behavior.", severity="High", indicator="185.220.101.24", confidence=81),
    ])
    db.commit()


@app.on_event("startup")
def startup_seed():
    db = next(get_db())
    seed(db)
    db.close()


@app.get("/api/dashboard")
def dashboard(db: Session = Depends(get_db)):
    cases = db.query(Case).all()
    evidence = db.query(Evidence).count()
    findings = db.query(Finding).all()
    high = sum(1 for f in findings if f.severity in ("High", "Critical"))
    open_cases = sum(1 for c in cases if c.status != "Closed")
    return {
        "stats": {"openCases": open_cases, "evidenceFiles": evidence, "highRiskFindings": high, "iocsDetected": len(set(f.indicator for f in findings if f.indicator))},
        "findings": [FindingResponse.model_validate(f).model_dump(mode="json") for f in findings],
        "cases": [CaseResponse.model_validate(c).model_dump(mode="json") for c in cases],
    }


@app.get("/api/cases", response_model=list[CaseResponse])
def list_cases(db: Session = Depends(get_db)):
    return db.query(Case).order_by(Case.created_at.desc()).all()


@app.post("/api/cases", response_model=CaseResponse)
def create_case(payload: CaseCreate, db: Session = Depends(get_db)):
    case = Case(**payload.model_dump())
    db.add(case)
    db.commit()
    db.refresh(case)
    return case


@app.get("/api/cases/{case_id}", response_model=CaseResponse)
def get_case(case_id: int, db: Session = Depends(get_db)):
    case = db.get(Case, case_id)
    if not case:
        raise HTTPException(404, "Case not found")
    return case


@app.get("/api/cases/{case_id}/evidence", response_model=list[EvidenceResponse])
def evidence_for_case(case_id: int, db: Session = Depends(get_db)):
    return db.query(Evidence).filter(Evidence.case_id == case_id).all()


@app.post("/api/cases/{case_id}/evidence", response_model=list[EvidenceResponse])
async def upload_evidence(case_id: int, files: list[UploadFile] = File(...), db: Session = Depends(get_db)):
    case = db.get(Case, case_id)
    if not case:
        raise HTTPException(404, "Case not found")
    records = []
    for file in files:
        digest = hashlib.sha256()
        temp_path = UPLOAD_DIR / f"{case_id}_{file.filename}"
        with temp_path.open("wb") as target:
            while chunk := await file.read(1024 * 1024):
                digest.update(chunk)
                target.write(chunk)
        text = ""
        if file.content_type in ("text/csv", "text/plain", "application/json") or file.filename.lower().endswith((".csv", ".txt", ".json", ".log")):
            text = temp_path.read_text(errors="ignore")
        ips = re.findall(r"\b(?:\d{1,3}\.){3}\d{1,3}\b", text)
        score = min(99, 55 + len(set(ips)) * 8 + len(text) // 200)
        record = Evidence(case_id=case_id, filename=file.filename, stored_name=temp_path.name, sha256=digest.hexdigest(), size=temp_path.stat().st_size, file_type=file.content_type or "application/octet-stream")
        db.add(record)
        db.flush()
        if ips:
            db.add(Finding(case_id=case_id, title=f"Network Indicator in {file.filename}", description="An IP address matching external or private network indicators was extracted.", severity="High" if score < 85 else "Critical", indicator=ips[0], confidence=score))
        records.append(record)
    db.commit()
    return records


@app.get("/api/cases/{case_id}/findings", response_model=list[FindingResponse])
def findings_for_case(case_id: int, db: Session = Depends(get_db)):
    return db.query(Finding).filter(Finding.case_id == case_id).order_by(Finding.created_at.desc()).all()


@app.post("/api/cases/{case_id}/analyze")
def analyze_case(case_id: int, db: Session = Depends(get_db)):
    case = db.get(Case, case_id)
    if not case:
        raise HTTPException(404, "Case not found")
    evidence = db.query(Evidence).filter(Evidence.case_id == case_id).all()
    if not evidence:
        return {"message": "No evidence files found", "findings": []}
    for record in evidence:
        path = UPLOAD_DIR / record.stored_name
        if path.exists():
            text = path.read_text(errors="ignore") if record.file_type.startswith("text") or record.filename.lower().endswith((".csv", ".txt", ".log")) else ""
            ips = re.findall(r"\b(?:\d{1,3}\.){3}\d{1,3}\b", text)
            for ip in set(ips):
                if not db.query(Finding).filter(Finding.case_id == case_id, Finding.indicator == ip).first():
                    db.add(Finding(case_id=case_id, title="Extracted network IOC", description=f"Indicator extracted from {record.filename} during analysis.", severity="High", indicator=ip, confidence=84))
    db.commit()
    findings = db.query(Finding).filter(Finding.case_id == case_id).all()
    return {"message": "Analysis complete", "findings": [FindingResponse.model_validate(f).model_dump(mode="json") for f in findings]}


@app.get("/api/cases/{case_id}/report")
def report(case_id: int, db: Session = Depends(get_db)):
    case = db.get(Case, case_id)
    if not case:
        raise HTTPException(404, "Case not found")
    findings = db.query(Finding).filter(Finding.case_id == case_id).all()
    evidence = db.query(Evidence).filter(Evidence.case_id == case_id).all()
    path = REPORT_DIR / f"case-{case_id}-report.txt"
    lines = ["CYBER TRIAGE - INVESTIGATION REPORT", "=" * 40, f"Case: {case.title}", f"Status: {case.status}", f"Severity: {case.severity}", f"Investigator: {case.investigator}", "", "EVIDENCE", "-" * 40]
    lines += [f"• {e.filename} | SHA-256: {e.sha256}" for e in evidence] or ["No evidence uploaded"]
    lines += ["", "FINDINGS", "-" * 40]
    lines += [f"• [{f.severity}] {f.title}: {f.description} (Confidence: {f.confidence:.0f}%)" for f in findings] or ["No findings"]
    path.write_text("\n".join(lines), encoding="utf-8")
    return FileResponse(path, filename=path.name, media_type="text/plain")
