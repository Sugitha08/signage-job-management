# Signage Job Manager
 
Manage job orders for name boards and banners, from recce to installation.

## How to run
 
Keep two terminals open: one for the backend and one for the frontend.

### Terminal 1: Backend

    cd server
    python -m venv .venv
    source .venv/bin/activate          # Windows: .venv\Scripts\activate
    pip install -r requirements.txt
    uvicorn main:app --reload --port 8000
    
- API: http://localhost:8000
- API docs: http://localhost:8000/docs

### Terminal 2: Frontend

    cd client
    npm install
    npm run dev

- UI: http://localhost:3000         # Use `localhost`, not `127.0.0.1`, or the login cookie will not be sent.

### Terminal 3: Create the default admin login

Open a **new terminal** in the project root and run:

```bash
cd server
source .venv/bin/activate          # Windows: .venv\Scripts\activate
python create_sample.py            # Creates the default admin login
```

## Default admin login
 
Created by `create_sample.py`:
 
| Username | Password |
|---|---|
| `admin` | `Admin@123` |
 
Change this password before real use.

## User guide
 
The app opens on the **Login** page. There are two types of user: **Admin** and **Employee**.

### 1. Admin

Sample Login Cerential for Admin

    **Username:** admin

    **Password:** Admin@123
 
**Step 1: Set up the masters** (**Masters** tab)
 
You can create, update and delete:
 
- **Clients**
- **Products** (board types)
- **Employees**, with a username and password for login. Choose the type **Field** for employees who do recce.
 
The password needs at least 5 characters, with one uppercase letter, one lowercase letter and one number.
 
Do not delete a client or product that is already used in a job.
 
**Step 2: Create a job order** (**New job** tab)
 
Before you start, you need **at least one client, one product and one Field employee**.
 
1. Select a client. The outlet section then appears.
2. Enter the shop name and city.
3. Add the products and quantities.
4. Select the services for the outlet: Recce, Printing, Installation.
5. Use **+ Add Outlet** for more outlets.
6. If any outlet needs a recce, select a Field employee.
7. Click **Create job order**.
 
**Step 3: Track the job** (**Jobs** tab)
 
1. View all jobs. You can search and filter by status.
2. Click a **job number** to open the job.
3. For each outlet:
   - **Recce:** enter it yourself with **Enter recce**, or wait for the employee. After it is submitted, approve it.
   - **Printing:** approve when printing is done.
   - **Installation:** approve when installation is done. The outlet is then complete.
 
Only the services selected for an outlet appear as stages. The job is **Completed** when all its outlets are complete.
 
### 2. Employee
 
The admin creates employee accounts in **Masters → Employee**.
 
1. Log in with the username and password given by the admin.
2. **My jobs** shows only the jobs assigned to you.
3. Click a job number to open it.
4. Click **Enter recce** for an outlet.
5. For each item, enter the width and height (inches), the rate per sq.ft, and add a photo (JPG, PNG or WEBP, up to 8 MB).
6. **Submit recce** when finished. A submitted recce cannot be edited.
7. Wait for the admin's approval. You can see the stage updates but cannot change them.
 
## Logout
 
Click the **profile icon** at the top right, then **Logout**.
 
## Access control
 
| Action | Admin | Employee |
|---|---|---|
| Masters (clients, products, employees) | Yes | No |
| Create job order | Yes | No |
| View jobs | All | Assigned only |
| Enter recce | Yes | Assigned only |
| Approve stages | Yes | No |