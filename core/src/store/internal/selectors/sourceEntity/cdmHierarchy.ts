// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import type { DocumentGraph } from "../../state.js";
import { isRelationshipGroup, dmGroup2RelationshipGroupInfo } from "../../utils/relationshipGroup.js";

/**
 * @internal
 * Strategy 2: walks the CDM document model to resolve the source entity through parent relationship link chains.
 * When `ancestorGroupRefs` is provided, the chain whose groups match the most of them is preferred.
 */
export function resolveDocRefFromCdmHierarchy(
	documentGraph: DocumentGraph,
	documentModel: DocumentModel,
	relationshipName: string,
	sourceRole: string,
	rootDocRef: string,
	ancestorGroupRefs?: readonly string[]
): string | undefined {
	const allChains = findAllRelationshipAncestorChains(documentModel.content.modelRoot, relationshipName);

	if (allChains.length === 0) {
		return undefined;
	}

	const chain = selectAncestorChain(allChains, ancestorGroupRefs);

	if (!chain || chain.length === 0) {
		return undefined;
	}

	let currentDocRef = rootDocRef;

	for (const ancestor of chain) {
		const resolved = resolveEntityDocRefFromLink(
			documentGraph,
			currentDocRef,
			ancestor.relationship,
			ancestor.targetRole
		);

		if (!resolved) {
			return undefined;
		}

		currentDocRef = resolved;
	}

	return currentDocRef;
}

/**
 * Selects the appropriate ancestor chain: the one whose `groupIds` contains the most of `ancestorGroupRefs`
 * (a single match reproduces the prior single-groupRef `.find()` behavior byte-for-byte); falls back to the
 * first non-empty chain when no `ancestorGroupRefs` are given or none of the chains match any of them.
 */
function selectAncestorChain(
	allChains: CdmAncestorChainResult[],
	ancestorGroupRefs?: readonly string[]
): CdmRelationshipMeta[] | undefined {
	const bestMatch = ancestorGroupRefs?.length ? selectBestMatchingChain(allChains, ancestorGroupRefs) : undefined;

	if (bestMatch) {
		return bestMatch.chain;
	}

	const nonEmpty = allChains.find((c) => c.chain.length > 0);

	return nonEmpty?.chain;
}

/** Returns the chain matching the most `ancestorGroupRefs`, or `undefined` when none match at all. */
function selectBestMatchingChain(
	allChains: CdmAncestorChainResult[],
	ancestorGroupRefs: readonly string[]
): CdmAncestorChainResult | undefined {
	let best: CdmAncestorChainResult | undefined;
	let bestMatchCount = 0;

	for (const candidate of allChains) {
		const matchCount = ancestorGroupRefs.filter((groupRef) => candidate.groupIds.includes(groupRef)).length;

		if (matchCount > bestMatchCount) {
			best = candidate;
			bestMatchCount = matchCount;
		}
	}

	return best;
}

interface CdmRelationshipMeta {
	relationship: string;
	sourceRole: string;
	targetRole: string;
}

interface CdmAncestorChainResult {
	chain: CdmRelationshipMeta[];
	groupIds: string[];
}

/**
 * @internal
 * Finds ALL CDM paths leading to a relationship group matching `targetRelationship`.
 */
export function findAllRelationshipAncestorChains(
	group: DocumentModel.Group,
	targetRelationship: string,
	currentChain: CdmRelationshipMeta[] = [],
	currentGroupIds: string[] = []
): CdmAncestorChainResult[] {
	const results: CdmAncestorChainResult[] = [];

	for (const element of group.elements) {
		if (element.type !== "Group") {
			continue;
		}

		if (!isRelationshipGroup(element)) {
			results.push(
				...findAllRelationshipAncestorChains(element, targetRelationship, currentChain, [
					...currentGroupIds,
					element.id
				])
			);
			continue;
		}

		const groupInfo = dmGroup2RelationshipGroupInfo(element);
		const meta: CdmRelationshipMeta = {
			relationship: groupInfo.relationship,
			sourceRole: groupInfo.sourceRole,
			targetRole: groupInfo.targetRole
		};

		if (meta.relationship === targetRelationship) {
			results.push({ chain: currentChain, groupIds: [...currentGroupIds, element.id] });
			continue;
		}

		results.push(
			...findAllRelationshipAncestorChains(
				element,
				targetRelationship,
				[...currentChain, meta],
				[...currentGroupIds, element.id]
			)
		);
	}

	return results;
}

/** Finds the link for the given relationship starting from `sourceDocRef` and returns the matching `targetRole` docRef. */
function resolveEntityDocRefFromLink(
	documentGraph: DocumentGraph,
	sourceDocRef: string,
	relationshipName: string,
	targetRole: string
): string | undefined {
	const linkIds = documentGraph.links.linkIdsByDocId[sourceDocRef];

	if (!linkIds) {
		return undefined;
	}

	for (const linkId of linkIds) {
		const link = documentGraph.links.byId[linkId];

		if (!link || link.linkRef.linkDescriptor.relationshipModel !== relationshipName) {
			continue;
		}

		const hasSource = link.linkRef.linkDescriptor.entities.some((e) => e.docRef === sourceDocRef);

		if (!hasSource) {
			continue;
		}

		const targetEntity = link.linkRef.linkDescriptor.entities.find((e) => e.role === targetRole);

		if (targetEntity?.docRef) {
			return targetEntity.docRef;
		}
	}

	return undefined;
}
