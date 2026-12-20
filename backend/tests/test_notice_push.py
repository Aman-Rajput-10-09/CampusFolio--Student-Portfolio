from types import SimpleNamespace
from unittest.mock import MagicMock

from pydantic import SecretStr

from app.services import notice_push


def test_push_signal_has_no_notice_contents(monkeypatch):
    monkeypatch.setattr(notice_push, "get_settings", lambda: SimpleNamespace(firebase_service_account_json=SecretStr("configured")))
    monkeypatch.setattr(notice_push, "_credentials", lambda: SimpleNamespace(project_id="campus-demo"))
    session = MagicMock()
    monkeypatch.setattr("google.auth.transport.requests.AuthorizedSession", session)
    notice_push.send_notice_push("event-id")
    post = session.return_value.__enter__.return_value.post
    assert post.call_count == 1
    assert post.call_args.args[0] == "https://fcm.googleapis.com/v1/projects/campus-demo/messages:send"
    message = post.call_args.kwargs["json"]["message"]
    assert message["topic"] == "campusfolio_notices"
    assert message["data"] == {"notice_notification_id": "event-id"}
    assert message["android"]["priority"] == "HIGH"


def test_push_unavailable_does_not_break_notice(monkeypatch, caplog):
    monkeypatch.setattr(notice_push, "get_settings", lambda: SimpleNamespace(firebase_service_account_json=SecretStr("invalid")))
    notice_push.send_notice_push("event-id")
    assert "Notice push failed" in caplog.text
