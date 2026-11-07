#!/usr/bin/env python3
"""Configure the HTTP entrypoint without touching business data or secrets."""
import argparse
import datetime
import ipaddress
import json
import os
from pathlib import Path
import re
import socket
import sys
import tempfile
from urllib.parse import urlsplit


def setting(text, key, default=""):
    result = default
    for line in text.splitlines():
        match = re.match(r"^\s*(?:export\s+)?" + re.escape(key) + r"\s*=(.*)$", line)
        if not match:
            continue
        value = match[1].strip()
        if value.startswith(("'", '"')):
            end = value.find(value[0], 1)
            if end < 0 or (value[end + 1:].strip() and not value[end + 1:].strip().startswith("#")):
                raise ValueError(key + " must be a literal dotenv value")
            value = value[1:end]
        else:
            value = re.split(r"\s+#", value, maxsplit=1)[0].strip()
        if any(char in value for char in ("$", "`", "\\")):
            raise ValueError(key + " must not contain variable or command expansion")
        result = value
    return result


def overlaps(left, right):
    # IPv6 wildcard may reserve IPv4 too; err on the side of avoiding a bind.
    if left == "::" or right == "::":
        return True
    a, b = ipaddress.ip_address(left), ipaddress.ip_address(right)
    return a.version == b.version and (a.is_unspecified or b.is_unspecified or a == b)


def choose_port(bind, start, containers, project, own_ids):
    bindings = []
    for container in containers:
        own = (container.get("id") in own_ids and container.get("project") == project
               and container.get("service") in ("web", "caddy"))
        for endpoint, mappings in (container.get("ports") or {}).items():
            if not endpoint.endswith("/tcp"):
                continue
            for mapping in mappings or []:
                bindings.append((int(mapping["HostPort"]), mapping.get("HostIp") or "0.0.0.0", own and endpoint == "80/tcp"))
    # BaoTa panel, web, database and passive FTP ports stay with the host.
    reserved = {20, 21, 22, 80, 443, 888, 8888, 1233, 1750, 1777, 3000, 3001, 3306, 5000, 15601}
    for port in range(start, min(start + 100, 65536)):
        if port in reserved or 39000 <= port <= 40000:
            continue
        matching = [(address, own) for number, address, own in bindings if number == port and overlaps(address, bind)]
        if any(not own for _, own in matching):
            continue
        # A same-service binding is reusable only when its host bind is exactly
        # unchanged. Docker may reserve wildcard NAT ports without a socket
        # visible to the probe, so a changed bind address must move elsewhere.
        if matching and not any(own and address == bind for address, own in matching):
            continue
        # An unchanged running HTTP entrypoint legitimately owns its existing socket.
        # Never exempt another project's containers or an expanded bind address.
        if any(own and address == bind for address, own in matching):
            return port
        family = socket.AF_INET6 if ipaddress.ip_address(bind).version == 6 else socket.AF_INET
        try:
            with socket.socket(family, socket.SOCK_STREAM) as probe:
                probe.bind((bind, port))
        except OSError as error:
            if error.errno == 98 or error.errno == 48:  # EADDRINUSE: Linux / macOS
                continue
            raise ValueError("Cannot probe HTTP bind address: " + str(error)) from error
        return port
    raise ValueError("No available HTTP port among the next 100 candidates; configure HTTP_PORT explicitly")


def configure(path, project, own_ids, containers, start_after=None):
    if path.is_symlink() or not path.is_file():
        raise ValueError("Deployment env must be a regular file, not a symlink")
    original = path.read_text()
    origin = setting(original, "PUBLIC_BASE_URL", "http://localhost:18080").rstrip("/")
    parsed = urlsplit(origin)
    if (parsed.scheme not in ("http", "https") or not parsed.hostname or parsed.username is not None
            or parsed.password is not None or parsed.path or parsed.query or parsed.fragment
            or re.search(r"[\s$`\\]", origin)):
        raise ValueError("PUBLIC_BASE_URL must be an HTTP origin without credentials, path, query or fragment")
    host = parsed.hostname
    if ":" in host:
        ipaddress.IPv6Address(host)
        host = "[" + host + "]"
    elif not re.fullmatch(r"[A-Za-z0-9.-]+", host):
        raise ValueError("Invalid PUBLIC_BASE_URL hostname")
    url_port = parsed.port  # Validate even a legacy HTTPS URL's port.
    raw_port = setting(original, "HTTP_PORT", str((url_port or 80) if parsed.scheme == "http" else 18080))
    if not re.fullmatch(r"[0-9]{1,5}", raw_port) or not 1 <= int(raw_port) <= 65535:
        raise ValueError("HTTP_PORT must be 1..65535")
    preferred = int(raw_port)
    bind_address = ipaddress.ip_address(setting(original, "HTTP_BIND_ADDRESS", "0.0.0.0"))
    if bind_address.version != 4:
        raise ValueError("HTTP_BIND_ADDRESS must be IPv4 for Docker host-port publishing")
    bind = str(bind_address)
    start = max(preferred, start_after + 1) if start_after is not None else preferred
    port = choose_port(bind, start, containers, project, own_ids)
    url = "http://" + host + (":" + str(port) if port != 80 else "")
    changes = {"PUBLIC_BASE_URL": url, "HTTP_PORT": str(port), "HTTP_BIND_ADDRESS": bind, "COOKIE_SECURE": "false"}
    legacy = {"CADDY_SITE_ADDRESS", "HTTPS_PORT", "HTTPS_BIND_ADDRESS"}
    lines, seen = [], set()
    for line in original.splitlines():
        match = re.match(r"^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=", line)
        key = match[1] if match else None
        if key in legacy:
            continue
        if key in changes:
            if key not in seen:
                lines.append(key + "=" + changes[key])
                seen.add(key)
        else:
            lines.append(line)
    lines.extend(key + "=" + value for key, value in changes.items() if key not in seen)
    updated = "\n".join(lines) + "\n"
    if updated != original:
        stamp = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")
        backup = path.with_name(path.name + ".http-backup." + stamp)
        with backup.open("xb") as target:
            os.chmod(backup, 0o600)
            target.write(original.encode())
        descriptor, temporary = tempfile.mkstemp(prefix=path.name + ".http.", dir=path.parent)
        try:
            with os.fdopen(descriptor, "w") as target:
                target.write(updated)
                target.flush()
                os.fsync(target.fileno())
            os.chmod(temporary, 0o600)
            if path.read_text() != original:
                raise ValueError("Env changed concurrently; no configuration was overwritten. Rerun the installer")
            os.replace(temporary, path)
        finally:
            if os.path.exists(temporary):
                os.unlink(temporary)
        print("HTTP configuration updated atomically; previous env backed up: " + str(backup))
    if port != preferred:
        print("HTTP port " + str(preferred) + " is unavailable; selected " + str(port) + " without stopping other services.")
    print("HTTP entrypoint: " + url + " (host TCP " + str(port) + "; no HTTPS/443 listener).")
    return port, url


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--env-file", type=Path, required=True)
    parser.add_argument("--project", required=True)
    parser.add_argument("--self-container", action="append", default=[])
    parser.add_argument("--start-after", type=int)
    arguments = parser.parse_args()
    try:
        containers = [json.loads(line) for line in sys.stdin if line.strip()]
        configure(arguments.env_file, arguments.project, set(arguments.self_container), containers, arguments.start_after)
    except (ValueError, OSError, KeyError, TypeError) as error:
        print("HTTP configuration failed: " + str(error), file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
