// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import Fs from "node:fs";
import Path from "node:path";
import Process from "node:process";
import { inspect } from "node:util";

import { sync as globSync } from "glob";
import JSZip from "jszip";
import { type CommandModule } from "yargs";

import { isModelInstance, type Model } from "@com.mgmtp.a12.base/base-model-api/lib/main/model/index.js";

import { BaseUrlOption } from "../utils/index.js";

interface UploadModelsOptions extends BaseUrlOption {
	path: string;
}

export const uploadModelsCommand: CommandModule<unknown, UploadModelsOptions> = {
	command: "upload-models",
	describe: "Upload all models in target path",
	builder: (yargs) =>
		yargs
			.positional("path", {
				default: "resources/models",
				description: "ONLY WORK with relative path"
			})
			.option(BaseUrlOption),
	handler: handleUploadModels
};

async function handleUploadModels(options: UploadModelsOptions) {
	const resolvedDir = Path.join(Process.cwd(), options.path);
	console.log("Querying files under", resolvedDir);

	const filePaths = globSync("**/*.json", { cwd: resolvedDir });
	const models: Model[] = [];

	for (const filePath of filePaths) {
		const fullPath = Path.join(resolvedDir, filePath);

		const fileContent = JSON.parse(Fs.readFileSync(fullPath, "utf8"));
		if (isModelInstance(fileContent)) {
			models.push(fileContent);
		}
	}

	console.log("Found", models.length, "model files.");
	console.log("Preparing the bulk upload process...");

	try {
		const results = await bulkModelUploadRequest(options, models);
		console.log("Successfully upload these models: ");
		console.table(results);
	} catch (e) {
		console.error(inspect(e, { depth: 10 }));
		process.exit(1);
	}
}

async function bulkModelUploadRequest(options: BaseUrlOption, models: Model[]): Promise<string[]> {
	const arrayBuffer = await createArrayBuffer(models);
	const response = await fetch(`${options.baseUrl}/api/v2/models`, {
		method: "PUT",
		body: arrayBuffer,
		headers: { Accept: "*/*" }
	});
	return response.json();
}

async function createArrayBuffer(models: Model[]): Promise<ArrayBuffer> {
	const zip = new JSZip();
	models.forEach((model) => zip.file(`${model.header.id}.json`, JSON.stringify(model)));
	return zip
		.generateAsync({ type: "blob", compression: "DEFLATE" })
		.then((blob) => (blob as AugmentedBlob).arrayBuffer());
}

interface AugmentedBlob extends Blob {
	arrayBuffer(): Promise<ArrayBuffer>;
}
