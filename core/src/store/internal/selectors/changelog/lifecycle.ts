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
import { findDistinctTargetEntity } from "../../utils/linkParticipantPredicate.js";
import { createSelector } from "../selector.js";

import { changelog } from "./changelog.js";

/**
 * Possible lifecycle states for a link or target doc reference.
 * @internal
 */
export type LifecycleState = "added" | "removed" | "withdrawn";

/**
 * Partitioned arrays of target docRefs by their effective lifecycle state.
 * @experimental
 */
export interface LifecycleSets {
	added: readonly string[];
	removed: readonly string[];
	withdrawn: readonly string[];
	/** Target docRefs whose effective (non-withdrawn) `linkAdded` carries `inherited: true`. */
	inherited: readonly string[];
}

/**
 * Derives lifecycle sets (added/removed/withdrawn/inherited) for link targets matching the given relationship model,
 * optional source, and target role. Keyed by target docRef.
 *
 * `sourceDocRef` scopes matching to the links of one source document. Passed as `undefined`, it widens the match to
 * every link of `relationshipName`/`targetRole` in the whole activity — a deliberate, activity-wide query, not an
 * omission. Both forms agree outside Composed Document Model repeats; under nested repeats, `undefined` attributes
 * sibling instances' links to this one.
 * @experimental
 */
export function lifecycleStatesByDoc(
	activityId: string,
	sourceDocRef: string | undefined,
	relationshipName: string,
	targetRole: string
): Selector<LifecycleSets> {
	return (state) => lifecycleStatesByDocReselect(state, activityId, relationshipName, sourceDocRef, targetRole);
}

const lifecycleStatesByDocReselect = createSelector(
	[
		(state: object, activityId: string) => changelog(activityId)(state),
		(_state: object, _activityId: string, relationshipName: string) => relationshipName,
		(_state: object, _activityId: string, _relationshipName: string, sourceDocRef: string | undefined) => sourceDocRef,
		(
			_state: object,
			_activityId: string,
			_relationshipName: string,
			_sourceDocRef: string | undefined,
			targetRole: string
		) => targetRole
	],
	(changelogEntry, relationshipName, sourceDocRef, targetRole): LifecycleSets =>
		foldLifecycleStates(changelogEntry, relationshipName, (change) =>
			resolveTargetDocRef(change.linkRef.linkDescriptor.entities, sourceDocRef, targetRole)
		)
);

/** @internal */
interface LinkLifecycleAccumulator {
	readonly state: LifecycleState;
	readonly hasPriorAdd: boolean;
}

function classifyNext(
	prev: LinkLifecycleAccumulator | undefined,
	changeKind: "linkAdded" | "linkDeleted"
): LinkLifecycleAccumulator {
	if (changeKind === "linkAdded") {
		return { state: "added", hasPriorAdd: true };
	}

	return prev?.hasPriorAdd ? { state: "withdrawn", hasPriorAdd: true } : { state: "removed", hasPriorAdd: false };
}

/**
 * Resolves the target docRef for a link's entities given the caller's source/role filter, or `undefined` if no match.
 * A falsy `sourceDocRef` skips the source check entirely (activity-wide contract — see `lifecycleStatesByDoc`),
 * falling back to the conventional entity-order heuristic (`entities[1]`) when no `targetRole` is given either.
 * When both `sourceDocRef` and `targetRole` are given, delegates to `linkParticipantPredicate.ts`'s
 * `findDistinctTargetEntity` — the source and target participant must be two different
 * entities of the link (see that module's docs for why).
 */
function resolveTargetDocRef(
	entities: Relationship.LinkDescriptor["entities"],
	sourceDocRef: string | undefined,
	targetRole: string
): string | undefined {
	if (sourceDocRef) {
		if (!entities.some((e) => e.docRef === sourceDocRef)) {
			return undefined;
		}

		if (!targetRole) {
			return entities.find((e) => e.docRef !== sourceDocRef)?.docRef;
		}

		return findDistinctTargetEntity(
			entities,
			(e) => e.docRef === sourceDocRef,
			(e) => e.role === targetRole
		)?.docRef;
	}

	return targetRole ? entities.find((e) => e.role === targetRole)?.docRef : entities[1]?.docRef;
}

