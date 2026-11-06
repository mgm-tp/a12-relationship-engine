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
