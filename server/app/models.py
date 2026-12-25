from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    Boolean,
    ForeignKey,
    DateTime,
    Text
)
from sqlalchemy.orm import relationship
from datetime import datetime

from app.database import Base


class Client(Base):
    __tablename__ = "clients"

    id = Column(Integer, primary_key=True, index=True)
    company_name = Column(String(150), nullable=False)
    contact_person = Column(String(100))
    mobile_num = Column(String(15))

    job_orders = relationship(
        "JobOrder",
        back_populates="client"
    )


class Board(Base):
    __tablename__ = "boards"

    id = Column(Integer, primary_key=True, index=True)
    board_type = Column(String(100), nullable=False)

    product_items = relationship(
        "ProductItem",
        back_populates="board"
    )


class Employee(Base):
    __tablename__ = "employees"

    id = Column(Integer, primary_key=True, index=True)
    emp_name = Column(String(100), nullable=False)
    mobile = Column(String(15))
    employee_type = Column(String(50))
    role = Column(String(50))
    username = Column(String(50), unique=True, index=True, nullable=True)
    password_hash = Column(String(100), nullable=True)


class JobOrder(Base):
    __tablename__ = "job_orders"

    id = Column(Integer, primary_key=True, index=True)

    client_id = Column(
        Integer,
        ForeignKey("clients.id"),
        nullable=False
    )

    year = Column(Integer)
    production_details = Column(Text)

    recce_employee_id = Column(
            Integer,
            ForeignKey("employees.id"),
            nullable=True
        )

    status = Column(String(50), default="Pending")
    created_at = Column(DateTime, default=datetime.utcnow)

    client = relationship(
        "Client",
        back_populates="job_orders"
    )

    outlets = relationship(
        "Outlet",
        back_populates="job_order",
        cascade="all, delete-orphan"
    )


class Outlet(Base):
    __tablename__ = "outlets"

    id = Column(Integer, primary_key=True, index=True)

    shop_name = Column(String(150), nullable=False)
    city = Column(String(100))

    job_id = Column(
        Integer,
        ForeignKey("job_orders.id"),
        nullable=False
    )

    recce = Column(Boolean, default=False, nullable=False)
    printing = Column(Boolean, default=False, nullable=False)
    installation = Column(Boolean, default=False, nullable=False)
    stage = Column(String(20), nullable=True) 
    recce_submitted = Column(Boolean, default=False, nullable=False)

    job_order = relationship(
        "JobOrder",
        back_populates="outlets"
    )

    product_items = relationship(
        "ProductItem",
        back_populates="outlet",
        cascade="all, delete-orphan"
    )


class ProductItem(Base):
    __tablename__ = "product_items"

    id = Column(Integer, primary_key=True, index=True)

    product_id = Column(
        Integer,
        ForeignKey("boards.id"),
        nullable=False
    )

    outlet_id = Column(
        Integer,
        ForeignKey("outlets.id"),
        nullable=False
    )

    quantity = Column(Integer, default=1, nullable=False)

    width = Column(Float)
    height = Column(Float)
    rate = Column(Float)

    photo_url = Column(String(255), nullable=True)

    board = relationship(
        "Board",
        back_populates="product_items"
    )

    outlet = relationship(
        "Outlet",
        back_populates="product_items"
    )