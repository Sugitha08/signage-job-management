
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

from app.schemas.joborder import JobOrderCreate
import re
from sqlalchemy import or_
from sqlalchemy.orm import joinedload, selectinload
from app.routes.auth import CurrentUser, jwt_required, check_job_access
from sqlalchemy.exc import IntegrityError

from sqlalchemy import func


def check_duplicate(db: Session, model, values: dict, unique_fields: dict, item_id=None):
    for field, label in unique_fields.items():
        value = values.get(field)
        if not value:
            continue

        query = db.query(model).filter(
            func.lower(func.trim(getattr(model, field))) == value.lower()
        )
        if item_id is not None:  # ignore the record being edited
            query = query.filter(model.id != item_id)

        if query.first():
            raise HTTPException(409, f"{label} already exists")


def clean(values: dict):
    return {k: v.strip() if isinstance(v, str) else v for k, v in values.items()}


def create_crud_router(
    model: Type,
    schema_create: Type,
    schema_update: Type,
    schema_response: Type,
    prefix: str,
    tag: str,
    unique_fields: dict | None = None,
):
    router = APIRouter(prefix=prefix, tags=[tag])
    unique_fields = unique_fields or {}

    # GET ALL
    @router.get("/")
    @jwt_required("admin")
    def get_all(db: Session = Depends(get_db)):
        return db.query(model).all()

    # GET BY ID
    @router.get("/{item_id}")
    @jwt_required("admin")
    def get_by_id(item_id: int, db: Session = Depends(get_db)):
        item = db.query(model).filter(
            model.id == item_id
        ).first()

        if not item:
            raise HTTPException(404, "Record not found")

        return item

    # CREATE
    @router.post("/")
    @jwt_required("admin")
    def create(data: schema_create, db: Session = Depends(get_db)):
        values = clean(data.model_dump())
        check_duplicate(db, model, values, unique_fields)

        item = model(**values)
        db.add(item)
        db.commit()
        db.refresh(item)
        return item

    # UPDATE
    @router.put("/{item_id}")
    @jwt_required("admin")
    def update(item_id: int, data: schema_update, db: Session = Depends(get_db)):
        item = db.get(model, item_id)
        if not item:
            raise HTTPException(404, "Record not found")

        values = clean(data.model_dump(exclude_unset=True))
        check_duplicate(db, model, values, unique_fields, item_id)

        for key, value in values.items():
            setattr(item, key, value)

        db.commit()
        db.refresh(item)
        return item
    # DELETE
    @router.delete("/{item_id}")
    @jwt_required("admin")
    def delete(item_id: int, db: Session = Depends(get_db)):

        item = db.query(model).filter(
            model.id == item_id
        ).first()

        if not item:
            raise HTTPException(
                status_code=404,
                detail="Record not found."
            )

        try:
            db.delete(item)
            db.commit()

            return {
                "success": True,
                "message": f"{tag[:-1] if tag.endswith('s') else tag} deleted successfully."
            }

        except IntegrityError:
            db.rollback()

            raise HTTPException(
                status_code=409,
                detail={
                    "success": False,
                    "message": f"Cannot delete this {tag.lower()[:-1] if tag.lower().endswith('s') else tag.lower()} because it is associated with existing records."
                }
            )

    return router


client_router  = create_crud_router(
    model=Client,
    schema_create=ClientCreate,
    schema_update=ClientUpdate,
    schema_response=ClientResponse,
    prefix="/clients",
    tag="Clients",
    unique_fields={"company_name": "Client", "mobile_num": "Mobile number"},
)

board_router  = create_crud_router(
    model=Board,
    schema_create=BoardCreate,
    schema_update=BoardUpdate,
    schema_response=BoardResponse,
    prefix="/boards",
    tag="Boards",
    unique_fields={"board_type": "Board type"},
)



# -------------------- JOBORDER ------------------
job_order_router = APIRouter(prefix="/job-orders", tags=["Job Orders"])


