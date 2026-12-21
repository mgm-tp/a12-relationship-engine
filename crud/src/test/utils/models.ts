// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { type Model as ModelAPI } from "@com.mgmtp.a12.base/base-model-api/lib/main/model/index.js";
import { type ApplicationModel, type Model } from "@com.mgmtp.a12.client/client-core";
import { type ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";

export interface ModelMap {
	readonly [id: string]: ModelAPI | Model.Error | undefined;
}

export interface ModelState {
	readonly applicationModel: ApplicationModel;
	readonly modelGraph: ModelGraph;
	readonly models: ModelMap;
}
