// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { MigrationParameters } from "@com.mgmtp.a12.migrationtool/migrationtool-core/types";

import { MIGRATION_STEPS } from "./steps/index.js";
import { extractionModelAttributeAccessor } from "./steps/RuM/extraction/model-attribute-accessor.js";

/** @internal */
export const MIGRATION_PARAMETERS: MigrationParameters = {
	modelType: "form",
	migrationSteps: MIGRATION_STEPS,
	modelAttributeAccessor: extractionModelAttributeAccessor,
	enabledWorkspace: true,
	cliOptions: {
		"keep-models": {
			description: "Preserve annotations, skip generated-doc deletion, clone overviews with --RelationshipName suffix",
			type: "boolean",
			default: false
		}
	},
	userConfig: {
		keepModels: false
	}
};
