# STUKI E-Commerce - FastAPI Backend Skeleton

Khung cấu trúc thư mục (Boilerplate / Skeleton) chuẩn cho Backend FastAPI.

## Cấu trúc thư mục

```text
backend/
├── app/
│   ├── api/                    # Quản lý routing và versioning
│   │   └── v1/
│   │       └── endpoints/      # Nơi khai báo các file endpoints (auth, products, orders...)
│   ├── core/                   # Cấu hình chung, security, settings
│   │   └── config.py
│   ├── database/               # Khởi tạo kết nối CSDL và session
│   │   └── session.py
│   ├── models/                 # Chứa các SQLAlchemy ORM models (Bảng DB)
│   ├── schemas/                # Chứa các Pydantic schemas (Validation Request/Response)
│   ├── services/               # Chứa business logic, CRUD operations
│   └── main.py                 # File khởi tạo FastAPI app
├── requirements.txt            # Danh sách thư viện cần thiết
├── run.py                      # Script chạy server uvicorn
├── .env.example                # File mẫu biến môi trường
└── README.md
```

## Cách chạy server

```powershell
cd backend
.\.venv\Scripts\python run.py
```

Truy cập:
- Swagger Docs: http://127.0.0.1:8000/docs
- ReDoc: http://127.0.0.1:8000/redoc
