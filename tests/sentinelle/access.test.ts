import test from "node:test";
import assert from "node:assert/strict";
import { hasSecurityPermission, isSecurityRole } from "../../lib/sentinelle/access";
import {
  isValidEventType,
  isValidServiceId,
  isValidServiceRegistration,
} from "../../lib/sentinelle/contracts";

test("security roles are explicit and reject unknown values", () => {
  assert.equal(isSecurityRole("OWNER"), true);
  assert.equal(isSecurityRole("ADMIN"), false);
  assert.equal(isSecurityRole(null), false);
});

test("owner and operator permissions follow least privilege", () => {
  assert.equal(hasSecurityPermission(["OWNER"], "services:manage"), true);
  assert.equal(hasSecurityPermission(["OPERATOR"], "incidents:manage"), true);
  assert.equal(hasSecurityPermission(["OPERATOR"], "services:manage"), false);
  assert.equal(hasSecurityPermission(["AUDITOR"], "incidents:manage"), false);
});

test("unknown permissions and SERVICE role fail closed", () => {
  assert.equal(hasSecurityPermission(["OWNER"], "root:*"), false);
  assert.equal(hasSecurityPermission(["SERVICE"], "events:append"), false);
});

test("service and event identifiers use bounded formats", () => {
  assert.equal(isValidServiceId("univora.business"), true);
  assert.equal(isValidServiceId("../admin"), false);
  assert.equal(isValidServiceId("A"), false);
  assert.equal(isValidEventType("auth.login_failed"), true);
  assert.equal(isValidEventType("Auth Login"), false);
});

test("service registration rejects malformed data and unknown permissions", () => {
  assert.equal(isValidServiceRegistration({
    serviceId: "univora.business",
    displayName: "UNIVORA BUSINESS",
    requestedPermissions: ["events:append", "incidents:read"],
  }), true);

  assert.equal(isValidServiceRegistration({
    serviceId: "univora.business",
    displayName: "UNIVORA BUSINESS",
    requestedPermissions: ["root:*"],
  }), false);
  assert.equal(isValidServiceRegistration(null), false);
});
