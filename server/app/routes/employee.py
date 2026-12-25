import re

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.routes.auth import hash_password, jwt_required
from app.database import get_db
from app.models import Employee, JobOrder

employee_router = APIRouter(prefix="/employees", tags=["Employees"])


class EmployeeSave(BaseModel):
    emp_name: str
    mobile: str
    employee_type: str
    username: str
    password: str = ""  # blank on edit keeps the current password


def employee_data(emp: Employee):
    return {
        "id": emp.id,
        "emp_name": emp.emp_name,
        "mobile": emp.mobile,
        "employee_type": emp.employee_type,
        "username": emp.username,
    }


def find_employee(employee_id: int, db: Session):
    emp = db.get(Employee, employee_id)
    if not emp:
        raise HTTPException(404, "Employee not found")
    return emp


def check_duplicates(emp_id, name: str, mobile: str, username: str, db: Session):
    checks = [
        (func.lower(func.trim(Employee.emp_name)) == name.lower(), "Employee name already exists"),
        (Employee.mobile == mobile, "Mobile number already exists"),
        (func.lower(Employee.username) == username.lower(), "Username already exists"),
    ]
    for condition, message in checks:
        # emp_id is None on create, so no record is excluded
        if db.query(Employee).filter(condition, Employee.id != emp_id).first():
            raise HTTPException(400, message)


def save_employee(emp: Employee, data: EmployeeSave, db: Session):
    name = data.emp_name.strip()
    mobile = data.mobile.strip()
    username = data.username.strip()

    if not name or len(name) > 100:
        raise HTTPException(400, "Employee name must be 1 to 100 characters")
    if not re.fullmatch(r"[0-9]{10}", mobile):
        raise HTTPException(400, "Enter a valid 10-digit mobile number")
    if data.employee_type not in ("Office", "Field"):
        raise HTTPException(400, "Employee type must be Office or Field")
    if not re.fullmatch(r"[A-Za-z0-9._-]{3,50}", username):
        raise HTTPException(400, "Username: 3 to 50 letters, numbers, dot, underscore or hyphen")
    if emp.id is None and not data.password:
        raise HTTPException(400, "Password is required")

    check_duplicates(emp.id, name, mobile, username, db)

    if data.password:  # blank on edit keeps the current password
        emp.password_hash = hash_password(data.password)

    emp.emp_name = name
    emp.mobile = mobile
    emp.employee_type = data.employee_type
    emp.username = username
    db.add(emp)
    db.commit()
    db.refresh(emp)
    return employee_data(emp)


@employee_router.get("/")
@jwt_required("admin")
def list_employees(db: Session = Depends(get_db)):
    return [employee_data(emp) for emp in db.query(Employee).all()]


@employee_router.post("/", status_code=201)
@jwt_required("admin")
def create_employee(data: EmployeeSave, db: Session = Depends(get_db)):
    return save_employee(Employee(role="employee"), data, db)


@employee_router.put("/{employee_id}")
@jwt_required("admin")
def update_employee(employee_id: int, data: EmployeeSave, db: Session = Depends(get_db)):
    return save_employee(find_employee(employee_id, db), data, db)


@employee_router.delete("/{employee_id}")
@jwt_required("admin")
def delete_employee(employee_id: int, db: Session = Depends(get_db)):
    emp = find_employee(employee_id, db)
    if (emp.role or "").lower() == "admin":
        raise HTTPException(400, "The admin account cannot be deleted")
    if db.query(JobOrder).filter(JobOrder.recce_employee_id == emp.id).first():
        raise HTTPException(400, "This employee has assigned jobs and cannot be deleted")
    db.delete(emp)
    db.commit()
    return {"message": "Record deleted successfully"}