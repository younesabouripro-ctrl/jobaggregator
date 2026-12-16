FROM python:3.14.3-slim AS base
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && \
    python -m spacy download fr_core_news_sm

FROM base AS test
COPY TEST/ ./TEST/
COPY TrouverMP.py TokenPhrase.py Similarité.py RequeteApi.py ./
RUN PYTHONPATH=. pytest TEST/

FROM base AS final
COPY Model-Mini/ ./Model-Mini/
COPY Similarité.py TokenPhrase.py TrouverMP.py RequeteApi.py Microservice.py ./
EXPOSE 8000
CMD ["fastapi", "run", "Microservice.py", "--host", "0.0.0.0", "--port", "8000"]