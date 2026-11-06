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
