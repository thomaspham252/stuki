import json
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from sqlalchemy.dialects.postgresql import insert as pg_insert
from app.database.session import SessionLocal
from app.models.address import Province, Ward

DATA_FILE = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "../data/vn_provinces_v5_2_0/vn_units.json")
)


def import_locations(data_path: str = DATA_FILE) -> tuple[int, int]:
    with open(data_path, "r", encoding="utf-8") as f:
        provinces_raw = json.load(f)

    province_rows = []
    ward_rows = []

    for p in provinces_raw:
        p_code = str(p["Code"])
        province_rows.append(
            {
                "code": p_code,
                "full_name": p["FullName"],
                "postal_code_prefix": p.get("PostalCodePrefix"),
            }
        )
        for w in p.get("Wards", []):
            ward_rows.append(
                {
                    "code": str(w["Code"]),
                    "province_code": str(w.get("ProvinceCode", p_code)),
                    "full_name": w["FullName"],
                    "postal_code": w.get("PostalCode"),
                }
            )

    db = SessionLocal()
    try:
        if province_rows:
            stmt_p = pg_insert(Province).values(province_rows)
            stmt_p = stmt_p.on_conflict_do_update(
                index_elements=[Province.code],
                set_={
                    "full_name": stmt_p.excluded.full_name,
                    "postal_code_prefix": stmt_p.excluded.postal_code_prefix,
                },
            )
            db.execute(stmt_p)

        # Batch upsert wards
        batch_size = 500
        for i in range(0, len(ward_rows), batch_size):
            batch = ward_rows[i : i + batch_size]
            stmt_w = pg_insert(Ward).values(batch)
            stmt_w = stmt_w.on_conflict_do_update(
                index_elements=[Ward.code],
                set_={
                    "province_code": stmt_w.excluded.province_code,
                    "full_name": stmt_w.excluded.full_name,
                    "postal_code": stmt_w.excluded.postal_code,
                },
            )
            db.execute(stmt_w)

        db.commit()
        total_provinces = db.query(Province).count()
        total_wards = db.query(Ward).count()
        return total_provinces, total_wards
    finally:
        db.close()


if __name__ == "__main__":
    p_count, w_count = import_locations()
    print(f"Imported successfully: {p_count} provinces, {w_count} wards.")
