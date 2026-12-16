// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { spawnSync } from "node:child_process";
import Path from "node:path";
import Process from "node:process";

import type { CommandModule } from "yargs";

import { BaseUrlOption } from "../utils/index.js";

interface UploadWorkspaceOptions extends BaseUrlOption {
	path: string;
}

export const uploadWorkspaceCommand: CommandModule<unknown, UploadWorkspaceOptions> = {
	command: "upload-workspace",
	describe: "Replace the models and documents on the server with the SME workspace in target path",
	builder: (yargs) =>
		yargs
			.positional("path", {
				default: "resources/workspace",
				description: "ONLY WORK with relative path"
			})
			.option(BaseUrlOption),
	handler: handleUploadWorkspace
};

async function handleUploadWorkspace(options: UploadWorkspaceOptions) {
	const workspaceDir = Path.join(Process.cwd(), options.path);

	console.log("Packing workspace", workspaceDir);
	const archive = packWorkspace(workspaceDir);

	// The workspace carries the documents too, so the server must end up with exactly the workspace's documents.
	console.log("Clearing database...");
	await request(`${options.baseUrl}/api/sme/workspace/clearDatabase`, { method: "DELETE" });

	console.log("Uploading workspace...");
	await request(`${options.baseUrl}/api/sme/workspace/import`, {
		method: "POST",
		body: archive,
		headers: { "Content-Type": "application/octet-stream" }
	});

	console.log("Workspace uploaded.");
}

async function request(url: string, init: RequestInit): Promise<void> {
	const response = await fetch(url, { ...init, headers: { Accept: "*/*", ...init.headers } });

	if (!response.ok) {
		throw new Error(`${init.method} ${url}: HTTP ${response.status} ${await response.text()}`);
	}
}

function packWorkspace(workspaceDir: string): Uint8Array<ArrayBuffer> {
	const result = spawnSync("tar", ["-czf", "-", "--exclude=./bundled", "-C", workspaceDir, "."], {
		maxBuffer: 256 * 1024 * 1024
	});

	if (result.status !== 0) {
		throw new Error(`tar failed: ${result.error?.message ?? result.stderr.toString()}`);
	}

	return new Uint8Array(result.stdout);
}
