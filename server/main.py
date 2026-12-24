
import uvicorn
from app import create_app
from app.database import engine, Base
from app import models
from contextlib import asynccontextmanager

# @asynccontextmanager
# async def lifespan(app: FastAPI):
#     Base.metadata.create_all(bind=engine)
#     yield



app = create_app()

@app.on_event("startup")
def create_tables():
    Base.metadata.create_all(bind=engine)


if __name__ == "__main__":
    uvicorn.run(
        app,
        host="127.0.0.1",
        port=8000,
        reload=False
    )
