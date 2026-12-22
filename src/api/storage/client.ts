/**
 * Storage API client
 */

import { createClient, type Transport } from "@connectrpc/connect";
import type { TokenSourceInput } from "../../auth/caching.js";
import { createGlobalTransport } from "../clients.js";

import { ArtifactsService } from "../../proto/namespace/cloud/storage/v1beta/artifact_pb.js";

/**
 * Storage API client
 */
export interface StorageClient {
	artifacts: ReturnType<typeof createClient<typeof ArtifactsService>>;
}

/**
 * Options for creating a storage client
 */
export interface StorageClientOpts {
	/** Token source for authentication */
	tokenSource: TokenSourceInput;
	/**
	 * @deprecated Ignored. Every storage site serves the same artifacts. Set `NSC_STORAGE_ENDPOINT`
	 * or pass a `transport` to use another endpoint.
	 */
	region?: string;
	/** Custom transport (if provided, tokenSource is ignored) */
	transport?: Transport;
}

/**
 * Create a storage client
 */
export function createStorageClient(opts: StorageClientOpts): StorageClient {
	const transport = opts.transport || createGlobalTransport({
		tokenSource: opts.tokenSource,
		baseUrl: storageEndpoint(),
	});

	return {
		artifacts: createClient(ArtifactsService, transport),
	};
}

// ArtifactsService is served by the storage endpoint, not the regional Compute endpoint. Prefer
// NSC_STORAGE_ENDPOINT, which Namespace instances receive for their site, and accept it without a scheme like
// the Go SDK. Otherwise use the geoDNS name, which routes to the nearest storage site.
function storageEndpoint(): string {
	const endpoint = process.env.NSC_STORAGE_ENDPOINT;
	if (!endpoint) return "https://storage.namespaceapi.com";
	return endpoint.includes("://") ? endpoint : `https://${endpoint}`;
}
