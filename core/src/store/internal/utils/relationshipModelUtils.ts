// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { RelationshipModel, EntityCharacteristics } from "@com.mgmtp.a12.dataservices/dataservices-access";

/** @internal */
export function getEntityByRole(relationshipModel: RelationshipModel, role: string): EntityCharacteristics | undefined {
	return relationshipModel.content.entityCharacteristics.find((ec) => ec.role === role);
}
