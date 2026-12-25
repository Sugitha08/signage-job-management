"use client"
import useFormikHook from "@/app/core-components/CustomHook";
import * as Yup from "yup";
import { InputField } from "@/app/core-components/CoreElements";
import Main_Api from "@/app/Auth_Interceptor/MainApi";
import { useEffect, useState } from "react";

const empType_Opt = ["Office", "Field"]

const passwordsyntax = /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{5,}$/;
const PASSWORD_MESSAGE =
    "*5+ chars, A-Z, a-z, 0-9."

const initialValues = { emp_name: "", mobile: "", employee_type: "", username: "", password: "" }

const errorText = (error, fallback) => {
    const detail = error.response?.data?.detail
    return typeof detail === "string" ? detail : fallback
}

function EmployeeForm() {
    const [employeeList, setEmployeeList] = useState([])
    const [editingId, setEditingId] = useState(null)
    const [busyId, setBusyId] = useState(null)
    const [apiError, setApiError] = useState("")

    useEffect(() => {
        Main_Api.get("employees/")
            .then((res) => setEmployeeList(res.data))
            .catch((error) => setApiError(errorText(error, "Could not load employees.")))
    }, [])

    const validation = Yup.object().shape({
        emp_name: Yup.string().trim()
            .required("*This field is required")
            .max(100, "*Maximum 100 characters"),
        mobile: Yup.string()
            .required("*Mobile number is required")
            .matches(/^\d{10}$/, "*Enter a valid 10-digit mobile number"),
        employee_type: Yup.string().required("*This field is required"),
        username: Yup.string().trim()
            .required("*This field is required")
            .matches(/^[A-Za-z0-9._-]{3,50}$/, "*3-50 letters, numbers, . _ or -"),
        // required for a new employee, optional when editing
        password: (editingId === null
            ? Yup.string().required("*Password is required")
            : Yup.string()
        )
            .matches(passwordsyntax, { message: PASSWORD_MESSAGE, excludeEmptyString: true })
            .test("max-length", "*Password must be at most 72 characters",
                (value) => new TextEncoder().encode(value || "").length <= 72),
    })

    const formik = useFormikHook({
        initialValues,
        validationSchema: validation,
        onSubmit: (values, { resetForm }) => handleSubmit({ values, resetForm }),
    })

    const handleSubmit = async ({ values, resetForm }) => {
        setApiError("")
        try {
            if (editingId !== null) {
                const response = await Main_Api.put(`employees/${editingId}`, values)
                setEmployeeList((prev) =>
                    prev.map((item) => (item.id === editingId ? response.data : item))
                )
                setEditingId(null)
            } else {
                const response = await Main_Api.post("employees/", values)
                setEmployeeList((prev) => [...prev, response.data])
            }
            resetForm()
        } catch (error) {
            setApiError(errorText(error, "Could not save the employee."))
        } finally{
            formik.setSubmitting(false)
        }
    }

    const handleEdit = (employee) => {
        setApiError("")
        setEditingId(employee.id)
        formik.setTouched({}, false)
        formik.setValues({
            emp_name: employee.emp_name ?? "",
            mobile: employee.mobile ?? "",
            employee_type: employee.employee_type ?? "",
            username: employee.username ?? "",
            password: "",
        })
    }

    const handleCancel = () => {
        setEditingId(null)
        setApiError("")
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
            setApiError(errorText(error, "Could not delete the employee."))
        } finally {
            setBusyId(null)
        }
    }

    const errorFor = (name) => formik.touched[name] && formik.errors[name]

    // show the password error while typing
    const passwordMessage =
        (formik.values.password || formik.touched.password) && formik.errors.password

    const fieldProps = (name) => ({
        name,
        value: formik.values[name],
        onChange: formik.handleChange,
        onBlur: formik.handleBlur,
        className: errorFor(name) ? "input-error" : "",
    })
    const [showPassword, setShowPassword] = useState(false);
    const [passwordTouched, setPasswordTouched] = useState(false);
    const [showPasswordError, setShowPasswordError] = useState(false);
    useEffect(() => {
        setShowPasswordError(false);

        const timer = setTimeout(() => {
            setPasswordTouched(true);
            setShowPasswordError(true);
        }, 500);

        return () => clearTimeout(timer);
    }, [formik.values.password]);
    useEffect(() => {
        if (apiError) alert(apiError)
    }, [apiError])

    return (
        <>
            <form className="card row"  style={{ alignItems: "flex-start" }} onSubmit={formik.handleSubmit} noValidate>
                <InputField label="Employee Name *" error={errorFor("emp_name")}>
                    <input maxLength={100} {...fieldProps("emp_name")} />
                </InputField>
                <InputField label="Mobile Number *" error={errorFor("mobile")}>
                    <input maxLength={10} {...fieldProps("mobile")} />
                </InputField>
                <InputField label="Employment Type *" error={errorFor("employee_type")}>
                    <select {...fieldProps("employee_type")}>
                        <option value="">Select type</option>
                        {empType_Opt.map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                </InputField>
                <InputField label="Username *" error={errorFor("username")}>
                    <input autoComplete="off" maxLength={50} {...fieldProps("username")} />
                </InputField>
                <InputField
                    label={editingId !== null ? "New Password (optional)" : "Password *"}
                    error={showPasswordError ? passwordMessage : ""}
                >
                    <div className="password-wrapper">
                        <input
                            type={showPassword ? "text" : "password"}
                            autoComplete="new-password"
                            {...fieldProps("password")}
                            className={showPasswordError && passwordMessage ? "input-error" : ""}
                        />

                        <span
                            className="password-toggle"
                            onClick={() => setShowPassword(prev => !prev)}
                        >
                            {showPassword ? "hide" : "show"}
                        </span>
                    </div>
                </InputField>

                <button type="submit" disabled={formik.isSubmitting} style={{ marginTop: 21 }}>
                    {editingId !== null ? "Update" : "Add"}
                </button>
                {editingId !== null && (
                    <button type="button" className="secondary" onClick={handleCancel} style={{ marginTop: 21 }}>Cancel</button>
                )}
            </form>

            <div className="card scroll">
                <table>
                    <thead>
                        <tr>
                            <th>Employee Name</th>
                            <th>Mobile Number</th>
                            <th>Employee Type</th>
                            <th>Username</th>
                            <th />
                        </tr>
                    </thead>
                    <tbody>
                        {employeeList.map((employee) => (
                            employee.employee_type != "Admin" &&
                            <tr key={employee.id}>
                                <td>{employee.emp_name}</td>
                                <td>{employee.mobile}</td>
                                <td>{employee.employee_type}</td>
                                <td>{employee.username || "—"}</td>
                                <td className="num">
                                    <button type="button" className="secondary" disabled={busyId === employee.id}
                                        onClick={() => handleEdit(employee)}>Edit</button>{" "}
                                    <button type="button" className="secondary" disabled={busyId === employee.id}
                                        onClick={() => handleDelete(employee)}>Delete</button>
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