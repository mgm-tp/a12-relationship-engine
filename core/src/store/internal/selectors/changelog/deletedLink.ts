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

import type { Selector } from "@com.mgmtp.a12.client/client-core";
import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { Changelog } from "../../state.js";
import { matches, normalizeEntityOrder } from "../link/base.js";
import type { FindLinkParams } from "../link/types.js";
import { createSelector } from "../selector.js";

import { changelog } from "./changelog.js";

/**
 * Outcome of a changelog-history deleted-link lookup (`deletedLink`/`deletedLinkByParticipants`);
 * `undefined` when nothing is restorable — no matching lifecycle entry for this link.
 * @experimental
 */
export type DeletedLinkResult =
	/** Newest lifecycle entry is a `LinkDeleted`; carries the deleted `linkRef` and its link document — the one captured at deletion time, falling back to in-session history, and `undefined` for relationships with no link document model. */
	| {
			readonly outcome: "recoverable";
			readonly linkRef: Relationship.LinkRef;
			readonly linkDocument: object | undefined;
	  }
	/** Newest lifecycle entry is a `LinkAdded` — the link is live; restoring it would duplicate it. */
	| { readonly outcome: "existing" };

/**
 * Recovers a deleted link's changelog history by `linkId`: whether it is still live, or was deleted
 * and is restorable (with its captured or in-session-scanned document, or `undefined` if neither is
 * available), or (returned as `undefined`) has no matching lifecycle entry at all.
 * @experimental
 */
export function deletedLink(activityId: string, linkId: string): Selector<DeletedLinkResult | undefined> {
	return (state) => deletedLinkReselect(state, activityId, linkId);
}

const deletedLinkReselect = createSelector(
	[
		(state: object, activityId: string) => changelog(activityId)(state),
		(_state: object, _activityId: string, linkId: string) => linkId
	],
	(changelogEntry, linkId): DeletedLinkResult | undefined => {
		if (!changelogEntry) {
			return undefined;
		}

		const { changes } = changelogEntry;
		// Keyed on `change.linkId` (not `change.linkRef.id`) to align with `lifecycle.ts`/`effectiveChanges.ts`'s
		// sibling folds — the two fields are independently settable on `Changelog.LinkAdded`/`LinkDeleted` and
		// nothing enforces they stay equal (defect-9 hardening: prevents silent divergence from siblings).
		const anchor = findNewestLifecycleEntry(changes, (change) => change.linkId === linkId);

		if (!anchor) {
			return undefined;
		}

		const deletedChange = anchor.change;

		if (Changelog.LinkAdded.isInstance(deletedChange)) {
			return { outcome: "existing" };
		}

		// Prefer the document captured on the deletion itself (live-graph state at deletion time, so it already
		// includes any in-session link-document edits); fall back to the backward scan for entries that predate
		// capture (seeded/merged changelogs).
		const recoveredDoc =
			deletedChange.linkDocument ?? recoverDeletedLinkDocumentById(changes, anchor.index - 1, linkId);

		return { outcome: "recoverable", linkRef: deletedChange.linkRef, linkDocument: recoveredDoc };
	}
);

/**
 * Recovers a deleted link's changelog history by participants (relationship name, source, target) —
 * for restore call sites without a guaranteed `linkId`. Same newest-matching-lifecycle-entry anchor rule
 * as `deletedLink`; unlike `deletedLink`, the recovered `linkRef` is normalized to the caller's source
 * role via the same `normalizeEntityOrder` helper `linkByParticipants` uses — one shared function,
 * not a re-derived equivalence.
 * @experimental
 */
export function deletedLinkByParticipants(
	activityId: string,
	params: FindLinkParams
): Selector<DeletedLinkResult | undefined> {
	return (state) =>
		deletedLinkByParticipantsReselect(
			state,
			activityId,
			params.relationshipName,
			params.source.role,
			params.source.docRef,
			params.target.role,
			params.target.docRef
		);
}

