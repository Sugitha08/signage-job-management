import os
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from dotenv import load_dotenv
from fastapi import APIRouter, Cookie, Depends, HTTPException, Response
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Employee

load_dotenv()
SECRET_KEY = "6faf59e72b367d3f1879b525d58c9db1c0a56df58d7a1b38bb27028e468ccbab"

auth_router = APIRouter(prefix="/auth", tags=["Auth"])


@dataclass
class CurrentUser:
    role: str
    employee_id: int


class LoginData(BaseModel):
    username: str
    password: str


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def get_role(emp: Employee) -> str:
    return "admin" if (emp.role or "").strip().lower() == "admin" else "employee"


def create_token(employee_id: int) -> str:
    payload = {
        "sub": str(employee_id),
        "exp": datetime.now(timezone.utc) + timedelta(hours=10),
    }
    return jwt.encode(payload, SECRET_KEY, algorithm="HS256")


@auth_router.post("/login")
def login(data: LoginData, response: Response, db: Session = Depends(get_db)):
    emp = db.query(Employee).filter(Employee.username == data.username.strip()).first()
    password = data.password.encode()

    if not (emp and emp.password_hash and len(password) <= 72
            and bcrypt.checkpw(password, emp.password_hash.encode())):
        raise HTTPException(401, "Wrong username or password")

    response.set_cookie(
        "token",
        create_token(emp.id),
        max_age=10 * 60 * 60,
        httponly=True,
        samesite="lax",
        secure=False,  # set to True when using HTTPS
    )
    return {"role": get_role(emp), "name": emp.emp_name}


@auth_router.post("/logout")
def logout(response: Response):
    response.delete_cookie("token")
    return {"message": "Logged out"}


def get_current_user(token: str | None = Cookie(None), db: Session = Depends(get_db)):
    if not token:
        raise HTTPException(401, "Please log in")
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=["HS256"])
    except jwt.InvalidTokenError:
        raise HTTPException(401, "Session expired, please log in again")

    emp = db.get(Employee, int(payload["sub"]))
    if not emp:
        raise HTTPException(401, "Account not valid")
    return CurrentUser(get_role(emp), emp.id)


import inspect
from functools import wraps


def jwt_required(*roles):
    """@jwt_required("admin") for admin only, @jwt_required() for any logged-in user."""
    allowed = roles or ("admin", "employee")

    def decorator(func):
        signature = inspect.signature(func)
        wants_user = "user" in signature.parameters

        @wraps(func)
        def wrapper(*args, **kwargs):
            user = kwargs["user"] if wants_user else kwargs.pop("user")
            if user.role not in allowed:
                raise HTTPException(403, "You do not have access")
            return func(*args, **kwargs)

        # tell FastAPI to read the token and pass in "user"
        params = [p for p in signature.parameters.values() if p.name != "user"]
        params.append(inspect.Parameter(
            "user",
            inspect.Parameter.KEYWORD_ONLY,
            default=Depends(get_current_user),
            annotation=CurrentUser,
        ))
        wrapper.__signature__ = signature.replace(parameters=params)
        return wrapper

    return decorator


def check_job_access(job, user: CurrentUser):
    """Employees can open only the jobs assigned to them."""
    if user.role != "admin" and job.recce_employee_id != user.employee_id:
        raise HTTPException(404, "Record not found")
