# Use Bookworm (Debian 12) which has modern font packages
FROM python:3.11-bookworm

ENV PYTHONDONTWRITEBYTECODE 1
ENV PYTHONUNBUFFERED 1

# Install OS dependencies AND Urdu Fonts
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       build-essential \
       libffi-dev \
       libjpeg-dev \
       zlib1g-dev \
       curl \
       # --- CRITICAL: Install Google Noto Fonts for Urdu/Arabic ---
       fonts-noto-core \
       fonts-noto-extra \
       # -----------------------------------------------------------
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# Install Poetry
ENV POETRY_VERSION=1.8.3
RUN pip install "poetry==$POETRY_VERSION"

WORKDIR /app

# Copy dependency files
COPY backend/pyproject.toml poetry.lock* ./

# Install Python dependencies
RUN poetry config virtualenvs.create false && \
    poetry install --only main --no-interaction --no-ansi

# Install Playwright Browsers (Chromium only)
RUN playwright install --with-deps chromium

# Copy application code
COPY ./backend /app
COPY ./data /app/data

# Fix line endings
RUN sed -i 's/\r$//' /app/run_dev.sh
RUN sed -i 's/\r$//' /app/run_prod.sh
RUN mkdir -p /app/db_data /app/data/generated_papers

# Expose port
EXPOSE 8000

# Set path
ENV PYTHONPATH=/app
CMD ["/app/run_prod.sh"]