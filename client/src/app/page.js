"use client"
import Link from "next/link";
import { useEffect, useState } from "react";
import Main_Api from "./Auth_Interceptor/MainApi";
import useRole from "./useRole";

const STATUSES = ["Pending", "In Progress", "Completed"];

const day = (value) =>
  new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
const sqft = (value) => value.toLocaleString("en-IN", { maximumFractionDigits: 2 });
const rupees = (value) =>
  value.toLocaleString("en-IN", { style: "currency", currency: "INR" });

export default function JobList() {
  const role = useRole();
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
      <div className="card job-list" style={{ marginTop: 10 }}>
        <div className="row between">
          <h1 style={{ margin: 0 }}>
            {role === "employee" ? "My Jobs" : "Jobs"}
            <span style={{ fontSize: "16px", fontWeight: 500, marginLeft: "6px" }}>
              ({data?.total ?? 0})
            </span>
          </h1>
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
        </div>

        <div className="card table-area">
          <table>
            <thead>
              <tr>
                <th>Job no.</th>
                <th>Client</th>
                <th>Date</th>
                <th>Status</th>
                <th>Outlets done</th>
                <th className="num">Sq.ft</th>
                <th className="num">Amount</th>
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
          <div className="pagination">
            <button type="button" className="secondary" disabled={data.page <= 1}
              onClick={() => setQuery({ ...query, page: data.page - 1 })}>
              Previous
            </button>
            <span>Page {data.page} of {data.pages}</span>
            <button type="button" className="secondary" disabled={data.page >= data.pages}
              onClick={() => setQuery({ ...query, page: data.page + 1 })}>
              Next
            </button>
          </div>
        )}
      </div>
    </>
  );
}