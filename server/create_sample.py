from app.database import SessionLocal
from app.models import Employee
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def create_default_admin():
    db = SessionLocal()

    try:
        # Check if admin already exists
        existing_admin = db.query(Employee).filter(
            Employee.role == "admin"
        ).first()

        if existing_admin:
            print("Admin already exists!")
            return

        # Create default admin
        admin = Employee(
            emp_name="Administrator",
            mobile="9999999999",
            employee_type="Admin",
            role="admin",
            username="admin",
            password_hash=pwd_context.hash("Admin@123")
        )

        db.add(admin)
        db.commit()

        print("Default admin created successfully!")

    except Exception as e:
        db.rollback()
        print(f"Error creating admin: {e}")

    finally:
        db.close()


if __name__ == "__main__":
    create_default_admin()