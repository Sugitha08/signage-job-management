"use client";
import Main_Api from "@/app/Auth_Interceptor/MainApi";
import { InputField } from "@/app/core-components/CoreElements";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
const FIELDS = [["width", "Width (inches)"], ["height", "Height (inches)"], ["rate", "Rate per sq.ft (₹)"]];

const fileUrl = (path) => `${(Main_Api.defaults.baseURL || "").replace(/\/$/, "")}${path}`;
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const num = (v) => Number(v || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const message = (e) =>
    typeof e.response?.data?.detail === "string" ? e.response.data.detail : "Please check the values and try again.";

function preview(d, qty) {
    const area = round2((Number(d.width) * Number(d.height) * qty) / 144);
    return { sqft: area, amount: round2(area * Number(d.rate)) };
}

export default function Recce() {
    const { id } = useParams();
    const [outlet, setOutlet] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        Main_Api.get(`job-orders/outlets/${id}`)
            .then((res) => setOutlet(res.data))
            .catch((e) => setError(message(e)));
    }, [id]);

    if (!outlet) return <p className="muted">{error || "Loading…"}</p>;

    const back = <Link href={`/jobs/${outlet.job_id}`}>← Back to {outlet.job_no}</Link>;

    if (!outlet.has_recce || outlet.stage !== "Recce" || outlet.recce_submitted) {
        return (
            <>
                <p>{back}</p>
                <p>{outlet.has_recce ? "The recce for this outlet has been submitted and is locked." : "This outlet has no recce."}</p>
            </>
        );
    }
    return <RecceForm key={outlet.id} outlet={outlet} back={back} />;
}

function RecceForm({ outlet, back }) {
    const router = useRouter();
    const [items, setItems] = useState(outlet.items);
    const [drafts, setDrafts] = useState(() =>
        Object.fromEntries(outlet.items.map((i) => [
            i.id,
            { width: i.width ?? "", height: i.height ?? "", rate: i.rate ?? "", photo: null },
        ]))
    );
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [busy, setBusy] = useState(false);

    const change = (id, patch) => setDrafts((d) => ({ ...d, [id]: { ...d[id], ...patch } }));

    const edit = (id, patch) => {
        setError("");
        setNotice("");
        change(id, patch);
    };

    function choosePhoto(id, input) {
        const file = input.files[0] ?? null;
        if (file && file.size > MAX_PHOTO_BYTES) {
            input.value = "";
            change(id, { photo: null });
            setError("Photo must be 8 MB or smaller");
            return;
        }
        edit(id, { photo: file });
    }

    const figures = items.map((item) => preview(drafts[item.id], item.qty));
    const totalSqft = figures.reduce((sum, f) => sum + f.sqft, 0);
    const totalAmount = figures.reduce((sum, f) => sum + f.amount, 0);

    async function save(submit) {
        setBusy(true);
        setError("");
        setNotice("");
        try {
            for (const [index, item] of items.entries()) {
                const d = drafts[item.id];
                const untouched = !d.photo && d.width === "" && d.height === "" && d.rate === "";
                if (!submit && untouched) continue;

                const label = `Item ${index + 1} (${item.product})`;
                const missingFields = [];

                if (d.width === "") missingFields.push("Width");
                if (d.height === "") missingFields.push("Height");
                if (d.rate === "") missingFields.push("Rate");
                if (!d.photo && !item.photo_url) missingFields.push("Photo");

                if (missingFields.length > 0) {
                    throw new Error(
                        `${label}: Please enter ${missingFields.join(", ")}.`
                    );
                }

                const form = new FormData();
                FIELDS.forEach(([key]) => form.append(key, d[key]));
                if (d.photo) form.append("photo", d.photo);

                try {
                    const { data } = await Main_Api.put(`job-orders/items/${item.id}/recce`, form, {
                        headers: { "Content-Type": "multipart/form-data" },
                    });
                    setItems((list) => list.map((i) => (i.id === data.id ? data : i)));
                    change(item.id, { photo: null });
                } catch (e) {
                    throw new Error(`${label}: ${message(e)}`);
                }
            }

            if (submit) {
                await Main_Api.post(`job-orders/outlets/${outlet.id}/recce/submit`);
                router.push(`/jobs/${outlet.job_id}`);
                return;
            }
            setNotice("Draft saved");
        } catch (e) {
            setError(e.response ? message(e) : e.message);
        }
        setBusy(false);
    }

    return (
        <form onSubmit={(e) => { e.preventDefault(); save(true); }}>
            <p>{back}</p>
            <h1>Recce: {outlet.shop_name}, {outlet.city}</h1>
            <p className="muted">{outlet.sub_no} · {outlet.client} · Field employee: {outlet.recce_employee}</p>

            {items.map((item, index) => (
                <div className="card" key={item.id}>
                    <h2>{index + 1}. {item.product} <span className="muted">· Qty {item.qty}</span></h2>
                    <div className="row">
                        {FIELDS.map(([key, label]) => (
                            <InputField key={key} label={label}>
                                <input
                                    type="number"
                                    inputMode="decimal"
                                    min="0.01"
                                    max="100000"
                                    step="0.01"
                                    value={drafts[item.id][key]}
                                    onChange={(e) => edit(item.id, { [key]: e.target.value })}
                                />
                            </InputField>
                        ))}
                        <InputField label={item.photo_url ? "Replace photo (optional)" : "Photo"}>
                            <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={(e) => choosePhoto(item.id, e.target)}
                            />
                        </InputField>
                        {item.photo_url && <img className="thumb" src={fileUrl(item.photo_url)} alt="Saved photo" />}
                    </div>
                    <p>Sq.ft: <strong>{num(figures[index].sqft)}</strong> · Amount: <strong>₹{num(figures[index].amount)}</strong></p>
                </div>
            ))}

            <div className="card">
                Outlet total: <strong>{num(totalSqft)} sq.ft</strong> · <strong>₹{num(totalAmount)}</strong>
            </div>
            {error && <p role="alert" style={{ color: "red" }}>{error}</p>}
            {notice && <p role="status">{notice}</p>}
            <div className="row">
                <button type="button" className="secondary" disabled={busy} onClick={() => save(false)}>Save draft</button>
                <button disabled={busy}>{busy ? "Saving…" : "Submit recce"}</button>
            </div>
        </form>
    );
}