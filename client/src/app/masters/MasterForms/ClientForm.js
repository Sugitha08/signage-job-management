import useFormikHook from "@/app/core-components/CustomHook";
import * as Yup from "yup";
import { InputField } from "@/app/core-components/CoreElements";
import Main_Api from "@/app/Auth_Interceptor/MainApi";
import { useEffect, useState } from "react";

function ClientForm() {
    const [clientList, setclientList] = useState([])
    const [editingId, setEditingId] = useState(null)

    const get_clients = async () => {
        const client_list_data = await Main_Api.get('clients')
        setclientList(client_list_data?.data)

    }

    useEffect(() => {
        get_clients()
    }, [])

    const initialValues = {
        company_name: "",
        contact_person: "",
        mobile_num: ""
    }
    const validation = Yup.object().shape({
        company_name: Yup.string().required("*This field is required"),
        contact_person: Yup.string().required("*This field is required"),
        mobile_num: Yup.string()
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
        try {
            if (editingId !== null) {
                const response = await Main_Api.put(`clients/${editingId}`, values)
                setclientList((prev) =>
                    prev.map((item) =>
                        item.id === editingId
                            ? { ...item, ...values, ...response.data }
                            : item
                    )
                )
                setEditingId(null)
            } else {
                const response = await Main_Api.post("clients", values)
                setclientList((prev) => [...prev, response.data])
            }
            // Clear only on success, so a failed save keeps what was typed
            resetForm()
        } catch (error) {
            console.error("Error saving client:", error);
        }
    }

    const handleEditClient = (client) => {
        setEditingId(client.id)
        formik.setTouched({}, false)
        formik.setValues({
            company_name: client.company_name ?? "",
            contact_person: client.contact_person ?? "",
            mobile_num: String(client.mobile_num ?? "")
        })
    }

    const handleCancelEdit = () => {
        setEditingId(null)
        formik.resetForm()
    }

    const handleRemoveClient = async (clientId) => {
        const client = clientList.find((item) => item.id === clientId)
        if (!window.confirm(`Delete "${client?.company_name}"?`)) return

        try {
            const response = await Main_Api.delete(`/clients/${clientId}`);

            if (response.status === 200) {
                setclientList((prev) =>
                    prev.filter((item) => item.id !== clientId)
                );
                if (clientId === editingId) handleCancelEdit()
            }

        } catch (error) {
            console.error("Error deleting client:", error);
        }
    };
    return (
        <>
            <form className="card row" onSubmit={formik.handleSubmit}>
                <InputField label="Company Name" error={
                    formik.touched.company_name &&
                    formik.errors.company_name
                }>
                    <input
                        name="company_name"
                        value={formik.values.company_name}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        className={
                            formik.touched.company_name &&
                                formik.errors.company_name
                                ? "input-error"
                                : ""
                        }

                    />
                </InputField>
                <InputField label="Contact Person" error={
                    formik.touched.contact_person &&
                    formik.errors.contact_person
                }>
                    <input
                        name="contact_person"
                        value={formik.values.contact_person}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        className={
                            formik.touched.contact_person &&
                                formik.errors.contact_person
                                ? "input-error"
                                : ""
                        }

                    />
                </InputField>
                <InputField label="Mobile Number" error={
                    formik.touched.mobile_num &&
                    formik.errors.mobile_num
                }>
                    <input
                        name="mobile_num"
                        maxLength={10}
                        value={formik.values.mobile_num}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        className={
                            formik.touched.mobile_num &&
                                formik.errors.mobile_num
                                ? "input-error"
                                : ""
                        }
                    />
                </InputField>
                <button type="submit" disabled={formik.isSubmitting}>
                    {editingId !== null ? "Update" : "Add"}
                </button>
                {editingId !== null && (
                    <button type="button" className="secondary" onClick={handleCancelEdit}>
                        Cancel
                    </button>
                )}
            </form>
            <div className="card scroll">
                <table>
                    <thead><tr><th>Company Name</th><th>Contact Person</th><th>Mobile Number</th><th /></tr></thead>
                    <tbody>
                        {clientList?.map((client) => (
                            <tr key={client.id}>
                                <td>{client?.company_name}</td>
                                <td>{client?.contact_person}</td>
                                <td>{client?.mobile_num}</td>
                                <td className="num">
                                    <button type="button" className="secondary" onClick={() => handleEditClient(client)}>Edit</button>{" "}
                                    <button type="button" className="secondary" onClick={() => handleRemoveClient(client.id)}>Delete</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {clientList?.length === 0 && <p className="muted">Nothing added yet.</p>}
            </div>

        </>
    )
}


export default ClientForm