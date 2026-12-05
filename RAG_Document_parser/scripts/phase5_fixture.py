"""Synthetic browser fixtures. The real API uses a deterministic, offline provider."""

import json
import os
import re
import sys
import time
from pathlib import Path

import uvicorn
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas


def fixture_pdf(path, text):
    pdf = canvas.Canvas(str(path), pagesize=letter, invariant=1)
    for heading, body in (("Harbor operations", "Normal access is through the east entrance."), ("Emergency reopening", text)):
        pdf.setFont("Helvetica-Bold", 20)
        pdf.drawString(54, 710, heading)
        pdf.setFont("Helvetica", 13)
        pdf.drawString(54, 665, body)
        pdf.showPage()
    pdf.save()


def generate(provider, model, key, prompt, stream):
    if prompt.startswith("Rewrite the final question"):
        question = json.loads(prompt.splitlines()[-1])["question"]
        yield "Who reopened the harbor gate?" if "Who did it" in question else question
        return
    question = re.search(r"(?m)^Question: (.*)$", prompt).group(1)
    cited = next((number for number, body in re.findall(r"(?m)^\[(\d+)\] .*\n([^\n]+)", prompt) if "Tuesday" in body and "Mira" in body), None)
    if "long" in question.lower():
        answer = "\n\n".join(["This passage describes the harbor reopening and ordinary safe access."] * 40)
    elif "mars" in question.lower() or cited is None:
        answer = "I don't know based on the provided context."
    elif "Who" in question:
        answer = f"**Mira Solano** reopened the harbor gate [{cited}]."
    else:
        answer = f"The harbor gate reopened on **Tuesday** [{cited}]."
    for start in range(0, len(answer), 12 if len(answer) < 200 else 100):
        if stream:
            time.sleep(0.055)
        yield answer[start:start + (12 if len(answer) < 200 else 100)]


def main():
    target = Path(sys.argv[1])
    target.mkdir(parents=True, exist_ok=True)
    fixture_pdf(target / "harbor.pdf", "Mira Solano reopened the harbor gate on Tuesday.")
    fixture_pdf(target / "replacement.pdf", "The harbor gate remained closed on Tuesday.")
    blank = canvas.Canvas(str(target / "scan.pdf"))
    blank.showPage()
    blank.save()
    os.environ.update({
        "RAG_CHROMA_DIR": str(target / "chroma"), "RAG_UPLOAD_DIR": str(target / "uploads"),
        "LLM_PROVIDER": "openai", "OPENAI_API_KEY": "phase5-offline-fixture", "LLM_FALLBACK_PROVIDER": "",
        "RAG_MAX_UPLOAD_BYTES": "32768", "RAG_QUERY_RATE_LIMIT": "40", "LLM_CACHE_SIZE": "0",
    })
    from app.services import llm

    llm._request_tokens = generate
    uvicorn.run("main:app", host="127.0.0.1", port=18791)


if __name__ == "__main__":
    main()
