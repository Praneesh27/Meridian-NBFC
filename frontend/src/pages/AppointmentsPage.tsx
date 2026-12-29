
import { useEffect, useState } from "react";
import { api, apiPost, apiPatch } from "../api/client";

type Appointment = {
  appointment_id: number;
  lead_id: number;
  customer_id: number | null;
  employee_id: number;
  branch_id: number;
  appt_type: string;
  scheduled_at: string;
  status: string;
};

type AppointmentsPageProps = {
  role: string;
  branchId: number;
};

export default function AppointmentsPage({
  role,
  branchId,
}: AppointmentsPageProps) {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [status, setStatus] = useState("");
  const [leadId, setLeadId] = useState("");
  const [apptType, setApptType] = useState("branch_visit");
  const [scheduledAt, setScheduledAt] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadAppointments() {
    try {
      setError("");

      const query = status ? `?status=${status}` : "";

      const data = await api<Appointment[]>(
        `/appointments/${query}`,
        role,
        branchId
      );

      setAppointments(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load appointments"
      );
    }
  }

  useEffect(() => {
    loadAppointments();
  }, [status, role, branchId]);

  async function createAppointment(e: React.FormEvent) {
    e.preventDefault();

    if (loading) return;

    try {
      setLoading(true);
      setError("");
      setMessage("");

      await apiPost<Appointment>(
        "/appointments/",
        role,
        branchId,
        {
          lead_id: Number(leadId),
          appt_type: apptType,
          scheduled_at: new Date(scheduledAt).toISOString(),
        }
      );

      setMessage("Appointment created successfully");
      setLeadId("");
      setScheduledAt("");

      await loadAppointments();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to create appointment"
      );
    } finally {
      setLoading(false);
    }
  }

  async function updateStatus(id: number, newStatus: string) {
    try {
      setError("");
      setMessage("");

      await apiPatch<Appointment>(
        `/appointments/${id}/status`,
        role,
        branchId,
        { status: newStatus }
      );

      setMessage("Appointment status updated");

      await loadAppointments();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to update appointment status"
      );
    }
  }

  return (
    <div>
      <h1>Appointments</h1>
      <p>Manage branch appointments and customer visits.</p>

      {error && <p style={{ color: "red" }}>{error}</p>}
      {message && <p style={{ color: "green" }}>{message}</p>}

      <section style={{ marginBottom: 24 }}>
        <h2>Create Appointment</h2>

        <form onSubmit={createAppointment}>
          <input
            type="number"
            min="1"
            placeholder="Lead ID"
            value={leadId}
            onChange={(e) => setLeadId(e.target.value)}
            required
          />

          <select
            value={apptType}
            onChange={(e) => setApptType(e.target.value)}
          >
            <option value="branch_visit">Branch Visit</option>
            <option value="field_visit">Field Visit</option>
            <option value="call">Call</option>
          </select>

          <input
            type="datetime-local"
            min={new Date().toISOString().slice(0, 16)}
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
            required
          />

          <button type="submit" disabled={loading}>
            {loading ? "Creating..." : "Create Appointment"}
          </button>
        </form>
      </section>

      <section>
        <h2>Appointment List</h2>

        <label>Filter by status: </label>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">All</option>
          <option value="booked">Booked</option>
          <option value="completed">Completed</option>
          <option value="no_show">No Show</option>
          <option value="cancelled">Cancelled</option>
        </select>

        <button onClick={loadAppointments}>Refresh</button>

        <table
          style={{
            width: "100%",
            marginTop: 16,
            borderCollapse: "collapse",
          }}
        >
          <thead>
            <tr>
              <th>ID</th>
              <th>Lead ID</th>
              <th>Type</th>
              <th>Scheduled At</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {appointments.map((a) => (
              <tr key={a.appointment_id}>
                <td>{a.appointment_id}</td>
                <td>{a.lead_id}</td>
                <td>{a.appt_type}</td>
                <td>
                  {new Date(a.scheduled_at).toLocaleString()}
                </td>
                <td>{a.status}</td>

                <td>
                  {a.status === "booked" && (
                    <>
                      <button
                        onClick={() =>
                          updateStatus(a.appointment_id, "completed")
                        }
                      >
                        Complete
                      </button>

                      <button
                        onClick={() =>
                          updateStatus(a.appointment_id, "no_show")
                        }
                      >
                        No Show
                      </button>

                      <button
                        onClick={() =>
                          updateStatus(a.appointment_id, "cancelled")
                        }
                      >
                        Cancel
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}

            {appointments.length === 0 && (
              <tr>
                <td colSpan={6}>No appointments found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
