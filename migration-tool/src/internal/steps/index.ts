// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { MigrationStep } from "@com.mgmtp.a12.migrationtool/migrationtool-core/types";

import Schema_2_0_0_alpha_1 from "./version-2.0.0-alpha.1/schema.json" with { type: "json" };
import Schema_2_0_0_alpha_2 from "./version-2.0.0-alpha.2/schema.json" with { type: "json" };
import Transform_2_0_0_alpha_2 from "./version-2.0.0-alpha.2/transform.js";
import Schema_2_0_0 from "./version-2.0.0/schema.json" with { type: "json" };
import Schema_2_1_0_pre_1 from "./version-2.1.0-pre.1/schema.json" with { type: "json" };
import Transform_2_1_0_pre_1 from "./version-2.1.0-pre.1/transform.js";
import Schema_2_1_0 from "./version-2.1.0/schema.json" with { type: "json" };
import Schema_2_2_0_pre_1 from "./version-2.2.0-pre.1/schema.json" with { type: "json" };
import Schema_2_2_0 from "./version-2.2.0/schema.json" with { type: "json" };

export const MIGRATION_STEPS: MigrationStep[] = [
	{ version: "2.0.0-alpha.1", schema: Schema_2_0_0_alpha_1 },
	{ version: "2.0.0-alpha.2", schema: Schema_2_0_0_alpha_2, transform: Transform_2_0_0_alpha_2 },
	{ version: "2.0.0", schema: Schema_2_0_0 },
	{ version: "2.1.0-pre.1", schema: Schema_2_1_0_pre_1, transform: Transform_2_1_0_pre_1 },
	{ version: "2.1.0", schema: Schema_2_1_0 },
	{ version: "2.2.0-pre.1", schema: Schema_2_2_0_pre_1 },
	{ version: "2.2.0", schema: Schema_2_2_0 }
];
