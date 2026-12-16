// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";

/** Resolves a participant role's document model from the model graph (not in-scene models) to match `initDataHolders.ts`'s own lookup. @internal */
export function resolveParticipantDocumentModelName(
	relationshipModelId: string,
	modelGraph: ModelGraph | undefined,
	role: string
): string | undefined {
	return modelGraph?.relationshipModels
		.find(function matchesRelationshipModel({ header }) {
			return header.id === relationshipModelId;
		})
		?.content.entityCharacteristics.find(function matchesRole(entityCharacteristics) {
			return entityCharacteristics.role === role;
		})?.documentModel;
}
