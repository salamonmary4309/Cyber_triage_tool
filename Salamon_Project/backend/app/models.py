from datetime import datetime
from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship
from app.database import Base


class Case(Base):
    __tablename__ = "cases"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(Text, default="")
    status = Column(String, default="Open")
    severity = Column(String, default="Medium")
    investigator = Column(String, default="Alex Morgan")
    created_at = Column(DateTime, default=datetime.utcnow)
    evidence = relationship("Evidence", back_populates="case", cascade="all, delete-orphan")
    findings = relationship("Finding", back_populates="case", cascade="all, delete-orphan")


class Evidence(Base):
    __tablename__ = "evidence"
    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"))
    filename = Column(String, nullable=False)
    stored_name = Column(String, nullable=False)
    sha256 = Column(String, nullable=False)
    size = Column(Integer, default=0)
    file_type = Column(String, default="Unknown")
    uploaded_at = Column(DateTime, default=datetime.utcnow)
    case = relationship("Case", back_populates="evidence")


class Finding(Base):
    __tablename__ = "findings"
    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"))
    title = Column(String, nullable=False)
    description = Column(Text, default="")
    severity = Column(String, default="Medium")
    indicator = Column(String, default="")
    confidence = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow)
    case = relationship("Case", back_populates="findings")
