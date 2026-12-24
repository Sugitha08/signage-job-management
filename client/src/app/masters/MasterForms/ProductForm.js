import useFormikHook from "@/app/core-components/custom_hook";
import * as Yup from "yup";
import { InputField } from "@/app/core-components/CoreElements";

function ProductForm() {
    const initialValues = {
        boardType: "",
    }
    const validation = Yup.object().shape({
        boardType: Yup.string().required("*This field is required"),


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
  const data =[]
    return (
        <>
            <form className="card row" onSubmit={formik.handleSubmit}>
                <InputField label="Board Type" error={
                    formik.touched.boardType &&
                    formik.errors.boardType
                }>
                    <input
                        name="boardType"
                        value={formik.values.boardType}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        className={
                            formik.touched.boardType &&
                                formik.errors.boardType
                                ? "input-error"
                                : ""
                        }

                    />
                </InputField>
                <button type="submit">Add</button>
            </form>
            <div className="card scroll">
                <table>
                    <thead><tr><th>Board Type</th><th/><th/><th /></tr></thead>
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

export default ProductForm