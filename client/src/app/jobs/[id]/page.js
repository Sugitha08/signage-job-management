"use client";
import Main_Api from "@/app/Auth_Interceptor/MainApi";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import useRole from "@/app/useRole";

const ORDER = ["Recce", "Printing", "Installation", "Completed"];

const day = (v) =>
    new Date(v).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
const num = (v) => Number(v || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const rupees = (v) => (v ? `₹${num(v)}` : "—");

const Badge = ({ status }) => <span className="badge">{status}</span>;

function Progress({ progress }) {
    const active = progress.find((p) => p.done < p.total)?.stage;
    return (
        <ol className="steps">
            {progress.map((p) => (
                <li key={p.stage}>
                    <span className={`step ${p.done === p.total ? "done" : p.stage === active ? "current" : ""}`}>
                        {p.stage} {p.done === p.total ? "✓" : ""} · {p.done}/{p.total} outlets done
                    </span>
                </li>
            ))}
        </ol>
    );
}

function OutletCard({ outlet, busy, onApprove, isAdmin }) {
    const { stage, services } = outlet;
    const next = services.find((s) => ORDER.indexOf(s) > ORDER.indexOf(stage)) ?? "Completed";
    const waitingForRecce = stage === "Recce" && !outlet.recce_submitted;
    const fileUrl = (path) => `${(Main_Api.defaults.baseURL || "").replace(/\/$/, "")}${path}`;
    return (
        <div className="card">
            <div className="row between">
                <div>
                    <h2>{outlet.shop_name} <span className="muted">· {outlet.city}</span></h2>
                    <div className="muted">{outlet.sub_no}</div>
                </div>
                {/* <Badge status={stage} /> */}
            </div>

            <ol className="steps">
                {services.map((s) => {
                    const state = ORDER.indexOf(s) < ORDER.indexOf(stage) ? "done" : s === stage ? "current" : "";
                    return (
                        <li key={s}>
                            <span className={`step ${state}`}>{s} {state === "done" ? "✓" : ""}</span>
                        </li>
                    );
                })}
            </ol>

            <div className="scroll">
                <table>
                    <thead>
                        <tr>
                            <th>Product</th>
                            <th className="num">Qty</th>
                            <th className="num">Width × Height (inch)</th>
                            <th className="num">Sq.ft</th>
                            <th className="num">Rate</th>
                            <th className="num">Amount</th>
                            <th>Photo</th>
                        </tr>
                    </thead>
                    <tbody>
                        {outlet.items.map((i) => (
                            <tr key={i.id}>
                                <td>{i.product}</td>
                                <td className="num">{i.qty}</td>
                                <td className="num">{i.width && i.height ? `${i.width} × ${i.height}` : "—"}</td>
                                <td className="num">{num(i.sqft)}</td>
                                <td className="num">{rupees(i.rate)}</td>
                                <td className="num">{rupees(i.amount)}</td>
                                <td>
                                    {i.photo_url ? (
                                        <a href={fileUrl(i.photo_url)} target="_blank" rel="noreferrer">
                                            <img className="thumb" src={fileUrl(i.photo_url)} alt={`Recce photo of ${i.product}`} />
                                        </a>
                                    ) : "—"}
                                </td>
                            </tr>
                        ))}
                        {outlet.total_sqft > 0 && (
                            <tr>
                                <th colSpan={3}>Outlet total</th>
                                <th className="num">{num(outlet.total_sqft)}</th>
                                <th />
                                <th className="num">{rupees(outlet.total_amount)}</th>
                                <th />
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {stage !== "Completed" && (
                <p className="row">
                    {waitingForRecce ? (
                        <Link className="button" href={`/outlets/${outlet.id}/recce`}>Enter recce</Link>
                    ) : isAdmin ? (
                        <button disabled={busy} onClick={() => onApprove(outlet)}>
                            Submit {stage} → {next === "Completed" ? "Complete outlet" : `Move to ${next}`}
                        </button>
                    ) : (
                        <span className="muted">Awaiting Admin Approval</span>
                    )}
                </p>
            )}
        </div>
    );
}

export default function JobDetail() {
    const role = useRole();

    const { id } = useParams();
    const [job, setJob] = useState(null);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const loadJob = useCallback(async () => {
        try {
            const res = await Main_Api.get(`job-orders/${id}`);
            setJob(res.data);
        } catch (e) {
            setError(e.response?.data?.detail || "Could not load the job order.");
        }
    }, [id]);

    useEffect(() => {
        loadJob();
    }, [loadJob]);

    async function approve(outlet) {
        if (!window.confirm(`Submit the ${outlet.stage} stage for ${outlet.shop_name}? This cannot be undone.`)) return;
        setBusy(true);
        setError("");
        try {
            const res = await Main_Api.post(`job-orders/outlets/${outlet.id}/approve`, { stage: outlet.stage });
            setJob(res.data);
        } catch (e) {
            setError(e.response?.data?.detail || "Could not submit the stage.");
            await loadJob();
        } finally {
            setBusy(false);
        }
    }

    if (!job) return <p className="muted">{error || "Loading…"}</p>;
    const { client } = job;

    return (
        <>
            <div className="row between">
                <div style={{ display: "flex", alignItems: "center", gap: 10, paddingBottom: 15 }}>
                    <Link href="/" className="back-btn" aria-label="Back to jobs" title="Back to jobs">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M19 12H5" />
                            <path d="M12 19l-7-7 7-7" />
                        </svg>
                    </Link>
                    <h1 style={{ margin: 0 }}>{job.job_no}</h1>
                </div>
                <Badge status={job.status} />
            </div>
            {error && <p role="alert" style={{ color: "red" }}>{error}</p>}

            <div className="card">
                <h2>{client.company_name}</h2>
                <div>{client.contact_person} · {client.mobile}</div>
                <div className="muted">
                    Created {day(job.created_at)}
                    {job.recce_employee && ` · Recce by ${job.recce_employee.name} (${job.recce_employee.mobile})`}
                </div>
            </div>

            <div className="card">
                <h2>Progress: {job.outlets_done}/{job.outlet_count} outlets completed</h2>
                <Progress progress={job.progress} />
                <div>
                    Total: <strong>{num(job.total_sqft)} sq.ft</strong> · <strong>{rupees(job.total_amount)}</strong>
                </div>
            </div>

            {job.outlets.map((o) => (
                <OutletCard key={o.id} outlet={o} busy={busy} onApprove={approve} isAdmin={role === "admin"} />
            ))}
        </>
    );
}