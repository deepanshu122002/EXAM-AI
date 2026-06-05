import chromadb
from chromadb.config import Settings
from typing import List, Dict
import os
from dotenv import load_dotenv

load_dotenv()

CHROMA_DIR = os.getenv("CHROMA_PERSIST_DIR", "./chroma_db")

_client = None

def get_client() -> chromadb.Client:
    global _client
    if _client is None:
        _client = chromadb.PersistentClient(path=CHROMA_DIR)
    return _client

def get_collection(session_id: str):
    client = get_client()
    # Each session/PDF gets its own collection
    collection_name = f"session_{session_id}"
    return client.get_or_create_collection(
        name=collection_name,
        metadata={"hnsw:space": "cosine"}
    )

def store_chunks(session_id: str, chunks: List[Dict], embeddings: List[List[float]]):
    collection = get_collection(session_id)
    collection.add(
        ids       = [f"chunk_{c['chunk_id']}" for c in chunks],
        documents = [c["text"] for c in chunks],
        embeddings= embeddings
    )
    print(f"Stored {len(chunks)} chunks for session {session_id}")

def retrieve_similar(session_id: str, query_embedding: List[float], top_k: int = 8) -> List[str]:
    collection = get_collection(session_id)
    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=min(top_k, collection.count())
    )
    return results["documents"][0]   # list of text chunks

def delete_session(session_id: str):
    client = get_client()
    collection_name = f"session_{session_id}"
    try:
        client.delete_collection(collection_name)
        print(f"Deleted collection for session {session_id}")
    except Exception as e:
        print(f"Could not delete collection: {e}")