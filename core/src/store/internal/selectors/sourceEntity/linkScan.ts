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
import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";

import type { DocumentGraph } from "../../state.js";
import { isReachableFromRoot } from "../documentGraph/reachability.js";

import { findDocRefByGroupRef } from "./groupRefLookup.js";
import { matchesGroupRef } from "./groupRefMatch.js";

/**
 * @internal
 * Strategy 1: Resolves the source docRef through a nested-repeat chain (nearest-first), anchoring the
 * outermost DetachedRepeat's groupRef via `rootDocRef` reachability and each inner level's groupRef via
 * the previous level's resolved docRef. Any level failing to resolve unambiguously aborts the whole chain.
 */
export function resolveDocRefFromDetachedRepeatChain(
	detachedRepeatChain: ReadonlyArray<FormModel.DetachedRepeat>,
	documentGraph: DocumentGraph,
	fallbackDocRef?: string,
	rootDocRef?: string
): string | undefined {
	const outermostFirst = [...detachedRepeatChain].reverse();
	let ancestorDocRef: string | undefined;
	let resolvedDocRef: string | undefined;

	for (const [index, detachedRepeat] of outermostFirst.entries()) {
		const groupRef = detachedRepeat.groupRef;

		if (!groupRef) {
			return undefined;
		}

		const isOutermost = index === 0;
		const docRefFromGroup = findDocRefByGroupRef(
			documentGraph,
			groupRef,
			fallbackDocRef,
			isOutermost ? undefined : ancestorDocRef
		);

		if (!docRefFromGroup) {
			return undefined;
		}

		if (isOutermost && rootDocRef && !isReachableFromRoot(documentGraph, rootDocRef, docRefFromGroup)) {
			return undefined;
		}

		resolvedDocRef = docRefFromGroup;
		ancestorDocRef = docRefFromGroup;
	}

	return resolvedDocRef;
}

/** @internal Strategy 3: scans links at `sourceRole`, skipping self-referencing mirror links, and prefers root-reachable + `ancestorGroupRefs`-anchored, then root-reachable, then first match. */
export function findDocRefFromLinks(
	documentGraph: DocumentGraph,
	relationshipName: string,
	sourceRole: string,
	rootDocRef?: string,
	ancestorGroupRefs?: readonly string[]
): string | undefined {
	let firstMatch: string | undefined;
	let reachableMatch: string | undefined;

	for (const link of Object.values(documentGraph.links.byId)) {
		if (link.linkRef.linkDescriptor.relationshipModel !== relationshipName) {
			continue;
		}

		const entities = link.linkRef.linkDescriptor.entities;
		const entity = entities.find((candidate) => candidate.role === sourceRole);

		if (!entity) {
			continue;
		}

		if (typeof entity.docRef !== "string" || entity.docRef.length === 0) {
			continue;
		}

		if (involvesRootAsOtherParticipant(entities, entity, rootDocRef)) {
			continue;
		}

		if (!firstMatch) {
			firstMatch = entity.docRef;
		}

		const reachable = !rootDocRef || isReachableFromRoot(documentGraph, rootDocRef, entity.docRef);

		if (!reachable) {
			continue;
		}

		if (!ancestorGroupRefs || ancestorGroupRefs.length === 0) {
			return entity.docRef;
		}

		if (!reachableMatch) {
			reachableMatch = entity.docRef;
		}

		if (ancestorGroupRefs.some((groupRef) => matchesGroupRef(documentGraph, entity.docRef, groupRef))) {
			return entity.docRef;
		}
	}

	return reachableMatch ?? firstMatch;
}

// A link involving the root under a different role is the self-referencing mirror direction, not this binding's source.
function involvesRootAsOtherParticipant(
	entities: readonly Relationship.LinkEntitySpec[],
	matchedEntity: Relationship.LinkEntitySpec,
	rootDocRef: string | undefined
): boolean {
	if (!rootDocRef || matchedEntity.docRef === rootDocRef) {
		return false;
	}

	return entities.some((candidate) => candidate !== matchedEntity && candidate.docRef === rootDocRef);
}
