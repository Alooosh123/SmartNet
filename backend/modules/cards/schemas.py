from pydantic import BaseModel, Field
from typing import Optional

class CardLayout(BaseModel):
    user_x: float = Field(default=0.10, ge=0.02, le=0.65)
    user_y: float = Field(default=0.70, ge=0.08, le=0.92)
    pass_x: float = Field(default=0.10, ge=0.02, le=0.65)
    pass_y: float = Field(default=0.84, ge=0.08, le=0.92)

class CardGenerateRequest(BaseModel):
    count: int
    profile: str
    length: int = 6
    hide_password: bool = False
    card_image: Optional[str] = Field(default=None, max_length=7_000_000)
    card_layout: Optional[CardLayout] = None

class CustomCardItem(BaseModel):
    username: str
    password: str | None = None

class CustomCardsRequest(BaseModel):
    profile: str = "1 Day"
    hide_password: bool = False
    card_image: Optional[str] = Field(default=None, max_length=7_000_000)
    card_layout: Optional[CardLayout] = None
    cards: list[CustomCardItem]

