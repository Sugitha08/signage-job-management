
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from typing import Type
from datetime import datetime

from app.models import Client, Board, Employee, JobOrder, Outlet, ProductItem
from app.schemas.client import (
    ClientCreate,
    ClientUpdate,
    ClientResponse
)
from app.schemas.board import (
    BoardCreate,
    BoardUpdate,
    BoardResponse,
)
from app.schemas.employee import (
    EmployeeCreate,
    EmployeeUpdate,
    EmployeeResponse,
)
from app.schemas.joborder import JobOrderCreate
import re
from sqlalchemy import or_
from sqlalchemy.orm import joinedload, selectinload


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


client_router  = create_crud_router(
    model=Client,
    schema_create=ClientCreate,
    schema_update=ClientUpdate,
    schema_response=ClientResponse,
    prefix="/clients",
    tag="Clients"
)

board_router  = create_crud_router(
    model=Board,
    schema_create=BoardCreate,
    schema_update=BoardUpdate,
    schema_response=BoardResponse,
    prefix="/boards",
    tag="Boards",
)


employee_router = create_crud_router(
    model=Employee,
    schema_create=EmployeeCreate,
    schema_update=EmployeeUpdate,
    schema_response=EmployeeResponse,
    prefix="/employees",
    tag="Employees"
)



# -------------------- JOBORDER ------------------
job_order_router = APIRouter(prefix="/job-orders", tags=["Job Orders"])


@job_order_router.post("/", status_code=201)
def create_job_order(data: JobOrderCreate, db: Session = Depends(get_db)):
    if not db.get(Client, data.client_id):
        raise HTTPException(404, "Client not found")

    if data.recce_employee_id is not None:
        if not db.get(Employee, data.recce_employee_id):
            raise HTTPException(404, "Employee not found")

    board_ids = {item.product_id for outlet in data.outlets for item in outlet.items}
    found_ids = {
        row.id for row in db.query(Board.id).filter(Board.id.in_(board_ids))
    }
    missing = board_ids - found_ids
    if missing:
        raise HTTPException(404, f"Board type not found: {sorted(missing)}")

    now = datetime.utcnow()

    job = JobOrder(
        client_id=data.client_id,
        year=now.year,
        created_at=now,
        recce=data.recce,
        printing=data.printing,
        installation=data.installation,
        recce_employee_id=data.recce_employee_id if data.recce else None,
        outlets=[
            Outlet(
                shop_name=outlet.shop_name,
                city=outlet.city,
                product_items=[
                    ProductItem(product_id=item.product_id, quantity=item.quantity)
                    for item in outlet.items
                ],
            )
            for outlet in data.outlets
        ],
    )

    db.add(job)
    db.commit()
    db.refresh(job)

    return {
        "id": job.id,
        "job_no": f"JOB-{now.year}-{now.month:02d}-{job.id:04d}",
        "status": job.status,
    }   


@job_order_router.get("/")
def get_job_orders(
    search: str = "",
    status: str = "",
    page: int = 1,
    db: Session = Depends(get_db)
):
    page_size = 10
    page = max(page, 1)
    query = db.query(JobOrder).join(JobOrder.client)

    search = search.strip()
    if search:
        conditions = [Client.company_name.ilike(f"%{search}%")]
        # Matches "JOB-2026-12-0007", "0007" or "7"
        match = re.fullmatch(r"(?:JOB-\d{4}-\d{2}-)?(\d{1,9})", search, re.IGNORECASE)
        if match:
            conditions.append(JobOrder.id == int(match.group(1)))
        query = query.filter(or_(*conditions))

    if status:
        query = query.filter(JobOrder.status == status)

    total = query.count()
    jobs = (
        query.options(
            joinedload(JobOrder.client),
            selectinload(JobOrder.outlets).selectinload(Outlet.product_items),
        )
        .order_by(JobOrder.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    items = []
    for job in jobs:
        products = [p for outlet in job.outlets for p in outlet.product_items]
        total_sqft = sum((p.width or 0) * (p.height or 0) * p.quantity for p in products)
        total_amount = sum(
            (p.width or 0) * (p.height or 0) * p.quantity * (p.rate or 0)
            for p in products
        )
        outlets_done = sum(
            1 for outlet in job.outlets
            if outlet.product_items
            and all(p.width and p.height for p in outlet.product_items)
        )
        items.append({
            "id": job.id,
            "job_no": f"JOB-{job.created_at.year}-{job.created_at.month:02d}-{job.id:04d}",
            "client": job.client.company_name,
            "created_at": job.created_at.isoformat() + "Z",
            "status": job.status,
            "outlets_done": outlets_done,
            "outlet_count": len(job.outlets),
            "total_sqft": total_sqft,
            "total_amount": total_amount,
        })

    return {
        "items": items,
        "total": total,
        "pages": (total + page_size - 1) // page_size,
    }