from pydantic import BaseModel
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.db import get_db
from app.security import require_roles, User

router = APIRouter(prefix="/appointments", tags=["appointments"])


@router.get("/")
def list_appointments(
    user: User = Depends(require_roles("officer", "branch_manager")),
    db: Session = Depends(get_db),
    lead_id: int | None = None,
    status: str | None = None
):
    if user.branch_id is None:
        raise HTTPException(status_code=400, detail="Branch ID is required")

    if status is not None and status not in [
        "booked", "completed", "no_show", "cancelled"
    ]:
        raise HTTPException(status_code=400, detail="Invalid appointment status")

    result = db.execute(text("""
        SELECT appointment_id, lead_id, customer_id, employee_id,
               branch_id, appt_type, scheduled_at, status
        FROM nbfc.appointments
        WHERE branch_id = :branch_id
          AND (CAST(:lead_id AS bigint) IS NULL OR lead_id = :lead_id)
          AND (CAST(:status AS text) IS NULL OR status = :status)
        ORDER BY scheduled_at DESC
        LIMIT 100
    """), {
        "branch_id": user.branch_id,
        "lead_id": lead_id,
        "status": status
    })

    return [dict(row) for row in result.mappings().all()]

class AppointmentCreate(BaseModel):
    lead_id: int
    appt_type: str
    scheduled_at: datetime
class AppointmentStatusUpdate(BaseModel):
    status: str


@router.post("/")
def create_appointment(
    data: AppointmentCreate,
    user: User = Depends(require_roles("officer", "branch_manager")),
    db: Session = Depends(get_db)
):
    if user.branch_id is None:
        raise HTTPException(status_code=400, detail="Branch ID is required")

    if data.appt_type not in ["branch_visit", "field_visit", "call"]:
        raise HTTPException(status_code=400, detail="Invalid appointment type")

    lead = db.execute(text("""
        SELECT lead_id, assigned_to
        FROM nbfc.leads
        WHERE lead_id = :lead_id
    """), {"lead_id": data.lead_id}).mappings().first()

    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")

    if lead["assigned_to"] is None:
        raise HTTPException(status_code=400, detail="Lead has no assigned employee")

    employee = db.execute(text("""
        SELECT employee_id
        FROM nbfc.employees
        WHERE employee_id = :employee_id
          AND branch_id = :branch_id
          AND is_active = true
    """), {
        "employee_id": lead["assigned_to"],
        "branch_id": user.branch_id
    }).mappings().first()

    if not employee:
        raise HTTPException(status_code=404, detail="Lead not found in this branch")

    result = db.execute(text("""
        INSERT INTO nbfc.appointments
        (lead_id, employee_id, branch_id, appt_type, scheduled_at, status)
        VALUES
        (:lead_id, :employee_id, :branch_id, :appt_type, :scheduled_at, 'booked')
        RETURNING appointment_id, lead_id, employee_id,
                  branch_id, appt_type, scheduled_at, status
    """), {
        "lead_id": data.lead_id,
        "employee_id": lead["assigned_to"],
        "branch_id": user.branch_id,
        "appt_type": data.appt_type,
        "scheduled_at": data.scheduled_at
    }).mappings().one()

    db.commit()

    return dict(result)
@router.patch("/{appointment_id}/status")
def update_appointment_status(
    appointment_id: int,
    data: AppointmentStatusUpdate,
    user: User = Depends(require_roles("officer", "branch_manager")),
    db: Session = Depends(get_db)
):
    if user.branch_id is None:
        raise HTTPException(status_code=400, detail="Branch ID is required")

    if data.status not in ["completed", "no_show", "cancelled"]:
        raise HTTPException(status_code=400, detail="Invalid appointment status")

    result = db.execute(text("""
        UPDATE nbfc.appointments
        SET status = :status
        WHERE appointment_id = :appointment_id
          AND branch_id = :branch_id
        RETURNING appointment_id, lead_id, employee_id,
                  branch_id, appt_type, scheduled_at, status
    """), {
        "status": data.status,
        "appointment_id": appointment_id,
        "branch_id": user.branch_id
    }).mappings().first()

    if not result:
        raise HTTPException(status_code=404, detail="Appointment not found")

    db.commit()

    return dict(result)