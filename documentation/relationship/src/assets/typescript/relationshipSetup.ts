// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import {
	ApplicationFactories,
	type ApplicationSetup,
	type DataHandler,
	type ApplicationModel
} from "@com.mgmtp.a12.client/client-core";
import { createPlatformServerModelLoader } from "@com.mgmtp.a12.client/client-core/modelLoader";
// tag::setup[]
import { RelationshipFactories, RelationshipReducers } from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";

export function setup(model: ApplicationModel): ApplicationSetup {
	const dataHandlers: DataHandler[] = [
		RelationshipFactories.createRelationshipDataProvider()
		/* ...others */
	];

	return ApplicationFactories.createApplicationSetup({
		// ...other props
		model,
		modelLoader: createPlatformServerModelLoader(),
		dataHandlers,
		customSagas: [...RelationshipFactories.createSagas({ dataHandlers }) /* ...others */],
		dataReducers: [
			...RelationshipReducers.dataReducers
			// ...others
		]
	});
}
// end::setup[]
