from app.core.config import settings
from app.schemas.order import ShippingConfigResponse


class ShippingService:
    """
    Isolated shipping fee calculator (currently flat-rate below threshold;
    designed to be swapped with GHN API in a future phase).
    """

    @staticmethod
    def get_config() -> ShippingConfigResponse:
        return ShippingConfigResponse(
            freeship_threshold=settings.FREESHIP_THRESHOLD,
            default_shipping_fee=settings.DEFAULT_SHIPPING_FEE,
            sepay_enabled=settings.is_sepay_enabled,
        )

    @staticmethod
    def calculate_shipping_fee(subtotal: float) -> float:
        if subtotal >= settings.FREESHIP_THRESHOLD:
            return 0.0
        return float(settings.DEFAULT_SHIPPING_FEE)
