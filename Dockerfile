# Runs chowk in a container. Build and run with `docker compose up --build`.
# Not tested by the author: no Docker daemon was available when this was written.
FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1

WORKDIR /app

# The CPU build of PyTorch avoids several GB of GPU libraries chowk does not use.
RUN pip install torch --index-url https://download.pytorch.org/whl/cpu
COPY requirements.txt .
RUN pip install -r requirements.txt

COPY . .
RUN useradd --create-home chowk && mkdir -p /app/runs && chown -R chowk /app
USER chowk

EXPOSE 8765
# Listens on all addresses inside the container only. compose.yaml publishes it to this
# computer's own address, so nobody else on your network can reach it.
CMD ["python", "-m", "chowk", "--host", "0.0.0.0", "--port", "8765", "--runs", "/app/runs"]
