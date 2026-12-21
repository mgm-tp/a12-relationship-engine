// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import * as ChildProcess from "node:child_process";

import playwrightConfig from "../playwright.config";

export function seed(preset?: string) {
	const baseUrl = playwrightConfig.use?.baseURL?.endsWith("/composable")
		? playwrightConfig.use?.baseURL?.slice(0, -11)
		: (playwrightConfig.use?.baseURL ?? "");

	ChildProcess.execSync(`npx services-utils seed ${preset ?? ""} --baseUrl ${baseUrl}`);
}

export function clean(preset?: string) {
	const baseUrl = playwrightConfig.use?.baseURL?.endsWith("/composable")
		? playwrightConfig.use?.baseURL?.slice(0, -11)
		: (playwrightConfig.use?.baseURL ?? "");

	ChildProcess.execSync(`npx services-utils clean-documents ${preset ?? ""} --baseUrl ${baseUrl}`);
}