const deletedLinkByParticipantsReselect = createSelector(
	[
		(state: object, activityId: string) => changelog(activityId)(state),
		(_state: object, _activityId: string, relationshipName: string) => relationshipName,
		(_state: object, _activityId: string, _rm: string, sourceRole: string) => sourceRole,
		(_state: object, _activityId: string, _rm: string, _sr: string, sourceDocRef: string) => sourceDocRef,
		(_state: object, _activityId: string, _rm: string, _sr: string, _sd: string, targetRole: string) => targetRole,
		(_state: object, _activityId: string, _rm: string, _sr: string, _sd: string, _tr: string, targetDocRef: string) =>
			targetDocRef
	],
	(
		changelogEntry,
		relationshipName,
		sourceRole,
		sourceDocRef,
		targetRole,
		targetDocRef
	): DeletedLinkResult | undefined => {
		if (!changelogEntry) {
			return undefined;
		}

		const params: FindLinkParams = {
			relationshipName,
			source: { role: sourceRole, docRef: sourceDocRef },
			target: { role: targetRole, docRef: targetDocRef }
		};
		const { changes } = changelogEntry;
		const anchor = findNewestLifecycleEntry(
			changes,
			(change) =>
				change.linkRef.linkDescriptor.relationshipModel === params.relationshipName &&
				matches(change.linkRef.linkDescriptor, params)
		);

		if (!anchor) {
			return undefined;
		}

		const deletedChange = anchor.change;

		if (Changelog.LinkAdded.isInstance(deletedChange)) {
			return { outcome: "existing" };
		}

		// Prefer the document captured on the deletion itself (live-graph state at deletion time, so it already
		// includes any in-session link-document edits); fall back to the backward scan for entries that predate
		// capture (seeded/merged changelogs).
		const recoveredDoc =
			deletedChange.linkDocument ?? recoverDeletedLinkDocumentByParams(changes, anchor.index - 1, params);

		return {
			outcome: "recoverable",
			linkRef: normalizeEntityOrder(deletedChange.linkRef, params.source.role),
			linkDocument: recoveredDoc
		};
	}
);

interface LifecycleEntryAnchor {
	readonly index: number;
	readonly change: Changelog.LinkAdded | Changelog.LinkDeleted;
}

/**
 * Reaches the same terminal-state determination as `lifecycle.ts`'s `classifyNext` via a
 * single-pass reverse scan; keep the two in sync.
 */
function findNewestLifecycleEntry(
	changes: readonly Changelog.Change[],
	matchesLink: (change: Changelog.LinkAdded | Changelog.LinkDeleted) => boolean
): LifecycleEntryAnchor | undefined {
	for (let i = changes.length - 1; i >= 0; i -= 1) {
		const change = changes[i];

		if (Changelog.LinkDocChanged.isInstance(change)) {
			continue;
		}

		if (!Changelog.LinkAdded.isInstance(change) && !Changelog.LinkDeleted.isInstance(change)) {
			continue;
		}

		if (!matchesLink(change)) {
			continue;
		}

		return { index: i, change };
	}

	return undefined;
}

function recoverDeletedLinkDocumentById(
	changes: readonly Changelog.Change[],
	startIndex: number,
	linkId: string
): object | undefined {
	for (let i = startIndex; i >= 0; i -= 1) {
		const change = changes[i];

		if (Changelog.LinkDocChanged.isInstance(change) && change.linkId === linkId) {
			return change.linkDocument;
		}

		if (Changelog.LinkAdded.isInstance(change) && change.linkId === linkId) {
			return change.linkDocument;
		}
	}

	return undefined;
}

function recoverDeletedLinkDocumentByParams(
	changes: readonly Changelog.Change[],
	startIndex: number,
	params: FindLinkParams
): object | undefined {
	for (let i = startIndex; i >= 0; i -= 1) {
		const change = changes[i];

		if (Changelog.LinkDocChanged.isInstance(change)) {
			const descriptor = change.linkRef.linkDescriptor;

			if (descriptor.relationshipModel === params.relationshipName && matches(descriptor, params)) {
				return change.linkDocument;
			}
		}

		if (Changelog.LinkAdded.isInstance(change)) {
			const descriptor = change.linkRef.linkDescriptor;

			if (descriptor.relationshipModel === params.relationshipName && matches(descriptor, params)) {
				return change.linkDocument;
			}
		}
	}

	return undefined;
}
