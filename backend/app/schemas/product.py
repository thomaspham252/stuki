from datetime import datetime
from typing import List, Optional, Dict
from pydantic import BaseModel, ConfigDict, Field
from app.schemas.category import CategoryResponse, BreadcrumbItem


# --- Product Card & List Schemas ---
class ProductCardColor(BaseModel):
    id: int
    name: str
    hex_code: Optional[str] = None
    thumbnail: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class ProductCardVariant(BaseModel):
    id: int
    color_id: int
    color_name: str
    size: str
    sku: str
    stock: int
    in_stock: bool
    price_override: Optional[float] = None

    model_config = ConfigDict(from_attributes=True)


class ProductCardResponse(BaseModel):
    id: int
    sku: str
    name: str
    slug: str
    base_price: float
    sale_price: Optional[float] = None
    discount_percent: int = 0
    is_new: bool = False
    is_sale: bool = False
    in_stock: bool = True
    cover_image: Optional[str] = None
    colors: List[ProductCardColor] = []
    variants: List[ProductCardVariant] = []

    model_config = ConfigDict(from_attributes=True)


class ProductListResponse(BaseModel):
    items: List[ProductCardResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# --- Product Detail Aggregated Schemas ---
class ProductDetailInfo(BaseModel):
    description: Optional[str] = None
    overview_image: Optional[str] = None
    fabric_title: Optional[str] = None
    fabric_desc: Optional[str] = None
    size_guide_url: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class ProductAttributeItem(BaseModel):
    id: int
    attr_key: str
    attr_value: str
    sort_order: int = 0

    model_config = ConfigDict(from_attributes=True)


class ProductFeatureItem(BaseModel):
    id: int
    group_type: str
    title: str
    icon: Optional[str] = None
    sort_order: int = 0

    model_config = ConfigDict(from_attributes=True)


class ProductImageItem(BaseModel):
    id: int
    url: str
    sort_order: int = 0

    model_config = ConfigDict(from_attributes=True)


class VariantSizeItem(BaseModel):
    variant_id: int
    size: str
    sku: str
    stock: int
    in_stock: bool
    price_override: Optional[float] = None

    model_config = ConfigDict(from_attributes=True)


class ProductColorDetailedItem(BaseModel):
    id: int
    name: str
    hex_code: Optional[str] = None
    thumbnail: Optional[str] = None
    sort_order: int = 0
    images: List[ProductImageItem] = []
    sizes: List[VariantSizeItem] = []

    model_config = ConfigDict(from_attributes=True)


class ProductDetailAggregatedResponse(BaseModel):
    id: int
    sku: str
    slug: str
    name: str
    base_price: float
    sale_price: Optional[float] = None
    status: str
    sold_count: int
    created_at: datetime
    updated_at: datetime

    # Dynamically calculated fields
    discount_percent: int = 0
    is_new: bool = False
    is_sale: bool = False
    in_stock: bool = True

    # Nested aggregated components
    category: CategoryResponse
    breadcrumb: List[BreadcrumbItem] = []
    detail: Optional[ProductDetailInfo] = None
    attributes: List[ProductAttributeItem] = []
    features: Dict[str, List[ProductFeatureItem]] = {"highlight": [], "fabric": []}
    colors: List[ProductColorDetailedItem] = []
    common_images: List[ProductImageItem] = []

    model_config = ConfigDict(from_attributes=True)


# --- Admin Create & Update DTOs ---
class ProductDetailCreateDTO(BaseModel):
    description: Optional[str] = None
    overview_image: Optional[str] = None
    fabric_title: Optional[str] = None
    fabric_desc: Optional[str] = None
    size_guide_url: Optional[str] = None


class ProductAttributeCreateDTO(BaseModel):
    attr_key: str
    attr_value: str
    sort_order: int = 0


class ProductFeatureCreateDTO(BaseModel):
    group_type: str  # highlight or fabric
    title: str
    icon: Optional[str] = None
    sort_order: int = 0


class ProductColorCreateDTO(BaseModel):
    name: str
    hex_code: Optional[str] = None
    thumbnail: Optional[str] = None
    sort_order: int = 0


class ProductImageCreateDTO(BaseModel):
    color_name: Optional[str] = None  # None = common image
    url: str
    sort_order: int = 0


class ProductVariantCreateDTO(BaseModel):
    color_name: str
    size: str
    sku: str
    stock: int = 0
    price_override: Optional[float] = None


class ProductCreateComprehensiveRequest(BaseModel):
    category_id: int
    sku: str
    slug: str
    name: str
    base_price: float
    sale_price: Optional[float] = None
    status: str = "active"
    sold_count: int = 0

    detail: Optional[ProductDetailCreateDTO] = None
    attributes: List[ProductAttributeCreateDTO] = []
    features: List[ProductFeatureCreateDTO] = []
    colors: List[ProductColorCreateDTO] = []
    images: List[ProductImageCreateDTO] = []
    variants: List[ProductVariantCreateDTO] = []


class ProductUpdateComprehensiveRequest(BaseModel):
    category_id: Optional[int] = None
    sku: Optional[str] = None
    slug: Optional[str] = None
    name: Optional[str] = None
    base_price: Optional[float] = None
    sale_price: Optional[float] = None
    status: Optional[str] = None
    sold_count: Optional[int] = None

    detail: Optional[ProductDetailCreateDTO] = None
    attributes: Optional[List[ProductAttributeCreateDTO]] = None
    features: Optional[List[ProductFeatureCreateDTO]] = None
    colors: Optional[List[ProductColorCreateDTO]] = None
    images: Optional[List[ProductImageCreateDTO]] = None
    variants: Optional[List[ProductVariantCreateDTO]] = None


class VariantStockUpdate(BaseModel):
    stock: int = Field(..., ge=0)
