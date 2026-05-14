# Pneumonia Detection from Chest X-Rays

Convolutional neural network for binary classification of chest X-ray images (NORMAL vs PNEUMONIA), with a local demo application for interactive inference.

This is an academic project developed as part of a master's degree in Artificial Intelligence. It is **not a medical device** and must not be used for clinical diagnosis.

## Repository structure

```
.
├── notebook/
│   └── cnn_neumonia.ipynb     # Full training and analysis notebook
├── backend/                   # FastAPI inference API
│   ├── app/
│   ├── modelo_neumonia_final.keras
│   ├── requirements.txt
│   └── ...
├── frontend/                  # React + Vite + Tailwind UI
│   ├── src/
│   └── package.json
│   └── ...
└── README.md
```

## The model

The training process, model architecture decisions, and full experimental analysis are documented in the [notebook](notebook/cnn_neumonia.ipynb). A summary of the key techniques used:

- **Dataset:** [Chest X-Ray Images (Pneumonia)](https://www.kaggle.com/datasets/paultimothymooney/chest-xray-pneumonia) from Kaggle (Paul Mooney). The original `val/` split (16 images) was discarded and the `train/` set re-partitioned into 85/15 train/validation, stratified by class.
- **Architecture:** custom CNN with 4 convolutional blocks (32-64-128-128 filters), followed by `Flatten -> Dense(128) -> Dropout(0.5) -> Dense(1, sigmoid)`. Input resolution 150x150x3.
- **Preprocessing:** image normalization (0-1) implemented as a `Rescaling` layer inside the model itself, so the API can accept raw 0-255 images.
- **Data augmentation:** random horizontal flip, rotation, zoom, translation and contrast adjustment, applied only during training. Vertical flip explicitly avoided to preserve thoracic anatomy.
- **Class imbalance handling:** `class_weight` computed inversely to class frequency in the training set. PNEUMONIA samples outnumber NORMAL by ~3:1.
- **Loss and metrics:** binary cross-entropy as loss; accuracy, precision, recall and AUC tracked during training. Recall on the PNEUMONIA class is the priority metric (clinical cost of false negatives).
- **Callbacks:** `EarlyStopping` on `val_loss`, `ModelCheckpoint` for best weights, `ReduceLROnPlateau` for adaptive learning rate.
- **Explainability:** Grad-CAM heatmaps generated on the last convolutional layer to validate that the model attends to anatomically relevant regions.

The notebook also documents two additional model iterations (v2, v3) exploring higher resolution, BatchNormalization, and different head architectures. The iteration analysis and final model selection rationale are explained in detail in the notebook.

## Demo application

The demo runs locally with two services: a FastAPI backend serving the model and a React frontend for interactive inference.

### Test images

Test radiographs for the demo were obtained from the **Augmented OCT Images Dataset** by Kermany et al., available on Mendeley Data:

[https://data.mendeley.com/datasets/dvntn9yhd2/1](https://data.mendeley.com/datasets/dvntn9yhd2/1)

### Prerequisites

- Python 3.11+
- Node.js 20+ and pnpm
- The trained model file `modelo_neumonia_final.keras` in `backend/`

### Backend setup

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

The API exposes three endpoints:
- `GET /` — health check
- `POST /predict?threshold=0.5` — returns prediction and probability
- `POST /gradcam` — returns the Grad-CAM heatmap as a PNG

Interactive API docs are available at `http://localhost:8000/docs`.

### Frontend setup

In a separate terminal:

```bash
cd frontend
pnpm install
pnpm dev
```

The UI is available at `http://localhost:5173`.

### Demo workflow

1. Open the frontend in the browser.
2. Verify the "API connected" indicator is green.
3. Upload a chest X-ray (JPEG or PNG) via drag-and-drop or file picker.
4. The UI shows the prediction, probability, and a side-by-side comparison of the original image and the Grad-CAM heatmap.
5. Adjust the decision threshold slider to explore the precision-recall trade-off in real time. Preset values are provided for screening (0.15), standard use (0.5), and high-confidence diagnosis (0.8).

## Disclaimer

This tool is for academic and demonstrative purposes only. It has not been clinically validated and must not be used as a substitute for professional medical judgement. The model predictions are indicative and must be interpreted within the full clinical context of the patient.