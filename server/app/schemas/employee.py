from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class EmployeeBase(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    emp_name: str = Field(min_length=1, max_length=100)
    mobile: str = Field(pattern=r"^\d{10}$")
    employee_type: Literal["Office", "Field"]


class EmployeeCreate(EmployeeBase):
    # Every new record is saved with role "employee"
    role: Literal["employee"] = "employee"


class EmployeeUpdate(EmployeeBase):
    # No role here, so an update never changes it
    pass


class EmployeeResponse(EmployeeBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    role: str