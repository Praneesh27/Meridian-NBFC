
from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.db import get_db
from app.security import require_roles, User

router = APIRouter(prefix="/leads", tags=["leads"])


@router.get("/")
def list_leads(
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    search: str = Query("", max_length=100),
    status: str = Query("", max_length=30),
    user: User = Depends(require_roles("officer", "branch_manager")),
    db: Session = Depends(get_db)
):
    if user.branch_id is None:
        raise HTTPException(status_code=400, detail="Branch ID is required")

    conditions = ["e.branch_id = :branch_id"]

    params = {
        "branch_id": user.branch_id,
        "limit": limit,
        "offset": offset
    }

    if search.strip():
        conditions.append(
            "(l.full_name ILIKE :search OR l.mobile ILIKE :search)"
        )
        params["search"] = f"%{search.strip()}%"

    if status.strip():
        conditions.append("LOWER(l.status) = LOWER(:status)")
        params["status"] = status.strip()

    where_clause = " AND ".join(conditions)

    result = db.execute(text(f"""
        SELECT l.lead_id, l.created_at, l.source, l.full_name,
               l.mobile, l.email, l.pincode, l.requested_amount,
               l.employment_type, l.income_band, l.status,
               l.conversion_score, l.assigned_to
        FROM nbfc.leads l
        JOIN nbfc.employees e ON l.assigned_to = e.employee_id
        WHERE {where_clause}
        ORDER BY l.created_at DESC, l.lead_id DESC
        LIMIT :limit OFFSET :offset
    """), params)

    rows = [dict(row) for row in result.mappings().all()]

    total = db.execute(text(f"""
        SELECT COUNT(*)
        FROM nbfc.leads l
        JOIN nbfc.employees e ON l.assigned_to = e.employee_id
        WHERE {where_clause}
    """), params).scalar_one()

    return {
        "items": rows,
        "total": total,
        "limit": limit,
        "offset": offset,
        "branch_id": user.branch_id
    }


# Keep summary BEFORE the dynamic lead_id route
@router.get("/summary")
def lead_summary(
    user: User = Depends(require_roles("officer", "branch_manager")),
    db: Session = Depends(get_db)
):
    if user.branch_id is None:
        raise HTTPException(status_code=400, detail="Branch ID is required")

    result = db.execute(text("""
        SELECT l.status, COUNT(*) AS total
        FROM nbfc.leads l
        JOIN nbfc.employees e ON l.assigned_to = e.employee_id
        WHERE e.branch_id = :branch_id
        GROUP BY l.status
    """), {"branch_id": user.branch_id})

    status_counts = {
        row["status"]: row["total"]
        for row in result.mappings().all()
    }

    return {
        "branch_id": user.branch_id,
        "total_leads": sum(status_counts.values()),
        "status_counts": status_counts
    }


@router.get("/{lead_id}")
def get_lead(
    lead_id: int,
    user: User = Depends(require_roles("officer", "branch_manager")),
    db: Session = Depends(get_db)
):
    if user.branch_id is None:
        raise HTTPException(status_code=400, detail="Branch ID is required")

    result = db.execute(text("""
        SELECT l.lead_id, l.created_at, l.source, l.full_name,
               l.mobile, l.email, l.pincode, l.requested_amount,
               l.employment_type, l.income_band, l.status,
               l.conversion_score, l.assigned_to
        FROM nbfc.leads l
        JOIN nbfc.employees e ON l.assigned_to = e.employee_id
        WHERE l.lead_id = :lead_id
          AND e.branch_id = :branch_id
    """), {
        "lead_id": lead_id,
        "branch_id": user.branch_id
    })

    lead = result.mappings().first()

    if lead is None:
        raise HTTPException(status_code=404, detail="Lead not found")

    return dict(lead)