/**
 * Shared fold walker for both lifecycle views: walks matching `LinkAdded`/`LinkDeleted` changelog entries and
 * classifies each by the caller-supplied grouping key (target docRef for `lifecycleStatesByDoc`, linkId for
 * `lifecycleStatesByLink`). `keyOf` returning `undefined` skips the entry (no match for the caller's filter).
 */
function foldLifecycleStates(
	changelogEntry: { readonly changes: readonly Changelog.Change[] } | undefined,
	relationshipName: string,
	keyOf: (change: Changelog.LinkAdded | Changelog.LinkDeleted) => string | undefined
): LifecycleSets {
	const added = new Set<string>();
	const removed = new Set<string>();
	const withdrawn = new Set<string>();
	const inherited = new Set<string>();

	if (!changelogEntry) {
		return { added: [], removed: [], withdrawn: [], inherited: [] };
	}

	const acc = new Map<string, LinkLifecycleAccumulator>();
	const lastLinkAddedInheritedByKey = new Map<string, boolean>();

	for (const change of changelogEntry.changes) {
		if (!Changelog.LinkAdded.isInstance(change) && !Changelog.LinkDeleted.isInstance(change)) {
			continue;
		}

		if (change.linkRef.linkDescriptor.relationshipModel !== relationshipName) {
			continue;
		}

		const key = keyOf(change);

		if (!key) {
			continue;
		}

		const prev = acc.get(key);
		acc.set(key, classifyNext(prev, change.kind));

		if (Changelog.LinkAdded.isInstance(change)) {
			lastLinkAddedInheritedByKey.set(key, change.inherited ?? false);
		}
	}

	for (const [key, { state }] of acc) {
		if (state === "added") {
			added.add(key);

			if (lastLinkAddedInheritedByKey.get(key)) {
				inherited.add(key);
			}
		} else if (state === "withdrawn") {
			withdrawn.add(key);
		} else {
			removed.add(key);
		}
	}

	return {
		added: Array.from(added),
		removed: Array.from(removed),
		withdrawn: Array.from(withdrawn),
		inherited: Array.from(inherited)
	};
}

/**
 * Combined lifecycle sets for both doc-keyed and link-keyed views of the same relationship params.
 * @experimental
 */
export interface LifecycleStates {
	/** Lifecycle sets keyed by target docRef. */
	readonly byDoc: LifecycleSets;
	/** Lifecycle sets keyed by link ID. */
	readonly byLink: LifecycleSets;
}

/**
 * Returns combined lifecycle sets keyed by target docRef (`byDoc`) and by linkId (`byLink`).
 * Same `sourceDocRef` contract as `lifecycleStatesByDoc` — omit (pass `undefined`) only for intentional
 * activity-wide matching.
 * @experimental
 */
export function lifecycleStates(
	activityId: string,
	sourceDocRef: string | undefined,
	relationshipName: string,
	targetRole: string
): Selector<LifecycleStates> {
	return (state) => ({
		byDoc: lifecycleStatesByDocReselect(state, activityId, relationshipName, sourceDocRef, targetRole),
		byLink: lifecycleStatesByLinkReselect(state, activityId, relationshipName, sourceDocRef, targetRole)
	});
}

/**
 * Per-`linkId` lifecycle sets for exclude-mode row consumers. Like `ChangelogSelectors.lifecycleStatesByDoc`
 * (same `sourceDocRef` widening contract) but keyed by `change.linkId`.
 * @experimental
 */
export function lifecycleStatesByLink(
	activityId: string,
	sourceDocRef: string | undefined,
	relationshipName: string,
	targetRole: string
): Selector<LifecycleSets> {
	return (state) => lifecycleStatesByLinkReselect(state, activityId, relationshipName, sourceDocRef, targetRole);
}

const lifecycleStatesByLinkReselect = createSelector(
	[
		(state: object, activityId: string) => changelog(activityId)(state),
		(_state: object, _activityId: string, relationshipName: string) => relationshipName,
		(_state: object, _activityId: string, _relationshipName: string, sourceDocRef: string | undefined) => sourceDocRef,
		(
			_state: object,
			_activityId: string,
			_relationshipName: string,
			_sourceDocRef: string | undefined,
			targetRole: string
		) => targetRole
	],
	(changelogEntry, relationshipName, sourceDocRef, targetRole): LifecycleSets =>
		foldLifecycleStates(changelogEntry, relationshipName, (change) =>
			resolveTargetDocRef(change.linkRef.linkDescriptor.entities, sourceDocRef, targetRole) ? change.linkId : undefined
		)
);
