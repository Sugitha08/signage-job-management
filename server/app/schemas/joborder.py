from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field, model_validator


class ItemCreate(BaseModel):
    product_id: int
    quantity: int = Field(ge=1)


class OutletCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    recce: bool = False
    printing: bool = False
    installation: bool = False
    shop_name: str = Field(min_length=1, max_length=150)
    city: str = Field(min_length=1, max_length=100)
    items: List[ItemCreate] = Field(min_length=1)
    @model_validator(mode="after")
    def at_least_one_service(self):
        if not (self.recce or self.printing or self.installation):
            raise ValueError("Select at least one service")
        return self     


class JobOrderCreate(BaseModel):
    client_id: int
    recce_employee_id: Optional[int] = None
    outlets: List[OutletCreate] = Field(min_length=1)