from datetime import datetime, timezone  # dates and times
from pathlib import Path  # file locations

from fastapi import FastAPI, HTTPException  # web framework + error responses
from fastapi.responses import FileResponse  # send a file back
from fastapi.staticfiles import StaticFiles  # serve a folder of files
from pydantic import AwareDatetime, BaseModel  # data checking

app = FastAPI(title="Signalbox")  # create the app

STATIC = Path(__file__).parent / "static"  # the web page's files, next to main.py
app.mount("/static", StaticFiles(directory=STATIC), name="static")


class Freeze(BaseModel):  # what a freeze rule must look like
    start: AwareDatetime  # when the freeze starts (must include a timezone)
    end: AwareDatetime  # when the freeze ends
    reason: str  # why we're freezing


freezes: list[Freeze] = []  # stored in memory (wiped on restart)


@app.get("/", include_in_schema=False)  # the web page (hidden from /docs)
def home():
    return FileResponse(STATIC / "index.html")


@app.get("/health")
def health():
    return {"status": "ok"}  # "I'm alive"


@app.post("/freezes", status_code=201)  # 201 = created
def add_freeze(freeze: Freeze):
    if freeze.end <= freeze.start:  # block backwards dates
        raise HTTPException(status_code=400, detail="end must be after start")
    freezes.append(freeze)  # save the rule
    return freeze


@app.get("/freezes")
def list_freezes():
    return freezes  # show all rules


@app.get("/can-i-deploy")
def can_i_deploy():
    now = datetime.now(timezone.utc)  # current time in UTC

    # Rule 1: inside a freeze window? -> STOP
    for freeze in freezes:
        if freeze.start <= now <= freeze.end:
            return {
                "allowed": False,
                "signal": "STOP",
                "reason": f"Deploy freeze: {freeze.reason}",
            }

    # Rule 2: Friday (4) after 3pm UTC? -> STOP
    if now.weekday() == 4 and now.hour >= 15:
        return {
            "allowed": False,
            "signal": "STOP",
            "reason": "No deploys after 3pm on Fridays",
        }

    # No rules blocking -> CLEAR
    return {
        "allowed": True,
        "signal": "CLEAR",
        "reason": "No rules blocking deploys",
    }
