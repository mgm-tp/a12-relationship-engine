// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";

/** @internal */
export function getLinkDocumentModelNameFromGraph(
	relationshipModelId: string,
	modelGraph?: ModelGraph
): string | undefined {
	const linkModel = modelGraph?.relationshipModels.find(({ header }) => header.id === relationshipModelId)?.content
		.linkDocumentModel;

	return linkModel ?? undefined;
}
