from sqlalchemy import (
    Column,
    BigInteger,
    Integer,
    String,
    Boolean,
    DateTime,
    ForeignKey,
    Index,
    text,
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database.session import Base


class Province(Base):
    __tablename__ = "provinces"

    code = Column(String(10), primary_key=True)
    full_name = Column(String(255), nullable=False)
    postal_code_prefix = Column(String(50), nullable=True)

    wards = relationship("Ward", back_populates="province")


class Ward(Base):
    __tablename__ = "wards"

    code = Column(String(10), primary_key=True)
    province_code = Column(
        String(10),
        ForeignKey("provinces.code", ondelete="RESTRICT"),
        nullable=False,
    )
    full_name = Column(String(255), nullable=False)
    postal_code = Column(String(20), nullable=True)

    province = relationship("Province", back_populates="wards")

    __table_args__ = (
        Index("idx_wards_province_code", "province_code"),
    )


class UserAddress(Base):
    __tablename__ = "user_addresses"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    recipient_name = Column(String(150), nullable=False)
    phone = Column(String(20), nullable=False)
    address_line = Column(String(255), nullable=False)
    province_code = Column(
        String(10),
        ForeignKey("provinces.code", ondelete="RESTRICT"),
        nullable=False,
    )
    ward_code = Column(
        String(10),
        ForeignKey("wards.code", ondelete="RESTRICT"),
        nullable=False,
    )
    is_default = Column(
        Boolean,
        nullable=False,
        server_default=text("false"),
        default=False,
    )
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )
    updated_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    province = relationship("Province")
    ward = relationship("Ward")
    user = relationship("User")

    __table_args__ = (
        Index("idx_user_addresses_user_id", "user_id"),
        Index(
            "uq_user_addresses_default_per_user",
            "user_id",
            unique=True,
            postgresql_where=text("is_default = true"),
        ),
    )
