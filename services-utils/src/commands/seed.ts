// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { inspect } from "node:util";

import type { CommandModule } from "yargs";

import { JsonRpc2Response, type JsonRpc2Request } from "@com.mgmtp.a12.dataservices/dataservices-access";

import CDMRequest from "../utils/data/cdmRequests.json" with { type: "json" };
import {
	rpcRequest,
	BaseUrlOption,
	PresetsOption,
	type PresetMap,
	resolvePresets,
	type RequestsCreator,
	createRelationshipGraph
} from "../utils/index.js";

import { handleClean } from "./clean.js";
import { handleWaitOn } from "./wait-on.js";

interface Options extends BaseUrlOption, PresetsOption {
	waitOn: boolean;
}

export const seedCommand: CommandModule<unknown, Options> = {
	command: "seed [presets..]",
	describe: "Seed the data to server for all or specific preset(s)",
	builder: (yargs) =>
		yargs.positional("presets", PresetsOption).option({
			...BaseUrlOption,
			waitOn: {
				type: "boolean",
				description: "Wait until the server is initialized",
				default: false
			}
		}),
	handler: handleSeed
};

export async function handleSeed(options: Options) {
	if (options.waitOn) {
		await handleWaitOn(options);
	}

	console.log("== Cleaning existing documents before seeding ==");
	await handleClean(options);

	await Promise.all(
		resolvePresets({ ...options, presetMap: seedPresetMap }).map(async (requestsCreator) => {
			const responses = await rpcRequest(options, requestsCreator());

			if (JsonRpc2Response.hasErrors(responses)) {
				console.error(
					inspect(
						responses.filter((res) => !!res.error),
						{ depth: 10 }
					)
				);
				process.exit(1);
			} else {
				console.log("== Successfully seeded with ", responses.length, " requests ==");
			}
		})
	);

	console.log("== Seed Finished ==");
}

/** Seed request batches per preset; also the source of the generated workspace data. */
export const seedPresetMap: PresetMap<RequestsCreator> = {
	cdm: [() => CDMRequest as JsonRpc2Request[]],
	relationship: [() => createRelationshipGraph()]
};
