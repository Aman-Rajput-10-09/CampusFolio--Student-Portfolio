"""Real-time notification persistence and in-process SSE broadcaster."""
import asyncio
from datetime import datetime, timezone
from typing import Any

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.notification import Notification, NotificationRead


def _utc(value: datetime) -> datetime:
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value.astimezone(timezone.utc)


def _serialize(n: Notification, is_read: bool = False) -> dict[str, Any]:
    return {
        "id": n.id,
        "kind": n.kind,
        "title": n.title,
        "message": n.message,
        "link": n.link,
        "is_read": is_read,
        "created_at": _utc(n.created_at).isoformat(),
    }


class NotificationBroker:
    """Lightweight async pub/sub hub for SSE listeners."""

    def __init__(self) -> None:
        self._subscribers: dict[str, set[asyncio.Queue[dict[str, Any] | None]]] = {}
        self._roles: dict[str, str] = {}
        self.shutting_down: bool = False

    def reset(self) -> None:
        self.shutting_down = False

    def shutdown(self) -> None:
        """Wake and terminate all open SSE streams so uvicorn --reload never hangs."""
        self.shutting_down = True
        for queues in list(self._subscribers.values()):
            for q in list(queues):
                try:
                    q.put_nowait(None)
                except asyncio.QueueFull:
                    pass
        self._subscribers.clear()
        self._roles.clear()

    def subscribe(self, user_id: str, role: str | None = None) -> asyncio.Queue[dict[str, Any] | None]:
        queue: asyncio.Queue[dict[str, Any] | None] = asyncio.Queue(maxsize=50)
        self._subscribers.setdefault(user_id, set()).add(queue)
        if role:
            self._roles[user_id] = role
        return queue

    def unsubscribe(self, user_id: str, queue: asyncio.Queue[dict[str, Any] | None]) -> None:
        conns = self._subscribers.get(user_id)
        if not conns:
            return
        conns.discard(queue)
        if not conns:
            self._subscribers.pop(user_id, None)
            self._roles.pop(user_id, None)

    def broadcast(
        self,
        event: dict[str, Any],
        exclude_user_id: str | None = None,
        target_role: str | None = None,
    ) -> None:
        for uid, queues in list(self._subscribers.items()):
            if exclude_user_id and uid == exclude_user_id:
                continue
            if target_role and self._roles.get(uid) != target_role:
                continue
            for q in list(queues):
                try:
                    q.put_nowait(event)
                except asyncio.QueueFull:
                    pass


broker = NotificationBroker()


async def publish_notification(
    db: AsyncSession,
    *,
    kind: str,
    title: str,
    message: str,
    link: str,
    actor_id: str | None = None,
    target_role: str | None = None,
) -> Notification:
    notification = Notification(
        kind=kind,
        title=title.strip()[:220],
        message=message.strip()[:500],
        link=link,
        actor_id=actor_id,
        target_role=target_role,
    )
    db.add(notification)
    await db.commit()
    await db.refresh(notification)
    broker.broadcast(
        _serialize(notification, is_read=False),
        exclude_user_id=actor_id,
        target_role=target_role,
    )
    return notification


async def list_notifications_for_user(
    db: AsyncSession,
    user_id: str,
    role: str | None = None,
    limit: int = 20,
) -> dict[str, Any]:
    not_self = or_(Notification.actor_id.is_(None), Notification.actor_id != user_id)
    role_filter = (
        or_(Notification.target_role.is_(None), Notification.target_role == role)
        if role
        else Notification.target_role.is_(None)
    )
    rows = list(
        (
            await db.execute(
                select(Notification)
                .where(not_self, role_filter)
                .order_by(Notification.created_at.desc(), Notification.id.desc())
                .limit(limit)
            )
        )
        .scalars()
        .all()
    )
    read_ids = set(
        (
            await db.execute(
                select(NotificationRead.notification_id).where(
                    NotificationRead.user_id == user_id
                )
            )
        )
        .scalars()
        .all()
    )
    total_visible = (
        await db.execute(select(func.count(Notification.id)).where(not_self, role_filter))
    ).scalar_one()
    total_read = (
        await db.execute(
            select(func.count(NotificationRead.notification_id))
            .join(Notification, Notification.id == NotificationRead.notification_id)
            .where(NotificationRead.user_id == user_id, not_self, role_filter)
        )
    ).scalar_one()

    return {
        "items": [_serialize(n, is_read=n.id in read_ids) for n in rows],
        "unread_count": max(0, int(total_visible) - int(total_read)),
    }


async def mark_notification_read(
    db: AsyncSession,
    user_id: str,
    notification_id: str,
) -> None:
    existing = await db.get(NotificationRead, (notification_id, user_id))
    if existing is None:
        exists_notif = await db.get(Notification, notification_id)
        if exists_notif is not None:
            db.add(NotificationRead(notification_id=notification_id, user_id=user_id))
            await db.commit()


async def mark_all_notifications_read(
    db: AsyncSession,
    user_id: str,
    role: str | None = None,
) -> None:
    not_self = or_(Notification.actor_id.is_(None), Notification.actor_id != user_id)
    role_filter = (
        or_(Notification.target_role.is_(None), Notification.target_role == role)
        if role
        else Notification.target_role.is_(None)
    )
    all_ids = set(
        (await db.execute(select(Notification.id).where(not_self, role_filter))).scalars().all()
    )
    read_ids = set(
        (
            await db.execute(
                select(NotificationRead.notification_id).where(
                    NotificationRead.user_id == user_id
                )
            )
        )
        .scalars()
        .all()
    )
    unread_ids = all_ids - read_ids
    for nid in unread_ids:
        db.add(NotificationRead(notification_id=nid, user_id=user_id))
    if unread_ids:
        await db.commit()
