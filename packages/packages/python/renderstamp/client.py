"""RenderStamp Python client, Instant URL signer, and webhook verifier."""

from __future__ import annotations

import hashlib
import hmac
import json
import math
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Mapping, Optional

DEFAULT_BASE_URL = "https://renderstamp.com"
DEFAULT_TIMEOUT = 30.0
DEFAULT_MAX_RETRIES = 2
DEFAULT_WEBHOOK_TOLERANCE_SECONDS = 300
_INSTANT_RESERVED_PARAMS = frozenset({"ws", "sig", "exp", "version", "data", "bk"})


class RenderStampError(Exception):
    """Structured error raised when RenderStamp returns a non-2xx response."""

    def __init__(
        self,
        message: str,
        status: int,
        code: str = "API_ERROR",
        request_id: Optional[str] = None,
        details: Any = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.status = status
        self.code = code
        self.request_id = request_id
        self.details = details


def _hmac_sha256_hex(secret: str, message: str) -> str:
    return hmac.new(secret.encode("utf-8"), message.encode("utf-8"), hashlib.sha256).hexdigest()


def sign_instant_url(
    template_id: str,
    params: Mapping[str, Any],
    *,
    workspace_id: str,
    signing_secret: str,
    base_url: str = DEFAULT_BASE_URL,
    format: str = "png",
    expires_at_unix: Optional[int] = None,
    version: Optional[int] = None,
    brand_kit_id: Optional[str] = None,
) -> str:
    """Generate an HMAC-SHA256 signed Instant URL for `/v1/img/:template_id.:format`."""
    if not template_id or not template_id.strip():
        raise ValueError("template_id is required")
    if not workspace_id or not workspace_id.strip():
        raise ValueError("workspace_id is required")
    if not signing_secret:
        raise ValueError("signing_secret is required")

    pairs: list[tuple[str, str]] = [("ws", workspace_id.strip())]
    if version is not None:
        pairs.append(("version", str(int(version))))
    if brand_kit_id is not None:
        pairs.append(("bk", brand_kit_id))
    if expires_at_unix is not None:
        pairs.append(("exp", str(int(expires_at_unix))))

    complex_data: dict[str, Any] = {}
    for key, value in params.items():
        if value is None:
            continue
        k = str(key)
        is_simple = isinstance(value, (str, int, float, bool)) and not (isinstance(value, float) and not math.isfinite(value))
        if is_simple and k not in _INSTANT_RESERVED_PARAMS and bool(re.fullmatch(r"[A-Za-z0-9_]{1,64}", k)):
            val_str = "true" if value is True else "false" if value is False else str(value)
            pairs.append((k, val_str))
        else:
            complex_data[k] = value

    if complex_data:
        pairs.append(("data", json.dumps(complex_data, separators=(",", ":"))))

    _safe = "-_.!~*'()"
    pairs.sort(key=lambda item: (item[0], item[1]))
    canonical = "&".join(
        f"{urllib.parse.quote(k, safe=_safe)}={urllib.parse.quote(v, safe=_safe)}"
        for k, v in pairs
    )
    message = f"GET\n/v1/img/{template_id}.{format}\n{canonical}"
    sig = _hmac_sha256_hex(signing_secret, message)
    origin = base_url.rstrip("/")
    query = urllib.parse.urlencode([*pairs, ("sig", sig)])
    return f"{origin}/v1/img/{urllib.parse.quote(template_id, safe='')}.{format}?{query}"


def verify_webhook_signature(
    raw_body: str | bytes,
    signature_header: Optional[str],
    signing_secret: str,
    *,
    tolerance_seconds: int = DEFAULT_WEBHOOK_TOLERANCE_SECONDS,
    now_unix_seconds: Optional[int] = None,
) -> bool:
    """Verify an incoming `X-RenderStamp-Signature` header (`t=<unix>,v1=<hex>`)."""
    if not signature_header or not signing_secret:
        return False

    timestamp: Optional[str] = None
    signatures: list[str] = []
    for part in signature_header.split(","):
        if "=" not in part:
            continue
        key, val = part.split("=", 1)
        key = key.strip()
        val = val.strip()
        if key == "t":
            timestamp = val
        elif key == "v1" and val:
            signatures.append(val.lower())

    if not timestamp or not signatures:
        return False

    try:
        ts_num = int(timestamp)
    except ValueError:
        return False
    if ts_num <= 0:
        return False

    if tolerance_seconds > 0:
        now = int(time.time()) if now_unix_seconds is None else int(now_unix_seconds)
        if abs(now - ts_num) > tolerance_seconds:
            return False

    body_text = raw_body.decode("utf-8") if isinstance(raw_body, (bytes, bytearray)) else raw_body
    expected = _hmac_sha256_hex(signing_secret, f"{timestamp}.{body_text}")
    return any(hmac.compare_digest(sig, expected) for sig in signatures)


class RenderStamp:
    """Zero-dependency RenderStamp REST API client."""

    def __init__(
        self,
        api_key: str,
        *,
        base_url: str = DEFAULT_BASE_URL,
        timeout: float = DEFAULT_TIMEOUT,
        max_retries: int = DEFAULT_MAX_RETRIES,
    ) -> None:
        if not api_key or not api_key.strip():
            raise ValueError("RenderStamp requires a non-empty api_key")
        self.api_key = api_key.strip()
        self.base_url = base_url.rstrip("/")
        self.timeout = float(timeout)
        self.max_retries = max(0, int(max_retries))

    def render(self, **payload: Any) -> dict[str, Any] | bytes:
        return self._request("POST", "/v1/render", payload)

    def render_html(self, **payload: Any) -> dict[str, Any] | bytes:
        return self._request("POST", "/v1/render/html", payload)

    def render_markdown(self, **payload: Any) -> dict[str, Any] | bytes:
        return self._request("POST", "/v1/render/markdown", payload)

    def render_carousel(self, **payload: Any) -> dict[str, Any] | bytes:
        return self._request("POST", "/v1/render/carousel", payload)

    def render_url(self, **payload: Any) -> dict[str, Any] | bytes:
        return self._request("POST", "/v1/render/url", payload)

    def render_set(self, **payload: Any) -> dict[str, Any]:
        result = self._request("POST", "/v1/render/set", payload)
        assert isinstance(result, dict)
        return result

    def render_gif(self, **payload: Any) -> dict[str, Any]:
        result = self._request("POST", "/v1/render/gif", payload)
        assert isinstance(result, dict)
        return result

    def merge_pdfs(self, **payload: Any) -> dict[str, Any]:
        result = self._request("POST", "/v1/pdf/merge", payload)
        assert isinstance(result, dict)
        return result

    def split_pdf(self, **payload: Any) -> dict[str, Any]:
        result = self._request("POST", "/v1/pdf/split", payload)
        assert isinstance(result, dict)
        return result

    def watermark_pdf(self, **payload: Any) -> dict[str, Any]:
        result = self._request("POST", "/v1/pdf/watermark", payload)
        assert isinstance(result, dict)
        return result

    def create_instant_url(self, **payload: Any) -> dict[str, Any]:
        result = self._request("POST", "/v1/instant-urls", payload)
        assert isinstance(result, dict)
        return result

    def render_batch(self, **payload: Any) -> dict[str, Any]:
        result = self._request("POST", "/v1/render/batch", payload)
        assert isinstance(result, dict)
        return result

    def get_job(self, job_id: str) -> dict[str, Any]:
        result = self._request("GET", f"/v1/jobs/{urllib.parse.quote(job_id, safe='')}")
        assert isinstance(result, dict)
        return result

    def _request(
        self,
        method: str,
        path: str,
        payload: Optional[dict[str, Any]] = None,
    ) -> dict[str, Any] | bytes:
        url = f"{self.base_url}{path}"
        data = json.dumps(payload).encode("utf-8") if payload is not None else None
        headers = {"Authorization": f"Bearer {self.api_key}"}
        if data is not None:
            headers["Content-Type"] = "application/json"

        for attempt in range(self.max_retries + 1):
            req = urllib.request.Request(url, data=data, headers=headers, method=method)
            try:
                with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                    raw = resp.read()
                    ctype = resp.headers.get("Content-Type", "")
                    if "application/json" in ctype:
                        return json.loads(raw.decode("utf-8"))
                    return raw
            except urllib.error.HTTPError as exc:
                if exc.code in (429, 500, 502, 503, 504) and attempt < self.max_retries:
                    retry_after = exc.headers.get("Retry-After") if exc.headers else None
                    delay = float(retry_after) if retry_after and retry_after.isdigit() else min(0.4 * (2**attempt), 4.0)
                    time.sleep(min(delay, 15.0))
                    continue
                request_id = exc.headers.get("X-Request-Id") if exc.headers else None
                code = "API_ERROR"
                message = f"RenderStamp API returned HTTP {exc.code}"
                details = None
                try:
                    parsed = json.loads(exc.read().decode("utf-8"))
                    err = parsed.get("error") if isinstance(parsed, dict) else None
                    if isinstance(err, dict):
                        code = err.get("code", code)
                        message = err.get("message", message)
                        details = err.get("details")
                except Exception:
                    pass
                raise RenderStampError(message, exc.code, code=code, request_id=request_id, details=details) from exc
            except urllib.error.URLError as exc:
                if attempt < self.max_retries:
                    time.sleep(min(0.4 * (2**attempt), 4.0))
                    continue
                raise RenderStampError(str(exc.reason), 0, code="NETWORK_ERROR") from exc

        raise RenderStampError("Exhausted retries", 0, code="RETRY_EXHAUSTED")
