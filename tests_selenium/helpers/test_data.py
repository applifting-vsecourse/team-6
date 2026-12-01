import os
import random
import re
import time

# Override to run the suite against a second instance (another worktree on other ports).
FRONTEND_URL = os.environ.get("FRONTEND_URL", "http://localhost:3050")
BACKEND_URL = os.environ.get("BACKEND_URL", "http://localhost:4050")

_SUPPORT_TS = os.path.join(
    os.path.dirname(__file__), "..", "..", "apps", "frontend", "src", "config", "support.ts"
)


def support_email():
    """The address the app tells people to write to, read from the frontend so it can change."""
    with open(_SUPPORT_TS, encoding="utf-8") as f:
        match = re.search(r'SUPPORT_EMAIL\s*=\s*"([^"]+)"', f.read())
    assert match, "SUPPORT_EMAIL not found in apps/frontend/src/config/support.ts"
    return match.group(1)

SEEDED_USERS = {
    # Member of proposal "Using AI at work" (has voted to start)
    "JAN_NOVAK": {
        "email": "jan.novak@example.com",
        "password": "passwordos",
        "name": "Jan Novák",
    },
    # Member of proposal "Using AI at work" (has voted to start)
    "PETRA_SVOBODOVA": {
        "email": "petra.svobodova@example.com",
        "password": "passwordos",
        "name": "Petra Svobodová",
    },
    # Member of proposal "Using AI at work" (has NOT voted yet)
    "TOMAS_DVORAK": {
        "email": "tomas.dvorak@example.com",
        "password": "passwordos",
        "name": "Tomáš Dvořák",
    },
    # Member of proposal "Using AI at work" (has NOT voted yet)
    "ONDREJ_MAREK": {
        "email": "ondrej.marek@example.com",
        "password": "passwordos",
        "name": "Ondřej Marek",
    },
    # Sole member of proposal "From Excel to Python" (1 of 5)
    "EVA_CERNA": {
        "email": "eva.cerna@example.com",
        "password": "passwordos",
        "name": "Eva Černá",
    },
    # Member of the active kvintet "Frontend craft circle"
    "ANNA_HORAKOVA": {
        "email": "anna.horakova@example.com",
        "password": "passwordos",
        "name": "Anna Horáková",
    },
    # Onboarded user in no kvintet
    "LENKA_MALA": {
        "email": "lenka.mala@example.com",
        "password": "passwordos",
        "name": "Lenka Malá",
    },
    # Onboarded user in no kvintet
    "NATHAN_NEMEC": {
        "email": "nathan.nemec@example.com",
        "password": "passwordos",
        "name": "Nathan Němec",
    },
    # Onboarded user in no kvintet
    "MARTIN_BAMBAS": {
        "email": "martin.bambas@example.com",
        "password": "passwordos",
        "name": "Martin Bambas",
    },
    # Superadmin
    "ADMIN": {
        "email": "admin@example.com",
        "password": "adminpassword",
        "name": "Admin",
    },
}

def generate_random_user(prefix="py-user"):
    unique = f"{int(time.time() * 1000)}-{random.randint(100, 999)}"
    return {
        "email": f"{prefix}-{unique}@example.com",
        "password": "Password123!",
        "name": f"User {unique}",
        "username": f"u{unique.replace('-', '')}",
    }

def generate_random_proposal(prefix="Python Kvintet"):
    unique = f"{int(time.time() * 1000)}"
    return {
        "title": f"{prefix} {unique}",
        "description": f"Automated Selenium test proposal description for {unique}.",
        "category_slugs": ["data-ai"],
        "category_label": "Data a AI",
    }


def in_days(days, hour=18):
    """An ISO 8601 UTC timestamp `days` from now at `hour`:00, as the poll API wants it."""
    from datetime import datetime, timedelta, timezone

    when = datetime.now(timezone.utc) + timedelta(days=days)
    return when.replace(hour=hour, minute=0, second=0, microsecond=0).isoformat().replace("+00:00", "Z")
