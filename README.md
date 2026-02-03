# Playto Engineering Challenge - Community Feed

This is a prototype of a Community Feed with threaded discussions and a dynamic leaderboard.

## Tech Stack

- **Backend**: Django & Django REST Framework
- **Frontend**: React, Tailwind CSS, Vite
- **Database**: PostgreSQL (Docker) / SQLite (Local)
- **Containerization**: Docker & Docker Compose

## Prerequisites

- Docker and Docker Compose
- Node.js (for local frontend dev)
- Python 3.11 (for local backend dev)

## Running with Docker (Recommended)

1.  Build and start the services:
    ```bash
    docker-compose up --build
    ```
    This will start:
    - Backend at http://localhost:8000
    - Frontend at http://localhost:5173

2.  The database will be initialized automatically.

3.  **Populate Initial Data**:
    To populate the database with users, posts, and comments for testing:
    ```bash
    docker-compose exec backend python populate_data.py
    ```

4.  Access the application at http://localhost:5173.
    - Login with **user1** / **password** (or any user from user1 to user10).

## Running Locally

### Backend

1.  Navigate to `backend` directory.
2.  Create virtual environment and activate it:
    ```bash
    python -m venv venv
    # Windows
    .\venv\Scripts\activate
    # Unix
    source venv/bin/activate
    ```
3.  Install requirements:
    ```bash
    pip install -r requirements.txt
    ```
4.  Run migrations:
    ```bash
    python manage.py migrate
    ```
5.  Populate data:
    ```bash
    python populate_data.py
    ```
6.  Run server:
    ```bash
    python manage.py runserver
    ```

### Frontend

1.  Navigate to `frontend` directory.
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Run dev server:
    ```bash
    npm run dev
    ```

## Testing

Run backend tests:
```bash
# Docker
docker-compose exec backend python manage.py test feed

# Local
python manage.py test feed
```
