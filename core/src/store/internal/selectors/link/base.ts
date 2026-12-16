// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { DocumentGraph } from "../../state.js";
import { matchesDistinctParticipants } from "../../utils/linkParticipantPredicate.js";
import { resolveLoadedDocumentByDocRef } from "../documentGraph/utils.js";

import type { FindLinkParams } from "./types.js";

/** @internal */
export function resolveLinkDocument(documentGraph: DocumentGraph, link: DocumentGraph.Link): object | undefined {
	if (!link.linkDocRef) {
		return undefined;
	}

	return resolveLoadedDocumentByDocRef(documentGraph, link.linkDocRef);
}

/**
 * Delegates to `linkParticipantPredicate.ts`'s `matchesDistinctParticipants` — the source and target
 * participant must be two different entities of the link.
 * @internal
 */
export function matches(descriptor: Relationship.LinkDescriptor, params: FindLinkParams): boolean {
	return matchesDistinctParticipants(
		descriptor.entities,
		(entity) => entity.docRef === params.source.docRef && entity.role === params.source.role,
		(entity) => entity.docRef === params.target.docRef && entity.role === params.target.role
	);
}

/** @internal */
export function normalizeEntityOrder(linkRef: Relationship.LinkRef, sourceRole: string): Relationship.LinkRef {
	const entities = linkRef.linkDescriptor.entities;

	if (entities[0]?.role === sourceRole) {
		return linkRef;
	}

	return {
		...linkRef,
		linkDescriptor: {
			...linkRef.linkDescriptor,
			entities: [...entities].reverse()
		}
	};
}
