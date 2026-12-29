
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/client";

type Lead = {
  lead_id: number;
  created_at: string;
  source: string;
  full_name: string;
  mobile: string;
  email: string;
  pincode: string;
  requested_amount: number;
  employment_type: string;
  income_band: string;
  status: string;
  conversion_score: number | null;
  assigned_to: number;
};

export default function LeadDetailsPage() {
  const { leadId } = useParams();
  const [lead, setLead] = useState<Lead | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!leadId) return;

    api<Lead>(`/leads/${leadId}`, "officer", 1)
      .then(setLead)
      .catch((err) => setError(err.message));
  }, [leadId]);

  if (error) return <p>Error: {error}</p>;
  if (!lead) return <p>Loading customer details...</p>;

  const details = [
    ["Lead ID", lead.lead_id],
    ["Mobile", lead.mobile],
    ["Email", lead.email],
    ["Pincode", lead.pincode],
    ["Source", lead.source],
    ["Employment Type", lead.employment_type],
    ["Income Band", lead.income_band],
    ["Assigned Employee", lead.assigned_to],
    ["Conversion Score", lead.conversion_score ?? "Not available"],
    ["Created At", new Date(lead.created_at).toLocaleString()]
  ];

  return (
    <div style={{ padding: "24px" }}>
      <Link to="/pipeline">← Back to Pipeline</Link>

      <div style={{
        marginTop: "20px",
        padding: "25px",
        background: "#f1f5f9",
        borderRadius: "12px"
      }}>
        <h1>{lead.full_name}</h1>
        <p>Customer Lead Profile</p>

        <span style={{
          background: lead.status === "disbursed" ? "#dcfce7" : "#fee2e2",
          padding: "7px 14px",
          borderRadius: "20px"
        }}>
          {lead.status.toUpperCase()}
        </span>

        <h2 style={{ marginTop: "25px" }}>
          Requested Amount: ₹{lead.requested_amount.toLocaleString("en-IN")}
        </h2>
      </div>

      <h2 style={{ marginTop: "30px" }}>Customer Information</h2>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
        gap: "15px"
      }}>
        {details.map(([label, value]) => (
          <div key={label} style={{
            padding: "18px",
            border: "1px solid #ddd",
            borderRadius: "8px"
          }}>
            <p style={{ color: "#64748b", margin: 0 }}>{label}</p>
            <h3 style={{ marginBottom: 0 }}>{value}</h3>
          </div>
        ))}
      </div>
    </div>
  );
}
