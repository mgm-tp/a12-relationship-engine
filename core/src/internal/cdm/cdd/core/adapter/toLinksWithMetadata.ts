// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm/cdd
 * @experimental
 */
import { type DeepReadonly, type DgChangeLog, type DocumentGraph } from "../../../../documentGraph/core/index.js";
import { type Relationship } from "../../../../relationship/relationship.js";
import { LINKDOC_GROUPNAME, T_DOC_REF, TARGET_GROUPNAME } from "../../../cdmCommons/cddTechnical.js";

import { linksWithMetaData } from "../effectiveChanges/linksWithMetaData.js";

interface LinksWithMetadataCacheEntry {
	readonly changeLog: DgChangeLog;
	readonly result: Relationship.LinkWithMutationMetadata[];
}

// WeakMap on dg, keyed by (relshName, sourceDocRef, targetRole); result is a pure function of dg+changeLog so activities sharing a dg safely share entries.
const linksWithMetadataCache = new WeakMap<DeepReadonly<DocumentGraph>, Map<string, LinksWithMetadataCacheEntry>>();

/**
 * @internal
 *
 * Builds a list of links with mutation. Reference-stable per (relshName, sourceDocRef, targetRole) while `dg`/`changeLog` are unchanged.
 */
export function cddLinksWithMetadata(
	relshName: string,
	sourceDocRef: string,
	targetRole: string,
	dg: DeepReadonly<DocumentGraph>,
	changeLog: DgChangeLog
): Relationship.LinkWithMutationMetadata[] {
	const cacheKey = `${relshName}|${sourceDocRef}|${targetRole}`;
	const cacheForGraph = linksWithMetadataCache.get(dg);
	const cached = cacheForGraph?.get(cacheKey);

	if (cached && cached.changeLog === changeLog) {
		return cached.result;
	}

	const result = computeLinksWithMetadata(relshName, sourceDocRef, targetRole, dg, changeLog);
	const nextCacheForGraph = cacheForGraph ?? new Map<string, LinksWithMetadataCacheEntry>();
	nextCacheForGraph.set(cacheKey, { changeLog, result });
	linksWithMetadataCache.set(dg, nextCacheForGraph);

	return result;
}

function computeLinksWithMetadata(
	relshName: string,
	sourceDocRef: string,
	targetRole: string,
	dg: DeepReadonly<DocumentGraph>,
	changeLog: DgChangeLog
): Relationship.LinkWithMutationMetadata[] {
	const linkMutations = linksWithMetaData(dg, changeLog);
	const filteredLinks = filterLinkMutations();
	return addTargetDocs();

	function filterLinkMutations(): Relationship.LinkWithMutationMetadata[] {
		return linkMutations.filter(
			(linkMutation) =>
				// filter by sourceDocRef and relshName
				linkMutation.link.linkRef.linkDescriptor.relationshipModel === relshName &&
				linkMutation.link.linkRef.linkDescriptor.entities.some(
					(entity) => entity.docRef === sourceDocRef && entity.role !== targetRole
				) &&
				// only return added and existing links since withdrawn and removed are not links any longer, undefined shall not be added either
				["added", "existing"].some((state) => state === linkMutation.mutationState)
		);
	}

	function addTargetDocs(): Relationship.LinkWithMutationMetadata[] {
		return filteredLinks.map((link) => {
			const targetEntityIdx =
				link.link.linkRef.linkDescriptor.entities.findIndex((e) => e.docRef === sourceDocRef) === 0 ? 1 : 0;
			const targetDocRef = link.link.linkRef.linkDescriptor.entities[targetEntityIdx].docRef;
			const targetDoc = targetDocRef !== null ? dg.documents.byDocRef[targetDocRef] : undefined;
			const actualDocument = targetDoc?.loadingState === "loaded" ? targetDoc.document : {};
			return {
				link: {
					...link.link,
					document: {
						[T_DOC_REF]: targetDocRef,
						[TARGET_GROUPNAME]: actualDocument,
						[LINKDOC_GROUPNAME]: link.link.document
					} as {}
				},
				modified: link.modified,
				mutationState: link.mutationState,
				relinked: false
			};
		});
	}
}