@job_order_router.post("/", status_code=201)
@jwt_required("admin")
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

    any_recce = any(outlet.recce for outlet in data.outlets)

    job = JobOrder(
        client_id=data.client_id,
        year=now.year,
        created_at=now,
        recce_employee_id=data.recce_employee_id if any_recce else None,
        outlets=[
            Outlet(
                shop_name=outlet.shop_name,
                city=outlet.city,
                recce=outlet.recce,
                printing=outlet.printing,
                installation=outlet.installation,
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


def format_job_no(job_id, created_at):
    return f"JOB-{created_at.year}-{created_at.month:02d}-{job_id:04d}"


@job_order_router.get("/")
@jwt_required()
def get_job_orders(
    search: str = "",
    status: str = "",
    page: int = 1,
    db: Session = Depends(get_db),
    user: CurrentUser = None,
):
    page_size = 10
    query = db.query(JobOrder).join(JobOrder.client)

    # 1. Role filter: employees get only their assigned jobs
    if user.role != "admin":
        query = query.filter(JobOrder.recce_employee_id == user.employee_id)

    # 2. Search: client name, or any part of the job number
    search = search.strip()
    if search:
        term = search.upper()
        matching_ids = [
            job_id
            for job_id, created_at in db.query(JobOrder.id, JobOrder.created_at)
            if term in format_job_no(job_id, created_at)
        ]
        query = query.filter(
            or_(
                Client.company_name.ilike(f"%{search}%"),
                JobOrder.id.in_(matching_ids),
            )
        )

    if status:
        query = query.filter(JobOrder.status == status)

    # 3. Count after all filters
    total = query.count()
    pages = (total + page_size - 1) // page_size
    page = min(max(page, 1), max(pages, 1))  # keep page within range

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
        total_sqft = 0
        total_amount = 0

        for outlet in job.outlets:
            for p in outlet.product_items:
                area = round((p.width or 0) * (p.height or 0) * p.quantity / 144, 2)
                total_sqft += area
                total_amount += round(area * (p.rate or 0), 2)

        items.append({
            "id": job.id,
            "job_no": format_job_no(job.id, job.created_at),
            "client": job.client.company_name,
            "created_at": job.created_at.isoformat() + "Z",
            "status": job.status,
            "outlets_done": sum(current_stage(o) == "Completed" for o in job.outlets),
            "outlet_count": len(job.outlets),
            "total_sqft": round(total_sqft, 2),
            "total_amount": round(total_amount, 2),
        })

    return {
        "items": items,
        "total": total,
        "page": page,
        "pages": pages,
    }
# ------------------ JOBORDER UPDATE -------------------------

from pydantic import BaseModel

STAGES = [("Recce", "recce"), ("Printing", "printing"), ("Installation", "installation")]
ORDER = ["Recce", "Printing", "Installation", "Completed"]


def outlet_services(outlet):
    return [label for label, field in STAGES if getattr(outlet, field)]


def current_stage(outlet):
    return outlet.stage or next(iter(outlet_services(outlet)), "Completed")


def is_measured(outlet):
    return bool(outlet.product_items) and all(
        p.width and p.height for p in outlet.product_items
    )


def build_job(job_id: int, db: Session):
    job = (
        db.query(JobOrder)
        .options(
            joinedload(JobOrder.client),
            selectinload(JobOrder.outlets).selectinload(Outlet.product_items),
        )
        .filter(JobOrder.id == job_id)
        .first()
    )
    if not job:
        raise HTTPException(404, "Job order not found")

    board_ids = {p.product_id for o in job.outlets for p in o.product_items}
    boards = {b.id: b for b in db.query(Board).filter(Board.id.in_(board_ids))}
    employee = (
        db.get(Employee, job.recce_employee_id) if job.recce_employee_id else None
    )
    job_no = f"JOB-{job.created_at.year}-{job.created_at.month:02d}-{job.id:04d}"

    outlets = []
    for number, outlet in enumerate(sorted(job.outlets, key=lambda o: o.id), 1):
        items = []
        for p in outlet.product_items:
            area = round(
                    ((p.width or 0) * (p.height or 0) * (p.quantity or 0)) / 144,
                    2
                )
            board = boards.get(p.product_id)
            items.append({
                "id": p.id,
                "product": board.board_type if board else "—",
                "qty": p.quantity,
                "width": p.width,
                "height": p.height,
                "rate": p.rate,
                "sqft": area,
                "amount": area * (p.rate or 0),
                "photo_url": getattr(p, "photo_url", None),
            })

        outlets.append({
            "id": outlet.id,
            "sub_no": f"{job_no}-{number:02d}",
            "shop_name": outlet.shop_name,
            "city": outlet.city,
            "services": outlet_services(outlet),
            "stage": current_stage(outlet),
            "recce_submitted": is_measured(outlet),
            "items": items,
            "total_sqft": sum(i["sqft"] for i in items),
            "total_amount": sum(i["amount"] for i in items),
        })

    progress = []
    for label, _ in STAGES:
        matching = [o for o in outlets if label in o["services"]]
        if matching:
            done = sum(ORDER.index(o["stage"]) > ORDER.index(label) for o in matching)
            progress.append({"stage": label, "done": done, "total": len(matching)})

    return {
        "id": job.id,
        "job_no": job_no,
        "status": job.status,
        "created_at": job.created_at.isoformat() + "Z",
        "client": {
            "company_name": job.client.company_name,
            "contact_person": job.client.contact_person,
            "mobile": job.client.mobile_num,
        },
        "recce_employee": {
            "name": employee.emp_name,
            "mobile": employee.mobile,
        } if employee else None,
        "progress": progress,
        "outlets": outlets,
        "outlets_done": sum(o["stage"] == "Completed" for o in outlets),
        "outlet_count": len(outlets),
        "total_sqft": sum(o["total_sqft"] for o in outlets),
        "total_amount": sum(o["total_amount"] for o in outlets),
    }

from sqlalchemy import or_, func

@job_order_router.get("/next-number")
@jwt_required("admin")
def get_next_job_number(db: Session = Depends(get_db)):
    next_id = (db.query(func.max(JobOrder.id)).scalar() or 0) + 1
    now = datetime.utcnow()
    return {"job_no": f"JOB-{now.year}-{now.month:02d}-{next_id:04d}"}

@job_order_router.get("/{job_id}")
@jwt_required()
def get_job_order(job_id: int, db: Session = Depends(get_db), user: CurrentUser = None):
    return build_job(job_id, db)


class StageApproval(BaseModel):
    stage: str


@job_order_router.post("/outlets/{outlet_id}/approve")
@jwt_required("admin")
def approve_stage(outlet_id: int, data: StageApproval, db: Session = Depends(get_db)):
    outlet = db.query(Outlet).filter(Outlet.id == outlet_id).with_for_update().first()
    if not outlet:
        raise HTTPException(404, "Outlet not found")

    stage = current_stage(outlet)
    if stage == "Completed" or data.stage != stage:
        raise HTTPException(409, "This stage has already changed. Please refresh.")
    if stage == "Recce" and not is_measured(outlet):
        raise HTTPException(400, "Submit the recce measurements first")

    outlet.stage = next(
        (s for s in outlet_services(outlet) if ORDER.index(s) > ORDER.index(stage)),
        "Completed",
    )

    job = outlet.job_order
    all_done = all(current_stage(o) == "Completed" for o in job.outlets)
    job.status = "Completed" if all_done else "In Progress"

    db.commit()
    return build_job(job.id, db)




# ------------------ OUTLET -------------------

from pathlib import Path
from uuid import uuid4
from fastapi import File, Form, UploadFile

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)
MAX_PHOTO_BYTES = 8 * 1024 * 1024
PHOTO_TYPES = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}


def item_data(p, board):
    area = round((p.width or 0) * (p.height or 0) * p.quantity / 144, 2)
    return {
        "id": p.id,
        "product": board.board_type if board else "—",
        "qty": p.quantity,
        "width": p.width,
        "height": p.height,
        "rate": p.rate,
        "sqft": area,
        "amount": round(area * (p.rate or 0), 2),
        "photo_url": p.photo_url,
    }


def check_recce_open(outlet):
    if not outlet.recce or current_stage(outlet) != "Recce" or outlet.recce_submitted:
        raise HTTPException(409, "Recce is not open for this outlet")


@job_order_router.get("/outlets/{outlet_id}")
@jwt_required()
def get_outlet(outlet_id: int, db: Session = Depends(get_db)):
    outlet = db.get(Outlet, outlet_id)
    if not outlet:
        raise HTTPException(404, "Outlet not found")

    job = build_job(outlet.job_id, db)
    data = next(o for o in job["outlets"] if o["id"] == outlet_id)
    employee = job["recce_employee"]

    return {
        **data,
        "job_id": job["id"],
        "job_no": job["job_no"],
        "client": job["client"]["company_name"],
        "recce_employee": employee["name"] if employee else "—",
        "has_recce": outlet.recce,
    }


@job_order_router.put("/items/{item_id}/recce")
@jwt_required()
def save_item_recce(
    item_id: int,
    width: float = Form(..., gt=0, le=100000),
    height: float = Form(..., gt=0, le=100000),
    rate: float = Form(..., gt=0, le=100000),
    photo: UploadFile | None = File(None),
    db: Session = Depends(get_db),
    user: CurrentUser = None,
):
    item = db.get(ProductItem, item_id)
    if not item:
        raise HTTPException(404, "Item not found")
    check_job_access(item.outlet.job_order, user)
    check_recce_open(item.outlet)

    old_photo = item.photo_url
    if photo:
        suffix = PHOTO_TYPES.get(photo.content_type)
        if not suffix:
            raise HTTPException(400, "Photo must be JPG, PNG or WEBP")
        content = photo.file.read(MAX_PHOTO_BYTES + 1)
        if len(content) > MAX_PHOTO_BYTES:
            raise HTTPException(400, "Photo must be 8 MB or smaller")
        name = f"{uuid4().hex}{suffix}"
        (UPLOAD_DIR / name).write_bytes(content)
        item.photo_url = f"/uploads/{name}"
    elif not old_photo:
        raise HTTPException(400, "Choose a photo")

    item.width, item.height, item.rate = width, height, rate
    db.commit()

    if photo and old_photo:
        (UPLOAD_DIR / Path(old_photo).name).unlink(missing_ok=True)

    return item_data(item, db.get(Board, item.product_id))


@job_order_router.post("/outlets/{outlet_id}/recce/submit")
@jwt_required()
def submit_recce(outlet_id: int, db: Session = Depends(get_db),user: CurrentUser = None):
    outlet = db.get(Outlet, outlet_id)
    if not outlet:
        raise HTTPException(404, "Outlet not found")
    check_job_access(outlet.job_order, user)
    check_recce_open(outlet)

    if not outlet.product_items or not all(
        p.width and p.height and p.rate and p.photo_url for p in outlet.product_items
    ):
        raise HTTPException(400, "Complete every item before submitting")

    outlet.recce_submitted = True
    db.commit()
    return {"message": "Recce submitted"}