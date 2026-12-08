from io import BytesIO
from types import SimpleNamespace

import pytest
from PIL import Image
from fastapi import HTTPException
from api.routes.cards import generate_custom_cards, CustomCardsRequest, CustomCardItem
from modules.cards.service import card_batch_limit
from utils.image_validation import validate_image


def test_card_plan_limit():
    assert card_batch_limit("client", "monthly") == 0
    assert card_batch_limit("client", "semi_annual") == 100
    assert card_batch_limit("client", "annual") == 1000
    assert card_batch_limit("admin", "monthly") == 1000


@pytest.mark.asyncio
async def test_custom_card_plan_limit_is_checked_before_router_call():
    req = CustomCardsRequest(cards=[CustomCardItem(username=str(i)) for i in range(101)])
    with pytest.raises(HTTPException) as error:
        await generate_custom_cards(req, {"role":"client", "obj":SimpleNamespace(plan="semi_annual")}, None)
    assert error.value.status_code == 400


def test_uploaded_image_format_matches_mime():
    buffer = BytesIO()
    Image.new("RGB", (4, 4)).save(buffer, format="PNG")
    validate_image(buffer.getvalue(), "image/png")
    with pytest.raises(ValueError):
        validate_image(buffer.getvalue(), "image/jpeg")
    with pytest.raises(ValueError):
        validate_image(b"x" * (5 * 1024 * 1024 + 1), "image/png")
