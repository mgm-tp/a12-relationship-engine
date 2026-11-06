/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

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
