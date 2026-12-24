from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field, model_validator


class ItemCreate(BaseModel):
    product_id: int
    quantity: int = Field(ge=1)


class OutletCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    shop_name: str = Field(min_length=1, max_length=150)
    city: str = Field(min_length=1, max_length=100)
    items: List[ItemCreate] = Field(min_length=1)


class JobOrderCreate(BaseModel):
    client_id: int
    recce: bool = False
    printing: bool = False
    installation: bool = False
    recce_employee_id: Optional[int] = None
    outlets: List[OutletCreate] = Field(min_length=1)

    @model_validator(mode="after")
    def check_services(self):
        if not (self.recce or self.printing or self.installation):
            raise ValueError("Select at least one service")
        if self.recce and self.recce_employee_id is None:
            raise ValueError("Select an employee for recce")
        return self