from fastapi import FastAPI

app = FastAPI(title="Signalbox")


@app.get("/health")
def health():
    return {"status": "ok"}