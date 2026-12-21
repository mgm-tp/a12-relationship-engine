// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm
 * @experimental
 */

import {
	Relationship,
	type EntityCharacteristics,
	type RelationshipModel
} from "@com.mgmtp.a12.dataservices/dataservices-access";

import { type DeepReadonly, type DocRef } from "../../documentGraph/core/index.js";

import LinkDescriptor = Relationship.LinkDescriptor;

/** @internal */
export function targetDocRefBySourceDocRef(
	linkDescriptor: DeepReadonly<LinkDescriptor>,
	sourceDocRef: DocRef
): DocRef | undefined {
	return linkDescriptor.entities[targetEntityIdxBySourceDocRef(linkDescriptor, sourceDocRef)].docRef ?? undefined;
}

function targetEntityIdxBySourceDocRef(linkDescriptor: DeepReadonly<LinkDescriptor>, sourceDocRef: DocRef): number {
	return linkDescriptor.entities[0].docRef === sourceDocRef ? 1 : 0;
}

/** @internal */
export function otherEntity(relationshipModel: RelationshipModel, role: string): EntityCharacteristics | undefined {
	return relationshipModel.content.entityCharacteristics.find((ec) => ec.role !== role);
}

/** @internal */
export function getEntityByRole(relationshipModel: RelationshipModel, role: string): EntityCharacteristics | undefined {
	return relationshipModel.content.entityCharacteristics.find((ec) => ec.role === role);
}
