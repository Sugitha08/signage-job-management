"use client";
import Main_Api from "@/app/Auth_Interceptor/MainApi";
import { InputField } from "@/app/core-components/CoreElements";
import useFormikHook from "@/app/core-components/CustomHook";
import { getIn } from "formik";
import { useEffect, useState } from "react";
import * as Yup from "yup";
import { useRouter } from "next/navigation";

const SERVICES = [["recce", "Recce"], ["printing", "Printing"], ["installation", "Installation"]];


const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`;



const makeOutletId = (jobId, outletIndex) => `${jobId}-${String(outletIndex + 1).padStart(2, "0")}`;

const newItem = () => ({
    rowId: newId(),
    product: "",
    quantity: "",
});

const newOutlet = () => ({
    rowId: newId(),
    shop_name: "",
    city: "",
    services: { recce: true, printing: true, installation: true },
    item: [newItem()],
});

const initialValues = {
    clientId: "",
    outlet_list: [],
    recceEmployeeId: "",
};

const validation = Yup.object().shape({
    clientId: Yup.string().required("*This field is required"),
    outlet_list: Yup.array()
        .of(
            Yup.object().shape({
                shop_name: Yup.string().trim().required("*This field is required"),
                city: Yup.string().trim().required("*This field is required"),
                item: Yup.array().of(
                    Yup.object().shape({
                        product: Yup.string().trim().required("*This field is required"),
                        quantity: Yup.number()
                            .typeError("*Enter a number")
                            .integer("*Whole numbers only")
                            .min(1, "*Minimum is 1")
                            .required("*This field is required"),
                    })
                ),
                services: Yup.object().test(
                    "at-least-one",
                    "*Select at least one service",
                    (services) => Object.values(services ?? {}).some(Boolean)
                ),
            })
        )
        .min(1, "*Add at least one outlet"),

    recceEmployeeId: Yup.string().when("outlet_list", {
        is: (outlets) => outlets?.some((o) => o.services.recce),
        then: (schema) => schema.required("*Select an employee"),
    }),
});

export default function NewJob() {
    const [jobId, setJobId] = useState("");
    const router = useRouter();

    const loadJobNumber = async () => {
        try {
            const res = await Main_Api.get("job-orders/next-number");
            setJobId(res.data.job_no);
        } catch (error) {
            console.error("Error loading job number:", error);
        }
    };

    useEffect(() => {
        loadJobNumber();
    }, []);

    const [clients, setClients] = useState([]);
    const [boards, setBoards] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [loaded, setLoaded] = useState(false);

    useEffect(() => {
        const loadOptions = async () => {
            try {
                const [clientRes, boardRes, employeeRes] = await Promise.all([
                    Main_Api.get("clients/"),
                    Main_Api.get("boards/"),
                    Main_Api.get("employees/"),
                ]);
                setClients(clientRes.data);
                setBoards(boardRes.data);
                setEmployees(employeeRes.data.filter((e) => e.employee_type === "Field"));
                setLoaded(true);
            } catch (error) {
                console.error("Error loading dropdown data:", error);
            }
        };
        loadOptions();
    }, []);

    const missing = loaded
        ? [
            clients.length === 0 && "Client",
            boards.length === 0 && "Product (board type)",
            employees.length === 0 && "Employee with type Field",
        ].filter(Boolean)
        : [];

    const formik = useFormikHook({
        initialValues,
        validationSchema: validation,
        onSubmit: (values, { resetForm }) => {
            handleSubmit({ values, resetForm });
        },
    });

    const { values, setFieldValue } = formik;
    const anyRecce = values.outlet_list.some((o) => o.services.recce);

    async function handleSubmit({ values, resetForm }) {
        try {
            const hasRecce = values.outlet_list.some((o) => o.services.recce);

            const payload = {
                client_id: Number(values.clientId),
                recce_employee_id: hasRecce ? Number(values.recceEmployeeId) : null,
                outlets: values.outlet_list.map((outlet) => ({
                    shop_name: outlet.shop_name,
                    city: outlet.city,
                    ...outlet.services,
                    items: outlet.item.map((item) => ({
                        product_id: Number(item.product),
                        quantity: Number(item.quantity),
                    })),
                })),
            };
            const response = await Main_Api.post("job-orders/", payload);
            alert(`Job order ${response.data.job_no} created`);
            resetForm();
            loadJobNumber();
            router.push("/");
        } catch (error) {
            console.error("Error creating job order:", error);
            alert("Could not create the job order.");
        }
    }

    function handleClientChange(e) {
        const clientId = e.target.value;

        formik.setValues({
            clientId,
            outlet_list: clientId ? [newOutlet()] : [],
            services: { ...initialValues.services },
            recceEmployeeId: "",
        });
        formik.setTouched({}, false);
    }

    function addOutlet() {
        setFieldValue("outlet_list", [...values.outlet_list, newOutlet()]);
    }

    function removeOutlet(outletIndex) {
        setFieldValue("outlet_list", values.outlet_list.filter((_, i) => i !== outletIndex));
        formik.setFieldTouched("outlet_list", false, false);
    }

    function addItem(outletIndex) {
        const path = `outlet_list.${outletIndex}.item`;
        setFieldValue(path, [...values.outlet_list[outletIndex].item, newItem()]);
    }

    function removeItem(outletIndex, itemIndex) {
        const path = `outlet_list.${outletIndex}.item`;
        setFieldValue(path, values.outlet_list[outletIndex].item.filter((_, i) => i !== itemIndex));
        formik.setFieldTouched(path, false, false);
    }

    const errorFor = (name) => getIn(formik.touched, name) && getIn(formik.errors, name);

    const fieldProps = (name) => ({
        name,
        value: getIn(values, name) ?? "",
        onChange: formik.handleChange,
        onBlur: formik.handleBlur,
        className: errorFor(name) ? "input-error" : "",
    });

    return (
        <>
            <h1>New job order: {jobId || "…"}</h1>
            {missing.length > 0 && (
                <div
                    role="alert"
                    className="card"
                    style={{ background: "#fff4e5", border: "1px solid #f0a020", color: "#7a4a00", marginBottom: 12 }}
                >
                    <strong>
                        To create a job order, you need at least one client, one product and one Field employee.
                    </strong>
                    <p style={{ marginBottom: 4 }}>Please add the following:</p>
                    <ul style={{ margin: 0 }}>
                        {missing.map((name) => (
                            <li key={name}>{name}</li>
                        ))}
                    </ul>
                </div>
            )}
            <form className="card"  onSubmit={formik.handleSubmit} noValidate>
                <InputField label="Client" error={errorFor("clientId")}>
                    <select {...fieldProps("clientId")} onChange={handleClientChange}>
                        <option value="">
                            {clients.length ? "Select a client" : "No Clients Available"}
                        </option>
                        {clients.map((client) => (
                            <option key={client.id} value={client.id}>
                                {client.company_name}
                            </option>
                        ))}
                    </select>
                </InputField>

                {values.clientId && (
                    <>
                        {values.outlet_list.map((outlet, outletIndex) => {
                            const base = `outlet_list.${outletIndex}`;
                            return (
                                <div key={outlet.rowId} className="card" style={{ marginTop: 12 }}>
                                    <div className="row between">
                                        <h2>Outlet {makeOutletId(jobId, outletIndex)}</h2>
                                        <button
                                            type="button"
                                            className="secondary"
                                            onClick={() => removeOutlet(outletIndex)}
                                            disabled={values.outlet_list.length === 1}
                                        >
                                            Remove outlet
                                        </button>
                                    </div>

                                    <div className="row" style={{ alignItems: "flex-start" }}>
                                        <InputField label="Shop Name" error={errorFor(`${base}.shop_name`)}>
                                            <input {...fieldProps(`${base}.shop_name`)} />
                                        </InputField>
                                        <InputField label="City" error={errorFor(`${base}.city`)}>
                                            <input {...fieldProps(`${base}.city`)} />
                                        </InputField>
                                    </div>

                                    {outlet.item.map((item, itemIndex) => {
                                        const itemBase = `${base}.item.${itemIndex}`;
                                        return (
                                            <div key={item.rowId} className="row" style={{ alignItems: "flex-start", marginTop:10 }} >
                                                <InputField label="Board Type" error={errorFor(`${itemBase}.product`)}>
                                                    <select {...fieldProps(`${itemBase}.product`)}>
                                                        <option value="">Select a board type</option>
                                                        {boards.map((board) => (
                                                            <option key={board.id} value={board.id}>
                                                                {board.board_type}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </InputField>
                                                <InputField label="Quantity" error={errorFor(`${itemBase}.quantity`)}>
                                                    <input type="number" min="1" {...fieldProps(`${itemBase}.quantity`)} />
                                                </InputField>
                                                <button
                                                    type="button"
                                                    className="secondary"
                                                    onClick={() => removeItem(outletIndex, itemIndex)}
                                                    disabled={outlet.item.length === 1}
                                                    style={{marginTop:21}}
                                                >
                                                    Remove
                                                </button>
                                            </div>
                                        );
                                    })}

                                    <p>
                                        <button type="button" className="secondary" onClick={() => addItem(outletIndex)}>
                                            + Add item
                                        </button>
                                    </p>
                                    <div className="row" style={{ marginBottom: 10 }}>
                                        {SERVICES.map(([key, label]) => (
                                            <label className="check" key={key}>
                                                <input
                                                    type="checkbox"
                                                    name={`${base}.services.${key}`}
                                                    checked={outlet.services[key]}
                                                    onChange={formik.handleChange}
                                                />
                                                {label}
                                            </label>
                                        ))}
                                    </div>

                                    {typeof getIn(formik.errors, `${base}.services`) === "string" && (
                                        <p role="alert" style={{ color: "red" }}>
                                            {getIn(formik.errors, `${base}.services`)}
                                        </p>
                                    )}
                                </div>
                            );
                        })}

                        <p>
                            <button type="button" className="secondary" onClick={addOutlet}>
                                + Add Outlet
                            </button>
                        </p>



                        {anyRecce && (
                            <div className="card">
                                <InputField label="Field employee for recce" error={errorFor("recceEmployeeId")}>
                                    <select {...fieldProps("recceEmployeeId")}>
                                        <option value="">Select an employee</option>
                                        {employees.map((employee) => (
                                            <option key={employee.id} value={employee.id}>
                                                {employee.emp_name}
                                            </option>
                                        ))}
                                    </select>
                                </InputField>
                            </div>
                        )}

                        <p>
                            <button type="submit">Create job order</button>
                        </p>
                    </>
                )}
            </form>
        </>
    );
}