"""Load KEY=VALUE lines from the project's .env into os.environ (existing env vars win).

Lets local runs pick up ANTHROPIC_API_KEY etc. without exporting them; in GitHub Actions
the variables come from repository secrets and there is no .env file.
"""
import os
from pathlib import Path


def load_env() -> None:
    path = Path(__file__).resolve().parent.parent / ".env"
    if not path.exists():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        value = value.strip().strip('"').strip("'")
        if value:
            os.environ.setdefault(key.strip(), value)
