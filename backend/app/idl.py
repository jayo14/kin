"""Reads the program's Anchor IDL (a copy of ``idl/kin.json``) so that error
codes and event layouts never drift from the program."""

from __future__ import annotations

import base64
import hashlib
import json
import struct
from functools import lru_cache
from pathlib import Path
from typing import Any

from solders.pubkey import Pubkey

IDL_PATH = Path(__file__).with_name("kin_idl.json")

_PRIMITIVES = {
    "u8": struct.Struct("<B"),
    "u16": struct.Struct("<H"),
    "u32": struct.Struct("<I"),
    "u64": struct.Struct("<Q"),
    "i64": struct.Struct("<q"),
    "bool": struct.Struct("<?"),
}


@lru_cache
def load_idl() -> dict[str, Any]:
    return json.loads(IDL_PATH.read_text())


def program_errors() -> list[dict[str, Any]]:
    return [
        {"code": e["code"], "name": e["name"], "message": e.get("msg", e["name"])}
        for e in load_idl()["errors"]
    ]


@lru_cache
def _event_index() -> dict[bytes, tuple[str, list[dict[str, Any]]]]:
    idl = load_idl()
    types = {t["name"]: t for t in idl["types"]}
    index = {}
    for event in idl["events"]:
        disc = bytes(event.get("discriminator") or _discriminator("event", event["name"]))
        index[disc] = (event["name"], types[event["name"]]["type"]["fields"])
    return index


def _discriminator(namespace: str, name: str) -> list[int]:
    return list(hashlib.sha256(f"{namespace}:{name}".encode()).digest()[:8])


def _read(type_: Any, data: bytes, offset: int) -> tuple[Any, int]:
    if type_ == "pubkey":
        return str(Pubkey.from_bytes(data[offset : offset + 32])), offset + 32
    if isinstance(type_, str) and type_ in _PRIMITIVES:
        fmt = _PRIMITIVES[type_]
        return fmt.unpack_from(data, offset)[0], offset + fmt.size
    if isinstance(type_, dict) and "array" in type_:
        inner, length = type_["array"]
        values = []
        for _ in range(length):
            value, offset = _read(inner, data, offset)
            values.append(value)
        return values, offset
    raise ValueError(f"unsupported IDL type: {type_!r}")


def decode_event(data: bytes) -> tuple[str, dict[str, Any]] | None:
    """Decodes one Anchor event payload (discriminator + Borsh fields)."""
    entry = _event_index().get(bytes(data[:8]))
    if entry is None:
        return None
    name, fields = entry
    offset = 8
    values: dict[str, Any] = {}
    try:
        for field in fields:
            values[field["name"]], offset = _read(field["type"], data, offset)
    except (struct.error, ValueError):
        return None
    return name, values


def events_from_logs(logs: list[str], program_id: str) -> list[tuple[str, dict[str, Any]]]:
    """Finds the kin events in a transaction's log messages.

    Anchor's ``emit!`` writes ``Program data: <base64>`` while the program is
    running, so only lines inside a kin invocation are considered.
    """
    events = []
    stack: list[str] = []
    for line in logs:
        parts = line.split()
        if len(parts) >= 4 and parts[0] == "Program" and parts[2] == "invoke":
            stack.append(parts[1])
        elif len(parts) >= 3 and parts[0] == "Program" and parts[2] in ("success", "failed:"):
            if stack:
                stack.pop()
        elif line.startswith("Program data: ") and stack and stack[-1] == program_id:
            try:
                payload = base64.b64decode(line[len("Program data: ") :])
            except ValueError:
                continue
            decoded = decode_event(payload)
            if decoded:
                events.append(decoded)
    return events
