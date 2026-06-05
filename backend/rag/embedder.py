from sentence_transformers import SentenceTransformer
from typing import List
import numpy as np

# This model is free, small (~90MB), and runs fully locally
MODEL_NAME = "all-MiniLM-L6-v2"

_model = None  # lazy load — only loads when first used

def get_model() -> SentenceTransformer:
    global _model
    if _model is None:
        print(f"Loading embedding model: {MODEL_NAME} ...")
        _model = SentenceTransformer(MODEL_NAME)
        print("Embedding model loaded.")
    return _model

def embed_texts(texts: List[str]) -> List[List[float]]:
    model = get_model()
    embeddings = model.encode(texts, show_progress_bar=False)
    return embeddings.tolist()

def embed_query(query: str) -> List[float]:
    model = get_model()
    embedding = model.encode([query], show_progress_bar=False)
    return embedding[0].tolist()