import useFormikHook from "@/app/core-components/custom_hook";
import * as Yup from "yup";
import { InputField } from "@/app/core-components/CoreElements";

function EmployeeForm() {
    const initialValues = {
        EmployeeName: "",
        EmpType: "",
        mobileNum: ""
    }
    const validation = Yup.object().shape({
        EmployeeName: Yup.string().required("*This field is required"),
        EmpType: Yup.string().required("*This field is required"),
        mobileNum: Yup.string()
            .required("*Mobile number is required")
            .matches(/^\d{10}$/, "*Enter a valid 10-digit mobile number")
    });

    const formik = useFormikHook({
        initialValues: initialValues,
        validationSchema: validation,
        onSubmit: (values, { resetForm }) => {
            handleSubmit({ values, resetForm });
        },
    });

    function handleSubmit({ values, resetForm }) {
        try {
            console.log(values);
        } catch (error) {
            console.log(error);

        } finally {
            resetForm()
        }
    }
    const data=[]
    const empType_Opt = ["Office", "Field"]

    return (
        <>
            <form className="card row" onSubmit={formik.handleSubmit}>
                <InputField label="Employee Name" error={
                    formik.touched.EmployeeName &&
                    formik.errors.EmployeeName
                }>
                    <input
                        name="EmployeeName"
                        value={formik.values.EmployeeName}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        className={
                            formik.touched.EmployeeName &&
                                formik.errors.EmployeeName
                                ? "input-error"
                                : ""
                        }

                    />
                </InputField>
                <InputField label="Mobile Number" error={
                    formik.touched.mobileNum &&
                    formik.errors.mobileNum
                }>
                    <input
                        name="mobileNum"
                        maxLength={10}
                        value={formik.values.mobileNum}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        className={
                            formik.touched.mobileNum &&
                                formik.errors.mobileNum
                                ? "input-error"
                                : ""
                        }
                    />
                </InputField>
                <InputField label="Employment Type" error={
                    formik.touched.EmpType &&
                    formik.errors.EmpType
                }>
                    <select
                        name="EmpType"
                        value={formik.values.EmpType}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        className={
                            formik.touched.EmpType &&
                                formik.errors.EmpType
                                ? "input-error"
                                : ""
                        }

                    > {empType_Opt.map((o) => <option key={o}>{o}</option>)}</select>
                </InputField>

                <button type="submit">Add</button>
            </form>
            <div className="card scroll">
                <table>
                    <thead><tr><th>Employee Name</th><th>Mobile Number</th><th>Employee Type</th><th /></tr></thead>
                    <tbody>
                        {data?.map((row) => (
                            <tr key={row.id}>
                                {fields.map((f) => <td key={f.key}>{row[f.key]}</td>)}
                                <td className="num">
                                    <button className="secondary" disabled={busy} onClick={() => {
                                        setEditing(row.id);
                                        setForm(Object.fromEntries(fields.map((f) => [f.key, row[f.key]])));
                                    }}>Edit</button>{" "}
                                    <button className="secondary" disabled={busy} onClick={() => remove(row)}>Delete</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {data?.length === 0 && <p className="muted">Nothing added yet.</p>}
            </div>
        </>
    )
}


export default EmployeeForm