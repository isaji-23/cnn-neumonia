"""
API FastAPI para clasificación de radiografías de tórax (NORMAL vs PNEUMONIA).
Endpoints:
  GET  /              -> healthcheck
  POST /predict       -> probabilidad + clase predicha
  POST /gradcam       -> imagen PNG con el Grad-CAM superpuesto
"""
from fastapi import FastAPI, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response

from app.model_loader import CLASS_NAMES, get_model
from app.schemas import HealthResponse, PredictionResponse

app = FastAPI(
    title="API de Detección de Neumonía",
    description="Clasificación binaria de radiografías de tórax con CNN.",
    version="1.0.0",
)

# CORS: permitimos cualquier origen para desarrollo.
# Antes de producción, restringiremos al dominio de Vercel concreto.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup_event():
    """Carga el modelo al arrancar para evitar cold start en el primer request."""
    get_model()


@app.get("/", response_model=HealthResponse)
def health():
    """Healthcheck simple."""
    try:
        get_model()
        return HealthResponse(status="ok", model_loaded=True)
    except Exception:
        return HealthResponse(status="error", model_loaded=False)


@app.post("/predict", response_model=PredictionResponse)
async def predict(
    file: UploadFile = File(..., description="Imagen JPEG/PNG de radiografía"),
    threshold: float = Query(0.5, ge=0.0, le=1.0, description="Umbral de decisión"),
):
    """Devuelve la probabilidad de PNEUMONIA y la clase predicha."""
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="El archivo debe ser una imagen.")

    image_bytes = await file.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Archivo vacío.")

    try:
        model = get_model()
        image_array = model.preprocess(image_bytes)
        proba = model.predict(image_array)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error procesando la imagen: {e}")

    prediction = CLASS_NAMES[1] if proba >= threshold else CLASS_NAMES[0]

    return PredictionResponse(
        probability=proba,
        prediction=prediction,
        threshold=threshold,
        class_names=CLASS_NAMES,
    )


@app.post("/gradcam")
async def gradcam(file: UploadFile = File(..., description="Imagen JPEG/PNG de radiografía")):
    """Devuelve un PNG con el mapa Grad-CAM superpuesto sobre la imagen original."""
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="El archivo debe ser una imagen.")

    image_bytes = await file.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Archivo vacío.")

    try:
        model = get_model()
        image_array, original_size = model.preprocess_with_size(image_bytes)
        png_bytes = model.gradcam_heatmap_png(image_array, original_size)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generando Grad-CAM: {e}")

    return Response(content=png_bytes, media_type="image/png")
