
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes import router


def create_app() -> FastAPI:
    app = FastAPI(
        title="Signage Job Management",
        description="Signage Job Management System API",
    )

    # Register API routers
    app.include_router(router, prefix="/api", tags=["routers"])

    return app

