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

import { expectSaga } from "redux-saga-test-plan";
import { vi } from "vitest";

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { Changelog } from "../../../../store/index.js";
import { ChangelogSelectors, type DocumentGraph } from "../../../../store/index.js";

import { buildMergeChanges } from "./handleMergeSave.js";
import { isLinkChange } from "./linkChange.js";
import type { SaveState } from "./types.js";

export const ACTIVITY_ID = "child-1";
export const PARENT_ACTIVITY_ID = "parent-1";
export const PARENT_ROOT_DOC_REF = "RootModel/1";
export const OTHER_ENTITY_DOC_REF = "RoomModel/7";

export type LinkChangeBuilder = (
	entities: Relationship.LinkEntitySpec[],
	options?: { linkId?: string; inherited?: boolean }
) => Changelog.LinkAdded | Changelog.LinkDeleted | Changelog.LinkDocChanged.FieldPatch;

/** Centralizes the single `returnValue` cast `expectSaga` leaves untyped. */
export async function runMergeChanges(changes: readonly Changelog.Change[]): Promise<Changelog.Change[]> {
	const result = await expectSaga(buildMergeChanges, buildSaveState(changes)).run();

	return result.returnValue as Changelog.Change[];
}

export function linkEntitiesOf(change: Changelog.Change | undefined): Relationship.LinkEntitySpec[] | undefined {
	return change && isLinkChange(change) ? change.linkRef.linkDescriptor.entities : undefined;
}

export function buildLinkRef(entities: Relationship.LinkEntitySpec[], linkId = "link-1"): Relationship.LinkRef {
	return {
		id: linkId,
		linkDescriptor: {
			relationshipModel: "FacilityToRoom",
			entities
		}
	};
}

export function buildLinkDocChanged(
	entities: Relationship.LinkEntitySpec[],
	options: { linkId?: string; inherited?: boolean } = {}
): Changelog.LinkDocChanged.FieldPatch {
	const { linkId = "link-1", inherited } = options;

	return {
		kind: "linkDocChanged",
		linkId,
		linkRef: buildLinkRef(entities, linkId),
		inherited,
		documentModelName: "LinkDocModel",
		path: [],
		value: "new value"
	};
}

export function buildLinkAdded(
	entities: Relationship.LinkEntitySpec[],
	options: { linkId?: string; inherited?: boolean } = {}
): Changelog.LinkAdded {
	const { linkId = "link-1", inherited } = options;

	return {
		kind: "linkAdded",
		linkId,
		linkRef: buildLinkRef(entities, linkId),
		inherited
	};
}

export function buildLinkDeleted(
	entities: Relationship.LinkEntitySpec[],
	options: { linkId?: string; inherited?: boolean } = {}
): Changelog.LinkDeleted {
	const { linkId = "link-1", inherited } = options;

	return {
		kind: "linkDeleted",
		linkId,
		linkRef: buildLinkRef(entities, linkId),
		inherited
	};
}

export const LINK_CHANGE_BUILDERS: readonly (readonly [string, LinkChangeBuilder])[] = [
	["linkDocChanged", buildLinkDocChanged],
	["linkAdded", buildLinkAdded],
	["linkDeleted", buildLinkDeleted]
];

function buildSaveState(changes: readonly Changelog.Change[]): Extract<SaveState, { kind: "merge" }> {
	return {
		kind: "merge",
		activityId: ACTIVITY_ID,
		parentActivityId: PARENT_ACTIVITY_ID,
		changes
	};
}

export function buildActivity(descriptor: Activity.Descriptor): Activity {
	const partial: Partial<Activity> = { descriptor };

	return partial as Activity;
}

export function mockNonDraftingActivity(): void {
	vi.spyOn(ActivitySelectors, "activityById").mockReturnValue(() =>
		buildActivity({ instance: PARENT_ROOT_DOC_REF, model: "RootModel" })
	);
}

export function mockParentContext(rootDocRef: string | undefined, documentGraph?: DocumentGraph): void {
	vi.spyOn(ChangelogSelectors, "parentActivityContext").mockReturnValue(() =>
		rootDocRef === undefined ? undefined : { changelog: { changes: [], checkpoints: [] }, rootDocRef, documentGraph }
	);
}

/** Seeds the full activity changelog `buildMergeChanges` reads to distinguish inherited parent-root links. */
export function mockFullChangelog(changes: readonly Changelog.Change[] = []): void {
	vi.spyOn(ChangelogSelectors, "changelog").mockReturnValue(() => ({ changes: [...changes], checkpoints: [] }));
}

/**
 * `linkIdsByDocId` is kept in sync with the link's entities so BFS-based traversal (e.g.
 * `resolveSeedFromParent`) can actually discover the link, matching real Document Graph invariants.
 */
export function buildParentDocumentGraph(entities: Relationship.LinkEntitySpec[], linkId = "link-1"): DocumentGraph {
	const linkIdsByDocId: Record<string, string[]> = {};

	for (const entity of entities) {
		if (!entity.docRef) {
			continue;
		}

		linkIdsByDocId[entity.docRef] = [...(linkIdsByDocId[entity.docRef] ?? []), linkId];
	}

	return {
		documents: { byDocRef: {} },
		links: {
			byId: { [linkId]: { linkRef: buildLinkRef(entities, linkId) } },
			linkIdsByDocId
		},
		changelogIndex: 0
	};
}
