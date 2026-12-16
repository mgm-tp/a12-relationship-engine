// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { findDistinctTargetEntity, type RelationshipEngineDataHolder } from "../../../../store/index.js";

type DocumentGraph = RelationshipEngineDataHolder.DocumentGraphDataHolder["data"];

/**
 * Scans the Document Graph for target docRefs already linked under `relationshipName`+`targetRole`,
 * scoped to links whose entities include `sourceDocRef`. When `sourceDocRef` is unresolved
 * (`undefined`), fails safe with an empty set rather than widening activity-wide: under sibling
 * Composed Document Model repeats, an unresolved pane must never inherit a resolved sibling's
 * already-linked targets. The set self-heals to the correct scoped result once the source resolves.
 * @internal
 */
export function alreadyLinkedDocRefs(
	documentGraph: DocumentGraph,
	relationshipName: string,
	targetRole: string,
	sourceDocRef: string | undefined,
	sourceRole: string
): ReadonlySet<string> {
	if (!sourceDocRef) {
		return new Set<string>();
	}

	const linkedDocRefs = new Set<string>();

	for (const link of Object.values(documentGraph.links.byId)) {
		const { relationshipModel, entities } = link.linkRef.linkDescriptor;

		if (relationshipModel !== relationshipName) {
			continue;
		}

		// docRef alone would suffice for a binary link; the role check mirrors enforceSingleSelection.ts's stricter pattern.
		const targetEntity = findDistinctTargetEntity(
			entities,
			(entity) => entity.docRef === sourceDocRef && entity.role === sourceRole,
			(entity) => entity.role === targetRole
		);

		if (targetEntity) {
			linkedDocRefs.add(targetEntity.docRef);
		}
	}

	return linkedDocRefs;
}
