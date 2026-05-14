# syntax=docker/dockerfile:1.6

FROM python:3.11-slim AS runtime

# Variables de entorno útiles
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    TF_CPP_MIN_LOG_LEVEL=2

# Dependencias del sistema:
#  - libgl1, libglib2.0-0: necesarias para opencv-python-headless en runtime
#  - curl: para el HEALTHCHECK
RUN apt-get update && apt-get install -y --no-install-recommends \
        libgl1 \
        libglib2.0-0 \
        curl \
    && rm -rf /var/lib/apt/lists/*

# Crear usuario no root
RUN useradd -m -u 1000 appuser

WORKDIR /app

# Instalar dependencias Python (capa cacheada si requirements.txt no cambia)
COPY requirements.txt .
RUN pip install --upgrade pip && pip install -r requirements.txt

# Copiar la aplicación y el modelo
COPY app/ ./app/
COPY modelo_neumonia_final.keras ./modelo_neumonia_final.keras

# Cambiar a usuario no root
RUN chown -R appuser:appuser /app
USER appuser

# Puerto donde escucha uvicorn
EXPOSE 8000

# Healthcheck: Azure Container Apps lo usará para saber si el contenedor está vivo
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD curl -fsS http://localhost:8000/ || exit 1

# Arranque del servidor
# --workers 1 porque el modelo TF ocupa memoria; si escalamos, mejor más réplicas que más workers
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1"]
