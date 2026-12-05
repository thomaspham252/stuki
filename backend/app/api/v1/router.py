from fastapi import APIRouter
from app.api.v1.endpoints import (
    auth, users, categories, products,
    admin_categories, admin_products, admin_orders, cart,
    locations, addresses, orders, payments
)

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(users.router, prefix="/users", tags=["Profile"])
api_router.include_router(categories.router, prefix="/categories", tags=["Categories"])
api_router.include_router(products.router, prefix="/products", tags=["Products"])
api_router.include_router(cart.router, prefix="/cart", tags=["Cart"])
api_router.include_router(locations.router, prefix="/locations", tags=["Locations"])
api_router.include_router(addresses.router, prefix="/addresses", tags=["Addresses"])
api_router.include_router(orders.router, prefix="/orders", tags=["Orders"])
api_router.include_router(payments.router, prefix="/payments", tags=["Payments"])
api_router.include_router(admin_categories.router, prefix="/admin/categories", tags=["Admin Categories"])
api_router.include_router(admin_products.router, prefix="/admin", tags=["Admin Products"])
api_router.include_router(admin_orders.router, prefix="/admin/orders", tags=["Admin Orders"])
