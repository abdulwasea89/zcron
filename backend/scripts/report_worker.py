"""Run only the owner report schedule for local development."""

from celery.schedules import crontab

from app.workers.celery_app import celery_app

celery_app.conf.beat_schedule = {
    "local-owner-report": {"task": "owner.daily_briefing", "schedule": crontab(minute="*")},
}
celery_app.conf.task_default_queue = "acron_local_reports"
