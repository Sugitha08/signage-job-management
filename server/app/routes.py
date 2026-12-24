
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from typing import Type

from app.models import Client
from app.schemas.client import (
    ClientCreate,
    ClientUpdate,
    ClientResponse
)


def create_crud_router(
    model: Type,
    schema_create: Type,
    schema_update: Type,
    schema_response: Type,
    prefix: str,
    tag: str
):
    router = APIRouter(prefix=prefix, tags=[tag])

    # GET ALL
    @router.get("/")
    def get_all(db: Session = Depends(get_db)):
        return db.query(model).all()

    # GET BY ID
    @router.get("/{item_id}")
    def get_by_id(item_id: int, db: Session = Depends(get_db)):
        item = db.query(model).filter(
            model.id == item_id
        ).first()

        if not item:
            raise HTTPException(404, "Record not found")

        return item

    # CREATE
    @router.post("/")
    def create(data: schema_create, db: Session = Depends(get_db)):
        item = model(**data.model_dump())

        db.add(item)
        db.commit()
        db.refresh(item)

        return item

    # UPDATE
    @router.put("/{item_id}")
    def update(
        item_id: int,
        data: schema_update,
        db: Session = Depends(get_db)
    ):
        item = db.query(model).filter(
            model.id == item_id
        ).first()

        if not item:
            raise HTTPException(404, "Record not found")

        for key, value in data.model_dump(exclude_unset=True).items():
            setattr(item, key, value)

        db.commit()
        db.refresh(item)

        return item

    # DELETE
    @router.delete("/{item_id}")
    def delete(item_id: int, db: Session = Depends(get_db)):
        item = db.query(model).filter(
            model.id == item_id
        ).first()

        if not item:
            raise HTTPException(404, "Record not found")

        db.delete(item)
        db.commit()

        return {"message": "Record deleted successfully"}

    return router


router = create_crud_router(
    model=Client,
    schema_create=ClientCreate,
    schema_update=ClientUpdate,
    schema_response=ClientResponse,
    prefix="/clients",
    tag="Clients"
)