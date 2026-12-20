"""Send a content-free wake-up. Only the authenticated API returns notice details."""
import json
import logging
import re
from functools import lru_cache

from app.core.config import get_settings

logger = logging.getLogger(__name__)


@lru_cache(maxsize=1)
def _credentials():
    from google.oauth2.service_account import Credentials

    info = json.loads(get_settings().firebase_service_account_json.get_secret_value())
    if not re.fullmatch(r"[a-zA-Z0-9-]+", info["project_id"]):
        raise ValueError("Invalid Firebase project ID")
    return Credentials.from_service_account_info(
        info, scopes=["https://www.googleapis.com/auth/firebase.messaging"]
    )


def send_notice_push(notification_id: str) -> None:
    if not get_settings().firebase_service_account_json.get_secret_value():
        return
    try:
        from google.auth.transport.requests import AuthorizedSession

        credentials = _credentials()
        with AuthorizedSession(credentials, refresh_timeout=5) as client:
            response = client.post(
                f"https://fcm.googleapis.com/v1/projects/{credentials.project_id}/messages:send",
                json={"message": {
                    "topic": "campusfolio_notices",
                    "android": {"priority": "HIGH", "ttl": "3600s"},
                    "data": {"notice_notification_id": notification_id},
                }},
                timeout=8,
            )
            response.raise_for_status()
    except Exception as exc:
        # The notice is already committed. Never expose credentials in error logs.
        logger.warning("Notice push failed (%s). Polling remains active.", type(exc).__name__)
