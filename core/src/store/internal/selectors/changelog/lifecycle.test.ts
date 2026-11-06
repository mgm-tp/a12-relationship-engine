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

import { test, expect, describe } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { Changelog } from "../../state.js";

import { lifecycleStates, lifecycleStatesByDoc, lifecycleStatesByLink } from "./lifecycle.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_MODEL = "TestRel";
const SOURCE_ROLE = "source";
const TARGET_ROLE = "target";

function makeLinkRef(
	linkId: string,
	sourceDocRef: string,
	targetDocRef: string,
	opts: { targetRole?: string } = {}
): Relationship.LinkRef {
	return {
		id: linkId,
		linkDescriptor: {
			relationshipModel: RELATIONSHIP_MODEL,
			entities: [
				{ role: SOURCE_ROLE, docRef: sourceDocRef },
				{ role: opts.targetRole ?? TARGET_ROLE, docRef: targetDocRef }
			]
		}
	};
}

function linkAdded(
	linkId: string,
	sourceDocRef: string,
	targetDocRef: string,
	inherited?: boolean
): Changelog.LinkAdded {
	return {
		kind: "linkAdded",
		linkId,
		linkRef: makeLinkRef(linkId, sourceDocRef, targetDocRef),
		inherited
	};
}

function linkDeleted(linkId: string, sourceDocRef: string, targetDocRef: string): Changelog.LinkDeleted {
	return {
		kind: "linkDeleted",
		linkId,
		linkRef: makeLinkRef(linkId, sourceDocRef, targetDocRef)
	};
}

function stateWithChangelog(changes: Changelog.Change[]): object {
	return {
		activities: {
			[ACTIVITY_ID]: {
				id: ACTIVITY_ID,
				dataHolders: [
					{
						descriptor: { type: "changelog", feature: "relationship" },
						data: { changes, checkpoints: [] }
					}
				]
			}
		}
	};
}

const statesByDoc = (state: object, sourceDocRef?: string) =>
	lifecycleStatesByDoc(ACTIVITY_ID, sourceDocRef, RELATIONSHIP_MODEL, TARGET_ROLE)(state);
const statesByLink = (state: object, sourceDocRef?: string) =>
	lifecycleStatesByLink(ACTIVITY_ID, sourceDocRef, RELATIONSHIP_MODEL, TARGET_ROLE)(state);
const combinedStates = (state: object, sourceDocRef?: string) =>
	lifecycleStates(ACTIVITY_ID, sourceDocRef, RELATIONSHIP_MODEL, TARGET_ROLE)(state);

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.changelog.lifecycle", () => {
	describe("lifecycleStatesByDoc", () => {
		test("returns empty sets when changelog is absent", () => {
			const state = { activities: { [ACTIVITY_ID]: { id: ACTIVITY_ID, dataHolders: [] } } };
			const result = statesByDoc(state);

			expect(result).toEqual({ added: [], removed: [], withdrawn: [], inherited: [] });
		});

		test("classifies added link target as added", () => {
			const state = stateWithChangelog([linkAdded("link-1", "src-1", "tgt-1")]);
			const result = statesByDoc(state);

			expect(result.added).toEqual(["tgt-1"]);
			expect(result.removed).toEqual([]);
			expect(result.withdrawn).toEqual([]);
		});

		test("classifies deleted-without-prior-add as removed", () => {
			const state = stateWithChangelog([linkDeleted("link-1", "src-1", "tgt-1")]);
			const result = statesByDoc(state);

			expect(result.removed).toEqual(["tgt-1"]);
			expect(result.added).toEqual([]);
		});

		test("classifies add-then-delete as withdrawn", () => {
			const state = stateWithChangelog([
				linkAdded("link-1", "src-1", "tgt-1"),
				linkDeleted("link-1", "src-1", "tgt-1")
			]);
			const result = statesByDoc(state);

			expect(result.withdrawn).toEqual(["tgt-1"]);
			expect(result.added).toEqual([]);
			expect(result.removed).toEqual([]);
		});

		test("marks inherited link target in inherited set", () => {
			const state = stateWithChangelog([linkAdded("link-1", "src-1", "tgt-1", true)]);
			const result = statesByDoc(state);

			expect(result.added).toContain("tgt-1");
			expect(result.inherited).toContain("tgt-1");
		});

		test("filters by sourceDocRef when provided", () => {
			const state = stateWithChangelog([linkAdded("link-1", "src-1", "tgt-1"), linkAdded("link-2", "src-2", "tgt-2")]);
			const result = statesByDoc(state, "src-1");

			expect(result.added).toEqual(["tgt-1"]);
		});
	});

	describe("lifecycleStatesByLink", () => {
		test("classifies added link by linkId", () => {
			const state = stateWithChangelog([linkAdded("link-1", "src-1", "tgt-1")]);
			const result = statesByLink(state);

			expect(result.added).toEqual(["link-1"]);
			expect(result.removed).toEqual([]);
		});

		test("classifies multiple links to same target docRef independently", () => {
			const state = stateWithChangelog([linkAdded("link-1", "src-1", "tgt-1"), linkAdded("link-2", "src-1", "tgt-1")]);
			const result = statesByLink(state);

			expect(result.added).toContain("link-1");
			expect(result.added).toContain("link-2");
		});
	});

	describe("lifecycleStates (combined)", () => {
		test("returns byDoc and byLink views for the same params", () => {
			const state = stateWithChangelog([linkAdded("link-1", "src-1", "tgt-1"), linkAdded("link-2", "src-1", "tgt-1")]);
			const result = combinedStates(state);

			expect(result.byDoc.added).toEqual(["tgt-1"]);
			expect(result.byLink.added).toContain("link-1");
			expect(result.byLink.added).toContain("link-2");
		});

		test("returns empty sets for both views when no changes", () => {
			const state = stateWithChangelog([]);
			const result = combinedStates(state);

			expect(result.byDoc).toEqual({ added: [], removed: [], withdrawn: [], inherited: [] });
			expect(result.byLink).toEqual({ added: [], removed: [], withdrawn: [], inherited: [] });
		});
	});
});
