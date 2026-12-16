// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com
import { handleSeed } from "@com.mgmtp.a12.relationshipengine/relationshipengine-services-utils/lib/commands/seed.js";

export default async function teardown() {
	if (!process.env.BASE_URL) {
		throw new Error("BASE_URL environment variable is not set");
	}

	await handleSeed({ waitOn: false, presets: ["all"], baseUrl: process.env.BASE_URL });
}
