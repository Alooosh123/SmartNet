from pydantic import BaseModel
from typing import Optional

class CardGenerateRequest(BaseModel):
    count: int
    profile: str
    length: int = 6
    hide_password: bool = False
    card_image: Optional[str] = None

class CustomCardItem(BaseModel):
    username: str
    password: str | None = None

class CustomCardsRequest(BaseModel):
    profile: str = "1 Day"
    hide_password: bool = False
    card_image: Optional[str] = None
    cards: list[CustomCardItem]

