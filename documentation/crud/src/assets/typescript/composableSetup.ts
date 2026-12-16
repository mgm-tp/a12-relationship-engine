// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// tag::main[]

import { pipe } from "fp-ts/lib/function.js";

import type { A12ApplicationConfig } from "@com.mgmtp.a12.client/client-core";
import { withDataServicesConfiguration } from "@com.mgmtp.a12.client/client-core/dataServicesAdapter";
import { withCRUD } from "@com.mgmtp.a12.crud/crud-core";
import { withFormEngine } from "@com.mgmtp.a12.formengine/formengine-core";
import { withOverviewEngine } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import { withRelationshipEngine } from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";

const initialConfig: A12ApplicationConfig = {
	config: {},
	crud: {
		// Optional props passed to the CRUD overview view ("OverviewCRUD") and the CRUD form view ("FormCRUD")
		viewConfig: {
			overviewCRUD: { uiIdPrefix: "crud" },
			formCRUD: {}
		}
	}
};

// Combined with the application's other features (model, model loader, ...) before createA12ApplicationSetup
export const crudConfig = pipe(
	initialConfig,
	withDataServicesConfiguration,
	withFormEngine,
	withOverviewEngine,
	withRelationshipEngine,
	withCRUD
);

// end::main[]
