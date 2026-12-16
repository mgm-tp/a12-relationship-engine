// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import Fs from "node:fs";
import Path from "node:path";
import Process from "node:process";

import { sync as globSync } from "glob";
import type { CommandModule } from "yargs";

import { resolvePresets } from "../utils/index.js";
import { buildWorkspaceData } from "../utils/workspace-data.js";

import { seedPresetMap } from "./seed.js";

interface GenerateWorkspaceDataOptions {
	path: string;
}

export const generateWorkspaceDataCommand: CommandModule<unknown, GenerateWorkspaceDataOptions> = {
	command: "generate-workspace-data",
	describe: "Write the seed documents and links as SME workspace data into <path>/data",
	builder: (yargs) =>
		yargs.positional("path", {
			default: "resources/workspace",
			description: "ONLY WORK with relative path"
		}),
	handler: handleGenerateWorkspaceData
};

function handleGenerateWorkspaceData(options: GenerateWorkspaceDataOptions) {
	const workspaceDir = Path.join(Process.cwd(), options.path);
	const dataDir = Path.join(workspaceDir, "data");
	const requests = resolvePresets({ presets: "all", presetMap: seedPresetMap }).flatMap(
		function createRequests(requestsCreator) {
			return requestsCreator();
		}
	);
	const files = buildWorkspaceData(requests, readLinkDocumentModels(Path.join(workspaceDir, "models")));

	Fs.rmSync(dataDir, { recursive: true, force: true });

	for (const file of files) {
		const target = Path.join(dataDir, file.relativePath);

		Fs.mkdirSync(Path.dirname(target), { recursive: true });
		Fs.writeFileSync(target, file.content);
	}

	console.log("Wrote", files.length, "workspace data files to", dataDir);
}

function readLinkDocumentModels(modelsDir: string): Record<string, string | undefined> {
	const linkDocumentModels: Record<string, string | undefined> = {};

	for (const file of globSync("**/*.json", { cwd: modelsDir })) {
		const model = JSON.parse(Fs.readFileSync(Path.join(modelsDir, file), "utf8"));

		if (model?.header?.modelType === "relationship") {
			linkDocumentModels[model.header.id] = model.content?.linkDocumentModel;
		}
	}

	return linkDocumentModels;
}
