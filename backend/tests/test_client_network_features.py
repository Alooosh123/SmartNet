import base64
from io import BytesIO
import pytest
from PIL import Image
from fastapi import HTTPException
from services.client_router_service import approved_ip, service_for_user, bind_router
from services.pdf_generator import generate_cards_pdf
from config.settings import settings


def test_router_assignment_fails_closed(monkeypatch):
    monkeypatch.setattr(settings, "CLIENT_ROUTER_IPS", {"alice":"192.168.50.2", "bob":"192.168.50.3"})
    monkeypatch.setattr(settings, "MIKROTIK_DEMO_MODE", False)
    assert approved_ip("alice", "192.168.50.2") == "192.168.50.2"
    for address in ("192.168.50.3","127.0.0.1","169.254.169.254","8.8.8.8"):
        with pytest.raises(HTTPException):
            approved_ip("alice", address)
    with pytest.raises(HTTPException):
        service_for_user({"role":"client","id":987654,"username":"alice"})


def test_full_card_artwork_pdf():
    image=BytesIO()
    Image.new("RGB",(800,400),"gold").save(image,format="PNG")
    data="data:image/png;base64,"+base64.b64encode(image.getvalue()).decode()
    result=generate_cards_pdf([{"username":"12345678","password":"87654321","profile":"1 Day"}],{"card_image":data,"card_layout":{"user_x":.2,"user_y":.4,"pass_x":.2,"pass_y":.6}})
    assert result.startswith(b"%PDF")
    assert b"/Subtype /Image" in result
