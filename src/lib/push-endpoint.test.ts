import assert from "node:assert/strict";
import test from "node:test";
import { isAllowedPushEndpoint } from "./push-endpoint";

test("accepts HTTPS endpoints from supported browser push services", () => {
  assert.equal(
    isAllowedPushEndpoint("https://fcm.googleapis.com/fcm/send/subscription"),
    true,
  );
  assert.equal(
    isAllowedPushEndpoint("https://web.push.apple.com/subscription"),
    true,
  );
  assert.equal(
    isAllowedPushEndpoint(
      "https://updates.push.services.mozilla.com/subscription",
    ),
    true,
  );
});

test("rejects insecure, unexpected, and lookalike push endpoints", () => {
  assert.equal(
    isAllowedPushEndpoint("http://fcm.googleapis.com/fcm/send/subscription"),
    false,
  );
  assert.equal(
    isAllowedPushEndpoint(
      "https://fcm.googleapis.com.attacker.example/subscription",
    ),
    false,
  );
  assert.equal(isAllowedPushEndpoint("https://127.0.0.1/subscription"), false);
  assert.equal(
    isAllowedPushEndpoint(
      "https://user:password@fcm.googleapis.com/subscription",
    ),
    false,
  );
});
