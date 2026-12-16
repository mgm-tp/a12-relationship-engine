// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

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

/** @internal A candidate unreachable from `rootDocRef` is never returned, even as a last resort — it belongs to an unrelated entity (e.g. side-loaded exclude-mode reference data), not the subject being resolved. */
export function findDocRefFromLinks(
	documentGraph: DocumentGraph,
	relationshipName: string,
	sourceRole: string,
	rootDocRef?: string,
	ancestorGroupRefs?: readonly string[]
): string | undefined {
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

	return reachableMatch;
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
