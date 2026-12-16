// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import { NEW_INSTANCE_IDENTIFIER } from "@com.mgmtp.a12.client/client-core";

import type { Changelog, DocumentGraph } from "../../../../store/index.js";
import { isDraftingDocRef } from "../../../../store/index.js";

import { isLinkChange, type LinkChange } from "./linkChange.js";

interface PreviouslyMergedDocRefQuery {
	readonly descriptor: Activity.Descriptor;
	readonly draftingDocRef: string;
	readonly changes: readonly Changelog.Change[];
	readonly activityChangelogChanges: readonly Changelog.Change[];
	readonly parentDocumentGraph: DocumentGraph | undefined;
	readonly parentRootDocRef: string | undefined;
}

/**
 * Reuses the docRef minted by an earlier merge of the same drafting child, which otherwise orphans
 * a stale duplicate.
 *
 * @internal
 */
export function resolvePreviouslyMergedDocRef({
	descriptor,
	draftingDocRef,
	changes,
	activityChangelogChanges,
	parentDocumentGraph,
	parentRootDocRef
}: PreviouslyMergedDocRefQuery): string | undefined {
	const linkId =
		descriptor.selectedLinkId ??
		findLinkIdReferencingDocRef(changes, draftingDocRef) ??
		findLinkIdReferencingDocRef(activityChangelogChanges, draftingDocRef);

	if (!linkId) {
		return undefined;
	}

	const candidate = resolveChildEntityDocRef(parentDocumentGraph?.links.byId[linkId], descriptor, parentRootDocRef);

	return candidate !== undefined &&
		candidate !== NEW_INSTANCE_IDENTIFIER &&
		candidate !== parentRootDocRef &&
		isDraftingDocRef(candidate)
		? candidate
		: undefined;
}

function findLinkIdReferencingDocRef(changes: readonly Changelog.Change[], docRef: string): string | undefined {
	return changes.find(
		(change): change is LinkChange =>
			isLinkChange(change) && change.linkRef.linkDescriptor.entities.some((e) => e.docRef === docRef)
	)?.linkId;
}

function resolveChildEntityDocRef(
	link: DocumentGraph.Link | undefined,
	descriptor: Activity.Descriptor,
	parentRootDocRef: string | undefined
): string | undefined {
	if (!link) {
		return undefined;
	}

	const entities = link.linkRef.linkDescriptor.entities;

	if (descriptor.targetRole) {
		return entities.find((e) => e.role === descriptor.targetRole)?.docRef;
	}

	if (descriptor.parentRelationshipRole) {
		return entities.find((e) => e.role !== descriptor.parentRelationshipRole)?.docRef;
	}

	// Reopen-spawned children built from handleMergeChangelog output can carry a descriptor with neither
	// role set, so this fallback is the only way to resolve their previously-merged docRef.
	return entities.find((e) => e.docRef !== parentRootDocRef)?.docRef;
}
