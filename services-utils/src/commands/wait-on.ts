// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import waitOn from "wait-on";
import { type CommandModule } from "yargs";

import { BaseUrlOption } from "../utils/index.js";

interface Options extends BaseUrlOption {
	timeout?: number;
}

export const waitOnCommand: CommandModule<unknown, Options> = {
	command: "wait-on",
	describe: "Wait until the server starts",
	builder: { ...BaseUrlOption, timeout: { type: "number" } },
	handler: handleWaitOn
};

export async function handleWaitOn(options: Options) {
	console.log("Waiting for server to start...");

	await waitOn({
		resources: [`${options.baseUrl}/actuator/health/initializationFinished`],
		interval: 5000,
		verbose: true,
		timeout: options.timeout
	});
}
