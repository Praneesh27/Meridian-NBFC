
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";

type Lead = {
  lead_id: number;
  full_name: string;
  mobile: string;
  source: string;
  requested_amount: number;
  employment_type: string;
  income_band: string;
  status: string;
};

type Summary = {
  branch_id: number;
  total_leads: number;
  status_counts: {
    lost: number;
    disbursed: number;
  };
};

type LeadsResponse = {
  items: Lead[];
  total: number;
};

export default function PipelinePage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [leads, setLeads] = useState<LeadsResponse | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState("");

  const role = "officer";
  const branchId = 1;
  const limit = 10;

  useEffect(() => {
    setError("");
    setLeads(null);

    const query = new URLSearchParams({
      search,
      status,
      limit: String(limit),
      offset: String(offset)
    });

    Promise.all([
      api<Summary>("/leads/summary", role, branchId),
      api<LeadsResponse>(`/leads/?${query.toString()}`, role, branchId)
    ])
      .then(([summaryData, leadsData]) => {
        setSummary(summaryData);
        setLeads(leadsData);
      })
      .catch((err) => setError(err.message));
  }, [search, status, offset]);

  function changeSearch(value: string) {
    setSearch(value);
    setOffset(0);
  }

  function changeStatus(value: string) {
    setStatus(value);
    setOffset(0);
  }

  if (error) return <p>Error: {error}</p>;

  return (
    <div style={{ padding: "24px" }}>
      <h1>Lead Pipeline</h1>
      <p>Branch ID: {branchId}</p>

      {summary && (
        <div style={{ display: "flex", gap: "35px", flexWrap: "wrap" }}>
          <div>
            <h3>Total Leads</h3>
            <h2>{summary.total_leads}</h2>
          </div>
          <div>
            <h3>Lost Leads</h3>
            <h2>{summary.status_counts.lost ?? 0}</h2>
          </div>
          <div>
            <h3>Disbursed Leads</h3>
            <h2>{summary.status_counts.disbursed ?? 0}</h2>
          </div>
        </div>
      )}

      <h2>Lead Records</h2>

      <div style={{ display: "flex", gap: "12px", marginBottom: "20px" }}>
        <input
          type="text"
          placeholder="Search customer name or mobile..."
          value={search}
          onChange={(e) => changeSearch(e.target.value)}
          style={{ padding: "10px", width: "280px" }}
        />

        <select
          value={status}
          onChange={(e) => changeStatus(e.target.value)}
          style={{ padding: "10px" }}
        >
          <option value="">All Statuses</option>
          <option value="lost">Lost</option>
          <option value="disbursed">Disbursed</option>
        </select>
      </div>

      {!leads ? (
        <p>Loading leads...</p>
      ) : (
        <>
          <p>Matching leads: {leads.total}</p>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  {["Lead ID", "Customer", "Mobile", "Source", "Amount", "Employment", "Income", "Status"].map((heading) => (
                    <th key={heading} style={{ padding: "12px", borderBottom: "1px solid #ccc", textAlign: "left" }}>
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {leads.items.map((lead) => (
                  <tr key={lead.lead_id}>
                    <td style={{ padding: "12px" }}>{lead.lead_id}</td>

                      <td style={{ padding: "12px" }}>
                        <Link
                          to={`/leads/${lead.lead_id}`}
                          style={{ color: "#2563eb", textDecoration: "none", fontWeight: "bold" }}
                        > 
                          {lead.full_name}
                        </Link>
                      </td>

                      <td style={{ padding: "12px" }}>{lead.mobile}</td>
                      <td style={{ padding: "12px" }}>{lead.source}</td>
                      <td style={{ padding: "12px" }}>₹{lead.requested_amount.toLocaleString("en-IN")}</td>
                      <td style={{ padding: "12px" }}>{lead.employment_type}</td>
                      <td style={{ padding: "12px" }}>{lead.income_band}</td>
                      <td style={{ padding: "12px" }}>{lead.status}</td>
                    </tr>
                ))}

                {leads.items.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ padding: "20px" }}>No leads found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div style={{ display: "flex", gap: "15px", marginTop: "20px", alignItems: "center" }}>
            <button disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - limit))}>
              Previous
            </button>

            <span>
              {leads.total === 0 ? 0 : offset + 1}–{Math.min(offset + limit, leads.total)} of {leads.total}
            </span>

            <button disabled={offset + limit >= leads.total} onClick={() => setOffset(offset + limit)}>
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
}
