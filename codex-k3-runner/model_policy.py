"""Project routing. Keep replays stable across processes and retries."""
import hashlib

FLASH = "k3.2-flash"
PRO = "k3.1-pro"
RESERVE = "k3"
EFFORT = "high"
FLASH_PERCENT = 70
REVIEW_PERCENT = 10
ROUTING = {
    **dict.fromkeys(("research", "sources", "draft", "polish", "cleanup", "dedup"), FLASH),
    **dict.fromkeys(("fact-check", "source-review", "map", "route", "safety",
                     "editorial", "text-eval", "visual-eval"), PRO),
}


def bucket(phase, purpose):
    digest = hashlib.sha256(f"{purpose}/{phase}".encode()).digest()
    return int.from_bytes(digest[:8], "big") % 100


def select(phase, task=None, explicit=None):
    if explicit:
        return explicit
    if task:
        return ROUTING[task]
    name = phase.removeprefix("collab-").removeprefix("parallel-")
    for model in (PRO, FLASH):
        if any(f"-{tag}-" in f"-{name}-" for tag, owner in ROUTING.items() if owner == model):
            return model
    if phase.startswith("parallel-"):
        return FLASH
    return FLASH if bucket(phase, "primary") < FLASH_PERCENT else PRO


def sampled(phase):
    return bucket(phase, "blind") < REVIEW_PERCENT


def migrate_session(state, model, requested):
    if requested and (state.get("model") != model or requested != state.get("session_id")):
        raise SystemExit("Cannot verify the requested session belongs to the selected model")
    if state.get("model") != model:
        state.pop("session_id", None)
