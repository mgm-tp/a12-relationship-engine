// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { type Model } from "@com.mgmtp.a12.base/base-model-api/lib/main/model/index.js";
import { type RelationshipModel } from "@com.mgmtp.a12.dataservices/dataservices-access";

export function isRelationshipModel(model: Model): model is RelationshipModel {
	return model.header.modelType === "relationship";
}
