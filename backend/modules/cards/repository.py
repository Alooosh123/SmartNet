"""Ownership-scoped persistence queries for card batches."""
from sqlalchemy import select
from database.models import CardBatch


def visible_batches(user):
    query = select(CardBatch)
    if user.get("role") != "admin":
        query = query.where(CardBatch.owner_username == user.get("username"))
    return query


async def list_visible_batches(db, user):
    result = await db.execute(visible_batches(user).order_by(CardBatch.id.desc()))
    return result.scalars().all()


async def get_visible_batch(db, user, batch_id):
    result = await db.execute(visible_batches(user).where(CardBatch.id == batch_id))
    return result.scalars().first()
