import PyPDF2
from langchain_text_splitters import RecursiveCharacterTextSplitter
from typing import List, Dict
import re

def extract_text_from_pdf(file_path: str) -> str:
    text = ""
    with open(file_path, "rb") as f:
        reader = PyPDF2.PdfReader(f)
        for page in reader.pages:
            page_text = page.extract_text()
            if page_text:
                text += page_text + "\n"
    return text

def clean_text(text: str) -> str:
    # Remove excessive whitespace
    text = re.sub(r'\n{3,}', '\n\n', text)
    text = re.sub(r' {2,}', ' ', text)
    text = text.strip()
    return text

def chunk_text(text: str, chunk_size: int = 500, overlap: int = 100) -> List[Dict]:
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=overlap,
        separators=["\n\n", "\n", ". ", " ", ""]
    )
    chunks = splitter.split_text(text)

    return [
        {
            "chunk_id": i,
            "text": chunk.strip(),
            "length": len(chunk)
        }
        for i, chunk in enumerate(chunks)
        if len(chunk.strip()) > 50   # skip very short chunks
    ]

def process_pdf(file_path: str) -> List[Dict]:
    raw_text = extract_text_from_pdf(file_path)
    clean    = clean_text(raw_text)
    chunks   = chunk_text(clean)
    return chunks
