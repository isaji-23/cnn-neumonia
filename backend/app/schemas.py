"""Esquemas Pydantic de entrada y salida de la API."""
from pydantic import BaseModel, Field


class PredictionResponse(BaseModel):
    probability: float = Field(..., description="Probabilidad de PNEUMONIA (0-1)")
    prediction: str = Field(..., description="Clase predicha según el umbral")
    threshold: float = Field(..., description="Umbral usado para la decisión")
    class_names: list[str] = Field(..., description="Nombres de las clases")


class HealthResponse(BaseModel):
    status: str
    model_loaded: bool
