# signalbox-ecs

Signalbox answers one question: is it safe to deploy right now?

![The Signalbox page showing a clear signal](docs/dashboard.png)

## Run it

```bash
cd app
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Then open http://localhost:8000. The API docs are at http://localhost:8000/docs.
