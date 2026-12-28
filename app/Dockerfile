# Start from a small Linux with Python installed
FROM python:3.14-slim

# Work in this folder inside the image
WORKDIR /app

# Packages first, so Docker can reuse this step when only your code changes
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Then your code: main.py and the static folder
COPY . .

# Run as a normal user, not admin
RUN useradd --no-create-home appuser
USER appuser

# Note the port the app uses
EXPOSE 8000

# Start the app
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]