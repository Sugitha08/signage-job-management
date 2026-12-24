"use client";
import { InputField } from "@/app/core-components/CoreElements";
import useFormikHook from "@/app/core-components/CustomHook";
import { getIn } from "formik";
import { useState } from "react";
import * as Yup from "yup";

const SERVICES = [["recce", "Recce"], ["printing", "Printing"], ["installation", "Installation"]];

// Sample data: replace with your API response
const EMPLOYEES = [
    { id: "e1", name: "Arun" },
    { id: "e2", name: "Priya" },
];

const CLIENTS = [
    {
        id: "1",
        name: "Client A",
    },
    {
        id: "2",
        name: "Client B",
    },
];

const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`;

// JOB-YYYY-MM-0001 (job) and JOB-YYYY-MM-0001-01 (outlet)
const makeJobId = (sequence, date = new Date()) => {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    return `JOB-${date.getFullYear()}-${month}-${String(sequence).padStart(4, "0")}`;
};

const makeOutletId = (jobId, outletIndex) => `${jobId}-${String(outletIndex + 1).padStart(2, "0")}`;

const newItem = () => ({
    rowId: newId(),
    product: "",
    quantity: "",
});

const newOutlet = () => ({
    rowId: newId(), // React key only
    shop_name: "",
    city: "",
    item: [newItem()],
});

const initialValues = {
    clientId: "",
    outlet_list: [],
    services: { recce: true, printing: true, installation: true },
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
            })
        )
        .min(1, "*Add at least one outlet"),
    services: Yup.object().test(
        "at-least-one",
        "*Select at least one service",
        (services) => Object.values(services ?? {}).some(Boolean)
    ),
    recceEmployeeId: Yup.string().required("*Select an employee"),
});

export default function NewJob() {
    // TODO: get the next job number from your backend
    const [jobSequence, setJobSequence] = useState(1);
    const jobId = makeJobId(jobSequence);

    const formik = useFormikHook({
        initialValues,
        validationSchema: validation,
        onSubmit: (values, { resetForm }) => {
            handleSubmit({ values, resetForm });
        },
    });

    const { values, setFieldValue } = formik;

    function handleSubmit({ values, resetForm }) {
        try {
            const payload = {
                jobId,
                ...values,
                outlet_list: values.outlet_list.map(({ rowId, ...outlet }, outletIndex) => ({
                    outlet_Id: makeOutletId(jobId, outletIndex),
                    ...outlet,
                    item: outlet.item.map(({ rowId, ...item }) => item),
                })),
            };
            console.log(payload);
            resetForm(); // only reset when saving succeeds
            setJobSequence((n) => n + 1);
        } catch (error) {
            console.log(error);
        }
    }

    // ---------- Client ----------
    function handleClientChange(e) {
        const clientId = e.target.value;
        const client = CLIENTS.find((c) => c.id === clientId);

        formik.setValues({
            clientId,
            outlet_list: client ? [newOutlet()] : [],
            services: { ...initialValues.services },
            recceEmployeeId: "",
        });
        formik.setTouched({}, false);
    }

    // ---------- Outlets ----------
    function addOutlet() {
        setFieldValue("outlet_list", [...values.outlet_list, newOutlet()]);
    }

    function removeOutlet(outletIndex) {
        setFieldValue("outlet_list", values.outlet_list.filter((_, i) => i !== outletIndex));
        formik.setFieldTouched("outlet_list", false, false);
    }

    // ---------- Items ----------
    function addItem(outletIndex) {
        const path = `outlet_list.${outletIndex}.item`;
        setFieldValue(path, [...values.outlet_list[outletIndex].item, newItem()]);
    }

    function removeItem(outletIndex, itemIndex) {
        const path = `outlet_list.${outletIndex}.item`;
        setFieldValue(path, values.outlet_list[outletIndex].item.filter((_, i) => i !== itemIndex));
        formik.setFieldTouched(path, false, false);
    }

    // ---------- Field helpers ----------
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
            <h1>New job order: {jobId}</h1>
            <form className="card" onSubmit={formik.handleSubmit} noValidate>
                <InputField label="Client" error={errorFor("clientId")}>
                    <select {...fieldProps("clientId")} onChange={handleClientChange}>
                        <option value="">
                            {CLIENTS.length ? "Select a client" : "No Clients Available"}
                        </option>
                        {CLIENTS.map((client) => (
                            <option key={client.id} value={client.id}>
                                {client.name}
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

                                    <div className="row">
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
                                            <div key={item.rowId} className="row">
                                                <InputField label="Product" error={errorFor(`${itemBase}.product`)}>
                                                    <input {...fieldProps(`${itemBase}.product`)} />
                                                </InputField>
                                                <InputField label="Quantity" error={errorFor(`${itemBase}.quantity`)}>
                                                    <input type="number" min="1" {...fieldProps(`${itemBase}.quantity`)} />
                                                </InputField>
                                                <button
                                                    type="button"
                                                    className="secondary"
                                                    onClick={() => removeItem(outletIndex, itemIndex)}
                                                    disabled={outlet.item.length === 1}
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
                                </div>
                            );
                        })}

                        <p>
                            <button type="button" className="secondary" onClick={addOutlet}>
                                + Add Outlet
                            </button>
                        </p>

                        <div className="card">
                            <h2>Services</h2>
                            <div className="row" style={{ marginBottom: 10 }}>
                                {SERVICES.map(([key, label]) => (
                                    <label className="check" key={key}>
                                        <input
                                            type="checkbox"
                                            name={`services.${key}`}
                                            checked={values.services[key]}
                                            onChange={formik.handleChange}
                                        />
                                        {label}
                                    </label>
                                ))}
                            </div>

                            {typeof formik.errors.services === "string" && (
                                <p role="alert" style={{ color: "red" }}>{formik.errors.services}</p>
                            )}

                            <InputField label="Field employee for recce" error={errorFor("recceEmployeeId")}>
                                <select {...fieldProps("recceEmployeeId")}>
                                    <option value="">Select an employee</option>
                                    {EMPLOYEES.map((employee) => (
                                        <option key={employee.id} value={employee.id}>
                                            {employee.name}
                                        </option>
                                    ))}
                                </select>
                            </InputField>
                        </div>

                        <p>
                            <button type="submit">Create job order</button>
                        </p>
                    </>
                )}
            </form>
        </>
    );
}