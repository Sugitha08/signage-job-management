"use client";
import { useState } from "react";
import { InputField } from "../core-components/CoreElements";
import ClientForm from "./MasterForms/ClientForm";
import ProductForm from "./MasterForms/ProductForm";
import EmployeeForm from "./MasterForms/EmployeeForm";



const MASTERS_OPT = [{ key: 'clients', label: "Clients" }, { key: 'products', label: "Products" }, { key: 'employees', label: "Employees" }]


function Master({ tab }) {
    switch (tab) {
        case "clients":
            return <ClientForm/>
        case "products":
            return <ProductForm />
        case "employees":
            return <EmployeeForm />
    }

}



export default function Masters() {
    const [tab, setTab] = useState("clients")

    return (
        <>
            <h1>Masters</h1>
            <div className="tabs">
                {MASTERS_OPT.map((opt) => (
                    <button key={opt.key} className={tab === opt.key ? "" : "secondary"} onClick={() => setTab(opt.key)}>{opt.label}</button>
                ))}
            </div>
            <Master tab={tab} />
        </>
    );
}
