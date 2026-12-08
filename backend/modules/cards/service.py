"""Deterministic business policies for hotspot card batches."""

def card_batch_limit(role: str, plan: str) -> int:
    if role == "admin" or plan == "annual":
        return 1000
    if plan == "semi_annual":
        return 100
    return 0
