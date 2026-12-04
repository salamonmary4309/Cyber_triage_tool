# CyberTriage

A full-stack incident investigation dashboard built with React, Tailwind CSS, and FastAPI.

## Features

- Investigation case management
- Evidence upload with SHA-256 hashing
- Basic IOC extraction and finding generation
- Findings, timeline, and report views
- SQLite-backed storage
- Downloadable text reports

## Run the frontend

```powershell
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally http://localhost:5173).

## Run the backend

```powershell
cd backend
python -m pip install -r requirements.txt
python run.py
```

API documentation is available at http://127.0.0.1:8000/docs.

## Sample data

The `sample_data` directory contains CSV examples for login activity, network traffic, and file metadata.
