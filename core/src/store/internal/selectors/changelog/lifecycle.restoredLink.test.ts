// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// Covers: ChangelogSelectors.lifecycleStatesByDoc / lifecycleStatesByLink — restoring a link that is already
// persisted on the server (A12RE-333). The restore leaves the relationship as the server already has it, so the
// row belongs to none of the lifecycle sets. Classifying it as "added" styles an untouched link as newly added
// and counts it in the added badge.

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

const statesByDoc = (state: object) =>
	lifecycleStatesByDoc(ACTIVITY_ID, "src-1", RELATIONSHIP_MODEL, TARGET_ROLE)(state);

const statesByLink = (state: object) =>
	lifecycleStatesByLink(ACTIVITY_ID, "src-1", RELATIONSHIP_MODEL, TARGET_ROLE)(state);

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.changelog.lifecycle (restored link)", () => {
	test("delete -> add on a persisted link belongs to no lifecycle set", () => {
		const state = stateWithChangelog([linkDeleted("link-1", "src-1", "tgt-1"), linkAdded("link-1", "src-1", "tgt-1")]);

		expect(statesByDoc(state)).toMatchObject({ added: [], removed: [], withdrawn: [] });
		expect(statesByLink(state)).toMatchObject({ added: [], removed: [], withdrawn: [] });
	});

	test("delete -> add -> delete on a persisted link is removed, not withdrawn", () => {
		const state = stateWithChangelog([
			linkDeleted("link-1", "src-1", "tgt-1"),
			linkAdded("link-1", "src-1", "tgt-1"),
			linkDeleted("link-1", "src-1", "tgt-1")
		]);

		expect(statesByDoc(state)).toMatchObject({ added: [], removed: ["tgt-1"], withdrawn: [] });
		expect(statesByLink(state)).toMatchObject({ added: [], removed: ["link-1"], withdrawn: [] });
	});

	test("delete of a persisted link -> add of a new link to the same target is added, since only the removed link's own re-add is a restore", () => {
		const state = stateWithChangelog([linkDeleted("link-1", "src-1", "tgt-1"), linkAdded("link-2", "src-1", "tgt-1")]);

		expect(statesByDoc(state)).toMatchObject({ added: ["tgt-1"], removed: [], withdrawn: [] });
		expect(statesByLink(state)).toMatchObject({ added: ["link-2"], removed: ["link-1"], withdrawn: [] });
	});
});
