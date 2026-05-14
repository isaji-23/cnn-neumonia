"""
Carga del modelo de neumonía y utilidades de inferencia (incluido Grad-CAM).
"""
import io
from pathlib import Path

import cv2
import numpy as np
import tensorflow as tf
from PIL import Image
from tensorflow import keras

# Configuración (debe coincidir con la del entrenamiento)
IMG_SIZE = (150, 150)
CHANNELS = 3
CLASS_NAMES = ["NORMAL", "PNEUMONIA"]
MODEL_PATH = Path(__file__).parent.parent / "modelo_neumonia_final.keras"


class PneumoniaModel:
    """Wrapper alrededor del modelo Keras con utilidades de inferencia."""

    def __init__(self, model_path: Path = MODEL_PATH):
        print(f"Cargando modelo desde {model_path}...")
        self.model = keras.models.load_model(model_path)
        self.last_conv_layer_name = self._find_last_conv_layer()
        # Modelo auxiliar para Grad-CAM (se construye una vez)
        self.grad_model = keras.models.Model(
            inputs=self.model.inputs,
            outputs=[
                self.model.get_layer(self.last_conv_layer_name).output,
                self.model.output,
            ],
        )
        print(f"Modelo cargado. Última conv: {self.last_conv_layer_name}")

    def _find_last_conv_layer(self) -> str:
        """Encuentra el nombre de la última capa Conv2D del modelo."""
        for layer in reversed(self.model.layers):
            if isinstance(layer, keras.layers.Conv2D):
                return layer.name
        raise ValueError("No se encontró ninguna capa Conv2D en el modelo")

    def preprocess(self, image_bytes: bytes) -> np.ndarray:
        """
        Convierte bytes de imagen en un array (1, H, W, 3) listo para el modelo.
        El modelo tiene Rescaling interno, así que pasamos valores 0-255.
        """
        arr, _ = self.preprocess_with_size(image_bytes)
        return arr

    def preprocess_with_size(self, image_bytes: bytes) -> tuple[np.ndarray, tuple[int, int]]:
        """
        Igual que preprocess pero también devuelve (width, height) de la imagen
        original, para poder reescalar el Grad-CAM al tamaño nativo.
        """
        img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        original_size = img.size  # (W, H)
        img_resized = img.resize(IMG_SIZE)
        arr = np.array(img_resized, dtype=np.float32)
        arr = np.expand_dims(arr, axis=0)
        return arr, original_size

    def predict(self, image_array: np.ndarray) -> float:
        """Devuelve la probabilidad (0-1) de PNEUMONIA."""
        proba = self.model.predict(image_array, verbose=0).ravel()[0]
        return float(proba)

    def gradcam(self, image_array: np.ndarray) -> np.ndarray:
        """
        Calcula el mapa Grad-CAM normalizado en [0, 1].
        Devuelve un array 2D del tamaño del último feature map.
        """
        with tf.GradientTape() as tape:
            conv_outputs, predictions = self.grad_model(image_array)
            class_channel = predictions[:, 0]

        grads = tape.gradient(class_channel, conv_outputs)
        pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))

        conv_outputs = conv_outputs[0]
        heatmap = conv_outputs @ pooled_grads[..., tf.newaxis]
        heatmap = tf.squeeze(heatmap)
        heatmap = tf.maximum(heatmap, 0) / (tf.reduce_max(heatmap) + 1e-10)
        return heatmap.numpy()

    def gradcam_heatmap_png(
        self,
        image_array: np.ndarray,
        original_size: tuple[int, int],
    ) -> bytes:
        """
        Devuelve PNG RGBA del heatmap Grad-CAM al tamaño nativo (W, H) de la
        imagen original. Alpha proporcional a la intensidad del heatmap, así
        las zonas frías son transparentes y al superponer en el cliente la
        anatomía sigue siendo legible.
        """
        heatmap = self.gradcam(image_array)
        orig_w, orig_h = original_size

        heatmap_resized = cv2.resize(heatmap, (orig_w, orig_h), interpolation=cv2.INTER_CUBIC)
        heatmap_uint8 = np.uint8(255 * np.clip(heatmap_resized, 0.0, 1.0))

        heatmap_color = cv2.applyColorMap(heatmap_uint8, cv2.COLORMAP_JET)
        heatmap_color = cv2.cvtColor(heatmap_color, cv2.COLOR_BGR2RGB)

        rgba = np.dstack([heatmap_color, heatmap_uint8])
        img = Image.fromarray(rgba, mode="RGBA")
        buf = io.BytesIO()
        img.save(buf, format="PNG")
        return buf.getvalue()

    def gradcam_overlay_png(self, image_array: np.ndarray, alpha: float = 0.4) -> bytes:
        """
        Genera la imagen Grad-CAM superpuesta sobre la radiografía original
        y la devuelve como bytes PNG listos para enviar al cliente.
        """
        heatmap = self.gradcam(image_array)

        # Imagen original a uint8
        img_original = image_array[0].astype("uint8")

        # Redimensionar heatmap al tamaño de la imagen
        heatmap_resized = cv2.resize(heatmap, (img_original.shape[1], img_original.shape[0]))
        heatmap_uint8 = np.uint8(255 * heatmap_resized)

        # Aplicar colormap (jet) y convertir BGR->RGB
        heatmap_color = cv2.applyColorMap(heatmap_uint8, cv2.COLORMAP_JET)
        heatmap_color = cv2.cvtColor(heatmap_color, cv2.COLOR_BGR2RGB)

        # Superposición
        superpuesta = cv2.addWeighted(img_original, 1 - alpha, heatmap_color, alpha, 0)

        # Codificar a PNG (cv2 espera BGR para encode)
        superpuesta_bgr = cv2.cvtColor(superpuesta, cv2.COLOR_RGB2BGR)
        ok, buffer = cv2.imencode(".png", superpuesta_bgr)
        if not ok:
            raise RuntimeError("No se pudo codificar la imagen PNG")
        return buffer.tobytes()


# Instancia global (se carga una vez al arrancar el servidor)
_model_instance: PneumoniaModel | None = None


def get_model() -> PneumoniaModel:
    """Devuelve la instancia del modelo, cargándola lazy."""
    global _model_instance
    if _model_instance is None:
        _model_instance = PneumoniaModel()
    return _model_instance
