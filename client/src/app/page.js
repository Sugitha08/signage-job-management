"use client"
import Link from "next/link";
import { useEffect, useState } from "react";
import Main_Api from "./Auth_Interceptor/MainApi";

const STATUSES = ["Pending", "Recce", "Printing", "Installation", "Completed"];

const day = (value) =>
  new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
const sqft = (value) => value.toLocaleString("en-IN", { maximumFractionDigits: 2 });
const rupees = (value) =>
  value.toLocaleString("en-IN", { style: "currency", currency: "INR" });

export default function JobList() {
  const [query, setQuery] = useState({ search: "", status: "", page: 1 });
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    // Wait briefly so we don't call the API on every keystroke
    const timer = setTimeout(async () => {
      try {
        const response = await Main_Api.get("job-orders/", { params: query });
        if (ignore) return;
        setData(response.data);
        setError("");
      } catch (err) {
        console.error("Error loading jobs:", err);
        if (!ignore) setError("Could not load jobs.");
      }
    }, 300);

    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [query]);

  return (
    <>
      <h1>Jobs</h1>
      <div className="card">
        <div className="row">
          <input
            aria-label="Search"
            placeholder="Search job no. or client"
            value={query.search}
            onChange={(e) => setQuery({ ...query, search: e.target.value, page: 1 })}
          />

          <select aria-label="Status" value={query.status}
            onChange={(e) => setQuery({ ...query, status: e.target.value, page: 1 })}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>

        <div className="card scroll" style={{ marginTop: 20 }}>
          <table>
            <thead>
              <tr>
                <th>Job no.</th><th>Client</th><th>Date</th><th>Status</th><th>Outlets done</th>
                <th className="num">Sq.ft</th><th className="num">Amount</th>
              </tr>
            </thead>
            <tbody>
              {data?.items.map((job) => (
                <tr key={job.id}>
                  <td><Link href={`/jobs/${job.id}`}>{job.job_no}</Link></td>
                  <td>{job.client}</td>
                  <td>{day(job.created_at)}</td>
                  <td>{job.status}</td>
                  <td>{job.outlets_done}/{job.outlet_count}</td>
                  <td className="num">{job.total_sqft ? sqft(job.total_sqft) : "—"}</td>
                  <td className="num">{job.total_amount ? rupees(job.total_amount) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!data && !error && <p className="muted">Loading…</p>}
          {error && <p className="muted" role="alert">{error}</p>}
          {data?.total === 0 && <p className="muted">No jobs found.</p>}
        </div>

        {data?.pages > 1 && (
          <p>
            <button type="button" className="secondary" disabled={query.page <= 1}
              onClick={() => setQuery({ ...query, page: query.page - 1 })}>
              Previous
            </button>{" "}
            Page {query.page} of {data.pages}{" "}
            <button type="button" className="secondary" disabled={query.page >= data.pages}
              onClick={() => setQuery({ ...query, page: query.page + 1 })}>
              Next
            </button>
          </p>
        )}
      </div>
    </>
  );
}