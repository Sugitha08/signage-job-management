
from pydantic import BaseModel
from typing import Optional


class ClientCreate(BaseModel):
    company_name: str
    contact_person: Optional[str] = None
    mobile_num: Optional[str] = None


class ClientUpdate(BaseModel):
    company_name: Optional[str] = None
    contact_person: Optional[str] = None
    mobile_num: Optional[str] = None


class ClientResponse(BaseModel):
    id: int
    company_name: str
    contact_person: Optional[str] = None
    mobile_num: Optional[str] = None

    model_config = {"from_attributes": True}
