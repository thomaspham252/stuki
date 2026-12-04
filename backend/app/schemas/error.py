from typing import List, Optional
from pydantic import BaseModel
from fastapi import HTTPException


class ErrorItem(BaseModel):
    field: str
    code: str


class ErrorResponse(BaseModel):
    success: bool = False
    errors: List[ErrorItem]


class AppException(HTTPException):
    """
    Standardized Application Exception.
    Returns HTTP error with standard field and code.
    """
    def __init__(
        self,
        status_code: int,
        field: str,
        code: str,
        headers: Optional[dict] = None
    ):
        self.field = field
        self.code = code
        super().__init__(
            status_code=status_code,
            detail=[{"field": field, "code": code}],
            headers=headers
        )
