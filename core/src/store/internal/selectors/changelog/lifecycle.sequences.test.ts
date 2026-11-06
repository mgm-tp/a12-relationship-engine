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

// Covers: ChangelogSelectors.lifecycleStates(ByDoc/ByLink) — multi-event chains beyond lifecycle.test.ts's
// single-transition cases, plus a byDoc/byLink parity cross-check (both walk the same `classifyNext` fold,
// keyed differently) and a divergence case where the byDoc aggregation loses per-link precision. Written
// against the pre-refactor implementation to lock in behavior before the two selectors were rewritten to
// share one fold-walker.

import { test, expect, describe } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { Changelog } from "../../state.js";

import { lifecycleStatesByDoc, lifecycleStatesByLink } from "./lifecycle.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_MODEL = "TestRel";
const SOURCE_ROLE = "source";
const TARGET_ROLE = "target";

function makeLinkRef(linkId: string, sourceDocRef: string, targetDocRef: string): Relationship.LinkRef {
	return {
		id: linkId,
		linkDescriptor: {
			relationshipModel: RELATIONSHIP_MODEL,
			entities: [
				{ role: SOURCE_ROLE, docRef: sourceDocRef },
				{ role: TARGET_ROLE, docRef: targetDocRef }
			]
		}
	};
}

function linkAdded(linkId: string, sourceDocRef: string, targetDocRef: string): Changelog.LinkAdded {
	return { kind: "linkAdded", linkId, linkRef: makeLinkRef(linkId, sourceDocRef, targetDocRef) };
}

function linkDeleted(linkId: string, sourceDocRef: string, targetDocRef: string): Changelog.LinkDeleted {
	return { kind: "linkDeleted", linkId, linkRef: makeLinkRef(linkId, sourceDocRef, targetDocRef) };
}

function stateWithChangelog(changes: Changelog.Change[]): object {
	return {
		activities: {
			[ACTIVITY_ID]: {
				id: ACTIVITY_ID,
				dataHolders: [
					{ descriptor: { type: "changelog", feature: "relationship" }, data: { changes, checkpoints: [] } }
				]
			}
		}
	};
}

const statesByDoc = (state: object, sourceDocRef?: string) =>
	lifecycleStatesByDoc(ACTIVITY_ID, sourceDocRef, RELATIONSHIP_MODEL, TARGET_ROLE)(state);

const statesByLink = (state: object, sourceDocRef?: string) =>
	lifecycleStatesByLink(ACTIVITY_ID, sourceDocRef, RELATIONSHIP_MODEL, TARGET_ROLE)(state);

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.changelog.lifecycle (sequences)", () => {
	test("add -> delete -> add: re-add after withdrawal classifies as added again", () => {
		const state = stateWithChangelog([
			linkAdded("link-1", "src-1", "tgt-1"),
			linkDeleted("link-1", "src-1", "tgt-1"),
			linkAdded("link-1", "src-1", "tgt-1")
		]);

		const byDoc = statesByDoc(state);
		const byLink = statesByLink(state);

		expect(byDoc.added).toEqual(["tgt-1"]);
		expect(byDoc.withdrawn).toEqual([]);
		expect(byLink.added).toEqual(["link-1"]);
		expect(byLink.withdrawn).toEqual([]);
	});

	test("add -> delete -> add -> delete: the second withdrawal is the terminal state", () => {
		const state = stateWithChangelog([
			linkAdded("link-1", "src-1", "tgt-1"),
			linkDeleted("link-1", "src-1", "tgt-1"),
			linkAdded("link-1", "src-1", "tgt-1"),
			linkDeleted("link-1", "src-1", "tgt-1")
		]);

		const byDoc = statesByDoc(state);
		const byLink = statesByLink(state);

		expect(byDoc.withdrawn).toEqual(["tgt-1"]);
		expect(byDoc.added).toEqual([]);
		expect(byLink.withdrawn).toEqual(["link-1"]);
		expect(byLink.added).toEqual([]);
	});

	test("parity: a 5-event single-link chain classifies identically byDoc and byLink", () => {
		const state = stateWithChangelog([
			linkAdded("link-1", "src-1", "tgt-1"),
			linkDeleted("link-1", "src-1", "tgt-1"),
			linkAdded("link-1", "src-1", "tgt-1"),
			linkDeleted("link-1", "src-1", "tgt-1"),
			linkAdded("link-1", "src-1", "tgt-1")
		]);

		const byDoc = statesByDoc(state);
		const byLink = statesByLink(state);

		expect(byDoc).toEqual({ added: ["tgt-1"], removed: [], withdrawn: [], inherited: [] });
		expect(byLink).toEqual({ added: ["link-1"], removed: [], withdrawn: [], inherited: [] });
	});

	test("divergence: two links to the same target with different terminal states — byDoc aggregates, byLink does not", () => {
		const state = stateWithChangelog([
			linkAdded("link-1", "src-1", "tgt-1"),
			linkAdded("link-2", "src-1", "tgt-1"),
			linkDeleted("link-2", "src-1", "tgt-1")
		]);

		const byDoc = statesByDoc(state);
		const byLink = statesByLink(state);

		// byDoc keys solely by target docRef: link-1's still-live add and link-2's withdrawal
		// fold into a single "tgt-1" accumulator, and the withdrawal (the later event) wins.
		expect(byDoc).toEqual({ added: [], removed: [], withdrawn: ["tgt-1"], inherited: [] });

		// byLink keys by linkId, so the two links' divergent terminal states are both visible.
		expect(byLink.added).toEqual(["link-1"]);
		expect(byLink.withdrawn).toEqual(["link-2"]);
	});
});
