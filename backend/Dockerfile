# Build context: repository root (see docker-compose.yml / cloudbuild.yaml)
FROM python:3.11-slim

WORKDIR /app

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PORT=8000

# Install Python dependencies
COPY backend/requirements.txt /app/backend/requirements.txt
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r /app/backend/requirements.txt && \
    pip install --no-cache-dir reportlab

# Copy application code and datasets
COPY backend /app/backend
COPY datasets /app/datasets

# Generate sample clinical PDFs inside the image
RUN python datasets/generate_sample_pdfs.py

WORKDIR /app/backend

EXPOSE 8000

# Cloud Run injects $PORT (defaults to 8000 locally)
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT}"]
