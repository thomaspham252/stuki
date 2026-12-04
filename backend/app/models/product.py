from sqlalchemy import (
    Column, BigInteger, String, Numeric, Integer, DateTime,
    ForeignKey, Text, CheckConstraint, UniqueConstraint, Index
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database.session import Base


class Product(Base):
    __tablename__ = "product"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    category_id = Column(BigInteger, ForeignKey("category.id"), nullable=False)
    sku = Column(String(50), nullable=False, unique=True)
    slug = Column(String(255), nullable=False, unique=True)
    name = Column(String(255), nullable=False)
    base_price = Column(Numeric(12, 0), nullable=False)
    sale_price = Column(Numeric(12, 0), nullable=True)
    status = Column(String(20), nullable=False, default="active")
    sold_count = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())

    # Table constraints and indexes
    __table_args__ = (
        CheckConstraint("status IN ('active','hidden','out_of_stock')", name="check_product_status"),
        CheckConstraint("sale_price IS NULL OR sale_price <= base_price", name="check_product_sale_price"),
        Index("idx_product_created", "created_at"),
        Index("idx_product_sold", sold_count.desc()),
        Index("idx_product_category", "category_id"),
    )

    # Relationships
    category = relationship("Category", back_populates="products")
    detail = relationship("ProductDetail", back_populates="product", uselist=False, cascade="all, delete-orphan")
    attributes = relationship("ProductAttribute", back_populates="product", cascade="all, delete-orphan", order_by="ProductAttribute.sort_order")
    features = relationship("ProductFeature", back_populates="product", cascade="all, delete-orphan", order_by="ProductFeature.sort_order")
    colors = relationship("ProductColor", back_populates="product", cascade="all, delete-orphan", order_by="ProductColor.sort_order")
    images = relationship("ProductImage", back_populates="product", cascade="all, delete-orphan", order_by="ProductImage.sort_order")
    variants = relationship("ProductVariant", back_populates="product", cascade="all, delete-orphan")


class ProductDetail(Base):
    __tablename__ = "product_detail"

    product_id = Column(BigInteger, ForeignKey("product.id", ondelete="CASCADE"), primary_key=True)
    description = Column(Text, nullable=True)
    overview_image = Column(String(255), nullable=True)
    fabric_title = Column(String(150), nullable=True)
    fabric_desc = Column(Text, nullable=True)
    size_guide_url = Column(String(255), nullable=True)

    product = relationship("Product", back_populates="detail")


class ProductAttribute(Base):
    __tablename__ = "product_attribute"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    product_id = Column(BigInteger, ForeignKey("product.id", ondelete="CASCADE"), nullable=False)
    attr_key = Column(String(100), nullable=False)
    attr_value = Column(String(255), nullable=False)
    sort_order = Column(Integer, nullable=False, default=0)

    product = relationship("Product", back_populates="attributes")


class ProductFeature(Base):
    __tablename__ = "product_feature"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    product_id = Column(BigInteger, ForeignKey("product.id", ondelete="CASCADE"), nullable=False)
    group_type = Column(String(20), nullable=False)
    title = Column(String(100), nullable=False)
    icon = Column(String(100), nullable=True)
    sort_order = Column(Integer, nullable=False, default=0)

    __table_args__ = (
        CheckConstraint("group_type IN ('highlight','fabric')", name="check_product_feature_group_type"),
    )

    product = relationship("Product", back_populates="features")


class ProductColor(Base):
    __tablename__ = "product_color"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    product_id = Column(BigInteger, ForeignKey("product.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(50), nullable=False)
    hex_code = Column(String(7), nullable=True)
    thumbnail = Column(String(255), nullable=True)
    sort_order = Column(Integer, nullable=False, default=0)

    __table_args__ = (
        UniqueConstraint("product_id", "name", name="uq_product_color_product_name"),
    )

    product = relationship("Product", back_populates="colors")
    images = relationship("ProductImage", back_populates="color")
    variants = relationship("ProductVariant", back_populates="color", cascade="all, delete-orphan")


class ProductImage(Base):
    __tablename__ = "product_image"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    product_id = Column(BigInteger, ForeignKey("product.id", ondelete="CASCADE"), nullable=False)
    color_id = Column(BigInteger, ForeignKey("product_color.id", ondelete="SET NULL"), nullable=True)
    url = Column(String(255), nullable=False)
    sort_order = Column(Integer, nullable=False, default=0)

    product = relationship("Product", back_populates="images")
    color = relationship("ProductColor", back_populates="images")


class ProductVariant(Base):
    __tablename__ = "product_variant"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    product_id = Column(BigInteger, ForeignKey("product.id", ondelete="CASCADE"), nullable=False)
    color_id = Column(BigInteger, ForeignKey("product_color.id", ondelete="CASCADE"), nullable=False)
    size = Column(String(10), nullable=False)
    sku = Column(String(60), nullable=False, unique=True)
    stock = Column(Integer, nullable=False, default=0)
    price_override = Column(Numeric(12, 0), nullable=True)

    __table_args__ = (
        CheckConstraint("stock >= 0", name="check_variant_stock"),
        UniqueConstraint("product_id", "color_id", "size", name="uq_product_variant_prod_color_size"),
    )

    product = relationship("Product", back_populates="variants")
    color = relationship("ProductColor", back_populates="variants")
