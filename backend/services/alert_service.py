# ═══════════════════════════════════════════════════════════
# VolunteerOS — Alert Service
# Firebase Cloud Messaging (FCM) real-time push notifications
# Triggered automatically for Critical/High priority needs
# ═══════════════════════════════════════════════════════════

import os
import json
import httpx
from datetime import datetime, timezone
from typing import List, Dict, Any


FCM_SERVER_KEY = os.environ.get("FCM_SERVER_KEY", "")
FCM_URL = "https://fcm.googleapis.com/fcm/send"


class AlertService:

    # ── TRIGGER ALERT FOR NEED ────────────────────────────
    @staticmethod
    async def trigger_need_alert(
        need: Dict[str, Any],
        matching_volunteer_ids: List[str],
        ngo_id: str,
    ) -> Dict:
        """
        Called immediately when a Critical or High need is extracted.
        Sends FCM push to:
          - All matching volunteers in the same district
          - The source NGO
        Auto-escalates to neighboring districts after 2h if no response.
        """
        recipients = matching_volunteer_ids + [ngo_id]
        alert_payload = {
            "trigger_need_id": need.get("id", ""),
            "alert_type":      need.get("priority", "High"),
            "need_title":      need.get("title", ""),
            "district":        need.get("district", ""),
            "families":        need.get("families_affected", 0),
            "recipient_ids":   recipients,
            "channels":        ["in-app", "push"],
            "sent_at":         datetime.now(timezone.utc).isoformat(),
            "read_by":         [],
            "escalated":       False,
        }

        # Send FCM push notifications
        if FCM_SERVER_KEY:
            await AlertService._send_fcm(
                topic=f"district_{need.get('district', 'all').lower().replace(' ', '_')}",
                title=f"🚨 {need.get('priority')} Need — {need.get('district')}",
                body=f"{need.get('title')} · {need.get('families_affected', '?')} families affected",
                data={
                    "need_id":  need.get("id", ""),
                    "priority": need.get("priority", ""),
                    "type":     "need_alert",
                }
            )

        return alert_payload

    # ── SEND FCM MESSAGE ──────────────────────────────────
    @staticmethod
    async def _send_fcm(topic: str, title: str, body: str, data: Dict = None):
        """Send a Firebase Cloud Messaging push notification."""
        payload = {
            "to": f"/topics/{topic}",
            "notification": {
                "title": title,
                "body":  body,
                "icon":  "/icon-192.png",
                "click_action": "https://volunteeros-app.web.app",
            },
            "data": data or {},
            "priority": "high",
        }
        headers = {
            "Authorization": f"key={FCM_SERVER_KEY}",
            "Content-Type":  "application/json",
        }
        try:
            async with httpx.AsyncClient() as client:
                resp = await client.post(FCM_URL, json=payload, headers=headers, timeout=10)
                resp.raise_for_status()
                return resp.json()
        except Exception as e:
            print(f"[FCM] Push failed: {e}")
            return {"error": str(e)}

    # ── SEND TO SPECIFIC VOLUNTEER ────────────────────────
    @staticmethod
    async def notify_volunteer(fcm_token: str, need_title: str, district: str, priority: str):
        """Direct push to a specific volunteer's device token."""
        payload = {
            "to": fcm_token,
            "notification": {
                "title": f"New {priority} need near you",
                "body":  f"{need_title} · {district}",
            },
            "data": {"type": "volunteer_match"},
            "priority": "high",
        }
        headers = {
            "Authorization": f"key={FCM_SERVER_KEY}",
            "Content-Type":  "application/json",
        }
        try:
            async with httpx.AsyncClient() as client:
                resp = await client.post(FCM_URL, json=payload, headers=headers, timeout=10)
                return resp.json()
        except Exception as e:
            return {"error": str(e)}

    # ── ESCALATE ALERT ────────────────────────────────────
    @staticmethod
    async def escalate_alert(alert_id: str, neighboring_districts: List[str]):
        """
        If no volunteer responds within 2h, escalate to neighboring districts.
        Called by a Cloud Scheduler job in production.
        """
        for district in neighboring_districts:
            await AlertService._send_fcm(
                topic=f"district_{district.lower().replace(' ', '_')}",
                title="🔴 Escalated Alert — Volunteer Needed",
                body=f"No response yet from {district}. Urgent help needed nearby.",
                data={"alert_id": alert_id, "type": "escalation"}
            )
        return {"escalated_to": neighboring_districts}
