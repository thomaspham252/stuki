# Hướng dẫn Deploy Demo STUKI (Next.js → Vercel, FastAPI → Render, PostgreSQL → Neon)

Tài liệu này hướng dẫn từng bước triển khai bản demo với kiến trúc:
- **Database**: PostgreSQL trên **Neon** (`pool_pre_ping=True`, `pool_recycle=300` đã bật sẵn để tự kết nối lại khi Neon wake từ trạng thái sleep).
- **Backend**: FastAPI trên **Render** (Python `3.11.9`, driver `psycopg2-binary`).
- **Frontend**: Next.js trên **Vercel** (mọi request từ trình duyệt đi qua **Vercel rewrites** `/api/*` → Render nên dùng `COOKIE_SAMESITE=lax`, không cần `SameSite=None`).

> **Lưu ý về ảnh & lưu trữ**: Hiện backend **không** lưu ảnh upload lên ổ đĩa server. Ảnh sản phẩm dùng URL ngoài lưu trong DB, còn banner tĩnh nằm trong `public/images/` của Next.js, nên không bị mất ảnh khi Render khởi động lại.

---

## Bước 1: Tạo PostgreSQL trên Neon

1. Tạo project mới trên [Neon](https://neon.tech) (ví dụ chọn region Singapore `ap-southeast-1`).
2. Copy chuỗi kết nối **Connection string** dạng:
   ```text
   postgresql://<USER>:<PASSWORD>@<HOST>/<DB_NAME>?sslmode=require
   ```
   *(Lưu ý: SQLAlchemy + `psycopg2-binary` dùng tốt trực tiếp với `postgresql://...` của Neon; hệ thống cũng tự chuẩn hóa nếu chuỗi bắt đầu bằng `postgres://`.)*

---

## Bước 2: Chạy Migration, Import Địa chỉ & Seed Sản phẩm từ máy cá nhân

Chạy trực tiếp từ máy của bạn trỏ tới Neon (không cần Render Shell, và **không** chép dữ liệu khách hàng/đơn hàng từ máy local lên):

Mở PowerShell tại thư mục `backend` và kích hoạt virtualenv:
```powershell
cd backend
.\.venv\Scripts\Activate.ps1
$env:DATABASE_URL="postgresql://<USER>:<PASSWORD>@<HOST>/<DB_NAME>?sslmode=require"
```

1. **Tạo bảng (Alembic migration)**:
   ```powershell
   alembic upgrade head
   ```
2. **Import danh mục tỉnh/thành & phường/xã Việt Nam** (`app/scripts/import_locations.py` đọc từ `app/data/vn_provinces_v5_2_0/vn_units.json`, chạy lại nhiều lần không trùng):
   ```powershell
   python -m app.scripts.import_locations
   ```
3. **Seed danh mục & sản phẩm mẫu** (`app/scripts/seed_products.py`, kiểm tra `slug`/`sku` trước khi thêm nên chạy lại nhiều lần không bị trùng):
   ```powershell
   python -m app.scripts.seed_products
   ```

---

## Bước 3: Tạo tài khoản Admin trên database mới

Sau khi deploy xong (hoặc sau khi chạy `alembic upgrade head`):
1. Vào trang đăng ký trên website demo (`/register`) và đăng ký một tài khoản bằng email/SĐT của bạn.
2. Mở **Neon Console → SQL Editor** và chạy câu lệnh sau (thay `admin@example.com` bằng email bạn vừa đăng ký):
   ```sql
   UPDATE users
   SET role = 'admin'
   WHERE id = (
     SELECT user_id
     FROM user_identities
     WHERE provider = 'email' AND identifier = 'admin@example.com'
   );
   ```
3. Kiểm tra lại bằng:
   ```sql
   SELECT u.id, u.role, u.status, ui.identifier
   FROM users u
   JOIN user_identities ui ON ui.user_id = u.id
   WHERE ui.identifier = 'admin@example.com';
   ```
4. Đăng xuất và đăng nhập lại trên web, sau đó truy cập `/admin/orders`.

---

## Bước 4: Deploy FastAPI lên Render

1. Tạo **New Web Service** trên [Render](https://render.com) kết nối repo GitHub.
2. Cấu hình dịch vụ:
   - **Root Directory**: `backend`
   - **Runtime**: Python (`3.11.9` được cố định trong `backend/.python-version`)
   - **Build Command**:
     ```bash
     pip install -r requirements.txt && alembic upgrade head
     ```
   - **Start Command**:
     ```bash
     uvicorn app.main:app --host 0.0.0.0 --port $PORT
     ```
3. Khai báo **Environment Variables** trên Render *(không điền giá trị mẫu yếu)*:

| Biến | Bắt buộc | Mô tả |
| --- | --- | --- |
| `ENV` | Có | Đặt là `production` (bật kiểm tra khóa bảo mật khi khởi động) |
| `DATABASE_URL` | Có | Chuỗi PostgreSQL Neon (`postgresql://...?sslmode=require`) |
| `SECRET_KEY` | Có | Chuỗi ngẫu nhiên >= 32 ký tự để ký JWT |
| `ADMIN_API_KEY` | Có | Khóa bí mật riêng cho admin |
| `COOKIE_SECURE` | Có | Đặt là `true` |
| `COOKIE_SAMESITE` | Có | Đặt là `lax` |
| `CORS_ORIGINS` | Có | JSON array domain Vercel, ví dụ `["https://stuki-demo.vercel.app"]` |
| `GOOGLE_CLIENT_ID` | Tùy chọn | Client ID từ Google Cloud Console |
| `SEPAY_BANK_CODE` | Tùy chọn | Mã ngân hàng (ví dụ `BIDV`, `MB`, `VCB`...) |
| `SEPAY_ACCOUNT_NUMBER` | Tùy chọn | Số tài khoản nhận chuyển khoản |
| `SEPAY_ACCOUNT_NAME` | Tùy chọn | Tên chủ tài khoản |
| `SEPAY_API_KEY` | Tùy chọn | API Key webhook từ SePay |

> **Lưu ý về SePay**:
> - Nếu **để trống cả 4 biến `SEPAY_*`**, backend tự tắt SePay và giao diện `/checkout` chỉ hiển thị **COD**.
> - Nếu **chỉ khai báo 1 vài biến trong 4 biến `SEPAY_*`**, backend sẽ báo lỗi cấu hình và từ chối khởi động.

---

## Bước 5: Deploy Next.js lên Vercel

1. Import repo vào [Vercel](https://vercel.com) (Root Directory: `.`).
2. **Build Command**: `npm run build` (mặc định Next.js).
3. Khai báo **Environment Variables** trên Vercel:

| Biến | Bắt buộc | Mô tả |
| --- | --- | --- |
| `BACKEND_URL` | Có | URL Render của FastAPI, ví dụ `https://stuki-api.onrender.com` (dùng cho `rewrites()` trong `next.config.ts`) |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Tùy chọn | Trùng với `GOOGLE_CLIENT_ID` ở backend |

> **Kiểm tra cookie & rewrites**: Trình duyệt chỉ gọi các đường dẫn tương đối `/api/...` trên chính domain Vercel, sau đó Vercel rewrite sang `BACKEND_URL`. Vì cùng origin nên cookie `access_token` (`HttpOnly`, `SameSite=Lax`, `Secure`) hoạt động ổn định trên mọi trình duyệt kể cả Safari/iOS.

---

## Bước 6: Cập nhật Google OAuth & SePay (nếu dùng)

1. **Google Cloud Console**:
   - Vào **APIs & Services → Credentials → OAuth 2.0 Client IDs**.
   - Tại **Authorized JavaScript origins**, thêm domain Vercel mới:
     - `https://<ten-app>.vercel.app`
     - *(và custom domain nếu có)*
2. **SePay Dashboard** *(nếu bật đủ 4 biến `SEPAY_*`)*:
   - Cấu hình Webhook URL trỏ về:
     `https://<ten-service-render>.onrender.com/api/v1/payments/sepay/webhook`
   - Kiểu xác thực: `Apikey <SEPAY_API_KEY>`.

---

## Bước 7: Kiểm tra nhanh sau khi deploy

- [ ] Trang chủ `/` tải được danh sách sản phẩm mẫu từ Neon.
- [ ] Trang `/checkout` tải được danh sách tỉnh/phường Việt Nam và hiển thị đúng phương thức thanh toán (COD, hoặc cả SePay nếu đã cấu hình đủ 4 biến).
- [ ] Đăng nhập tài khoản thường + đăng nhập Google hoạt động, giữ được phiên khi tải lại trang.
- [ ] Tài khoản `admin` truy cập được `/admin/orders` và đổi trạng thái đơn thành công.
