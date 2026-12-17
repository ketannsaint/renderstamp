import hashlib
import hmac
import json
import unittest
import urllib.parse

from renderstamp import RenderStamp, RenderStampError, sign_instant_url, verify_webhook_signature


class RenderStampSdkTests(unittest.TestCase):
    def test_sign_instant_url(self) -> None:
        secret = "sec_test_123456"
        url = sign_instant_url(
            "og-blog-dark",
            {"z_param": "last", "a_param": "hello world", "promo": "50% off! (Pro)", "ignored": None},
            workspace_id="ws_test_001",
            signing_secret=secret,
            base_url="https://renderstamp.com",
            format="png",
            expires_at_unix=1900000000,
        )
        parsed = urllib.parse.urlparse(url)
        qs = urllib.parse.parse_qs(parsed.query)
        self.assertEqual(qs.get("ws"), ["ws_test_001"])
        expected_msg = (
            "GET\n/v1/img/og-blog-dark.png\n"
            "a_param=hello%20world&exp=1900000000&promo=50%25%20off!%20(Pro)&ws=ws_test_001&z_param=last"
        )
        expected_sig = hmac.new(secret.encode(), expected_msg.encode(), hashlib.sha256).hexdigest()
        self.assertEqual(qs.get("sig"), [expected_sig])

    def test_verify_webhook_signature(self) -> None:
        secret = "whsec_test_999"
        body = json.dumps({"type": "batch.completed", "data": {"job_id": "job_1"}})
        now = 1_750_000_000
        sig = hmac.new(secret.encode(), f"{now}.{body}".encode(), hashlib.sha256).hexdigest()
        header = f"t={now},v1={sig}"

        self.assertTrue(verify_webhook_signature(body, header, secret, now_unix_seconds=now + 20))
        self.assertFalse(verify_webhook_signature(body + " ", header, secret, now_unix_seconds=now + 20))
        self.assertFalse(verify_webhook_signature(body, header, secret, now_unix_seconds=now + 600))

    def test_client_requires_api_key(self) -> None:
        with self.assertRaises(ValueError):
            RenderStamp("")
        err = RenderStampError("Quota exceeded", 429, code="QUOTA_EXCEEDED", request_id="req_1")
        self.assertEqual(err.status, 429)
        self.assertEqual(err.code, "QUOTA_EXCEEDED")


if __name__ == "__main__":
    unittest.main()
