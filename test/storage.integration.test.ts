import assert from "node:assert/strict";
import { timestampFromDate } from "@bufbuild/protobuf/wkt";
import test from "node:test";
import { createStorageClient } from "../src/api/storage/index.js";
import { loadDefaults } from "../src/auth/index.js";

test("artifact round trip through the configured storage endpoint", { skip: !process.env.SDK_TEST_STORAGE, timeout: 60_000 }, async () => {
	const { artifacts } = createStorageClient({ tokenSource: loadDefaults });
	const path = `sdk-integration-test/${Date.now()}.txt`;
	const body = `artifact written at ${new Date().toISOString()}\n`;

	const created = await artifacts.createArtifact({
		path,
		namespace: "main",
		expiresAt: timestampFromDate(new Date(Date.now() + 60 * 60 * 1000)),
	});
	const upload = await fetch(created.signedUploadUrl, { method: "PUT", body });
	assert.equal(upload.status, 200);
	await artifacts.finalizeArtifact({ uploadId: created.uploadId });

	try {
		const resolved = await artifacts.resolveArtifact({ path, namespace: "main" });
		assert.equal(await (await fetch(resolved.signedDownloadUrl)).text(), body);
	} finally {
		await artifacts.expireArtifact({ path, namespace: "main" });
	}
});
