
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes import client_router , board_router , employee_router, job_order_router


def create_app() -> FastAPI:
    app = FastAPI(
        title="Signage Job Management",
        description="Signage Job Management System API",
    )
    
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[
            "http://localhost:3000",
            "http://localhost:3001",
        ],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Register API routers
    app.include_router(client_router)
    app.include_router(board_router)
    app.include_router(employee_router)
    app.include_router(job_order_router)

    return app

