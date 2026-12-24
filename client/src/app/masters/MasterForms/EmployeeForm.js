import useFormikHook from "@/app/core-components/CustomHook";
import * as Yup from "yup";
import { InputField } from "@/app/core-components/CoreElements";
import Main_Api from "@/app/Auth_Interceptor/MainApi";
import { useEffect, useState } from "react";

const empType_Opt = ["Office", "Field"]

function EmployeeForm() {
    const [employeeList, setEmployeeList] = useState([])
    const [editingId, setEditingId] = useState(null)
    const [busyId, setBusyId] = useState(null)
    const [apiError, setApiError] = useState("")

    const getEmployees = async () => {
        try {
            const response = await Main_Api.get("employees/")
            setEmployeeList(response.data)
        } catch (error) {
            console.error("Error loading employees:", error)
            setApiError("Could not load employees.")
        }
    }

    useEffect(() => {
        getEmployees()
    }, [])

    // Field names match the database columns
    const initialValues = {
        emp_name: "",
        employee_type: "",
        mobile: ""
    }
    const validation = Yup.object().shape({
        emp_name: Yup.string()
            .trim()
            .required("*This field is required")
            .max(100, "*Maximum 100 characters"),
        employee_type: Yup.string().required("*This field is required"),
        mobile: Yup.string()
            .required("*Mobile number is required")
            .matches(/^\d{10}$/, "*Enter a valid 10-digit mobile number")
    });

    const formik = useFormikHook({
        initialValues: initialValues,
        validationSchema: validation,
        onSubmit: (values, { resetForm }) => {
            return handleSubmit({ values, resetForm });
        },
    });

    const handleSubmit = async ({ values, resetForm }) => {
        setApiError("")
        const payload = { ...values, emp_name: values.emp_name.trim() }
        try {
            if (editingId !== null) {
                const response = await Main_Api.put(`employees/${editingId}`, payload)
                setEmployeeList((prev) =>
                    prev.map((item) => (item.id === editingId ? response.data : item))
                )
                setEditingId(null)
            } else {
                const response = await Main_Api.post("employees/", payload)
                setEmployeeList((prev) => [...prev, response.data])
            }
            resetForm()
        } catch (error) {
            console.error("Error saving employee:", error)
            setApiError("Could not save the employee.")
        }
    }

    const handleEdit = (employee) => {
        setApiError("")
        setEditingId(employee.id)
        formik.setTouched({}, false)
        formik.setValues({
            emp_name: employee.emp_name ?? "",
            employee_type: employee.employee_type ?? "",
            mobile: employee.mobile ?? ""
        })
    }

    const handleCancel = () => {
        setEditingId(null)
        formik.resetForm()
    }

    const handleDelete = async (employee) => {
        if (!window.confirm(`Delete "${employee.emp_name}"?`)) return
        setApiError("")
        setBusyId(employee.id)
        try {
            await Main_Api.delete(`employees/${employee.id}`)
            setEmployeeList((prev) => prev.filter((item) => item.id !== employee.id))
            if (employee.id === editingId) handleCancel()
        } catch (error) {
            console.error("Error deleting employee:", error)
            setApiError("Could not delete the employee.")
        } finally {
            setBusyId(null)
        }
    }

    return (
        <>
            <form className="card row" onSubmit={formik.handleSubmit}>
                <InputField label="Employee Name" error={
                    formik.touched.emp_name &&
                    formik.errors.emp_name
                }>
                    <input
                        name="emp_name"
                        maxLength={100}
                        value={formik.values.emp_name}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        className={
                            formik.touched.emp_name &&
                                formik.errors.emp_name
                                ? "input-error"
                                : ""
                        }
                    />
                </InputField>
                <InputField label="Mobile Number" error={
                    formik.touched.mobile &&
                    formik.errors.mobile
                }>
                    <input
                        name="mobile"
                        maxLength={10}
                        value={formik.values.mobile}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        className={
                            formik.touched.mobile &&
                                formik.errors.mobile
                                ? "input-error"
                                : ""
                        }
                    />
                </InputField>
                <InputField label="Employment Type" error={
                    formik.touched.employee_type &&
                    formik.errors.employee_type
                }>
                    <select
                        name="employee_type"
                        value={formik.values.employee_type}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        className={
                            formik.touched.employee_type &&
                                formik.errors.employee_type
                                ? "input-error"
                                : ""
                        }
                    >
                        <option value="">Select type</option>
                        {empType_Opt.map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                </InputField>

                <button type="submit" disabled={formik.isSubmitting}>
                    {editingId !== null ? "Update" : "Add"}
                </button>
                {editingId !== null && (
                    <button type="button" className="secondary" onClick={handleCancel}>
                        Cancel
                    </button>
                )}
            </form>
            {apiError && <p className="muted" role="alert">{apiError}</p>}
            <div className="card scroll">
                <table>
                    <thead><tr><th>Employee Name</th><th>Mobile Number</th><th>Employee Type</th><th /></tr></thead>
                    <tbody>
                        {employeeList.map((employee) => (
                            <tr key={employee.id}>
                                <td>{employee.emp_name}</td>
                                <td>{employee.mobile}</td>
                                <td>{employee.employee_type}</td>
                                <td className="num">
                                    <button type="button" className="secondary" disabled={busyId === employee.id} onClick={() => handleEdit(employee)}>Edit</button>{" "}
                                    <button type="button" className="secondary" disabled={busyId === employee.id} onClick={() => handleDelete(employee)}>Delete</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {employeeList.length === 0 && <p className="muted">Nothing added yet.</p>}
            </div>
        </>
    )
}


export default EmployeeForm