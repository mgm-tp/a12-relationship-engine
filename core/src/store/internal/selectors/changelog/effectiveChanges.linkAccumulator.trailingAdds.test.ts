// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// Covers: ChangelogSelectors.effectiveChanges - trailing runs of 2+ consecutive linkAdded entries after a
// linkDeleted. A deletion is never carried alongside a following addition: on a persisted link the pair is a
// restore and cancels, on a link created in this session only the final addition survives. These two sequences
// pin that a trailing run of adds changes neither outcome, which the single-trailing-add cases in
// effectiveChanges.linkAccumulator.sequences.test.ts cannot distinguish.

import { test, expect, describe } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { Changelog } from "../../state.js";

import { effectiveChanges } from "./effectiveChanges.js";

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

function linkAdded(
	linkId: string,
	sourceDocRef: string,
	targetDocRef: string,
	linkDocument?: object
): Changelog.LinkAdded {
	return { kind: "linkAdded", linkId, linkRef: makeLinkRef(linkId, sourceDocRef, targetDocRef), linkDocument };
}

function linkDeleted(linkId: string, sourceDocRef: string, targetDocRef: string): Changelog.LinkDeleted {
	return { kind: "linkDeleted", linkId, linkRef: makeLinkRef(linkId, sourceDocRef, targetDocRef) };
}

function stateWithChangelog(changes: Changelog.Change[]): object {
	return {
		activities: {
			[ACTIVITY_ID]: {
				id: ACTIVITY_ID,
				descriptor: { model: "RootModel", instance: "root-doc-1" },
				dataHolders: [
					{ descriptor: { type: "changelog", feature: "relationship" }, data: { changes, checkpoints: [] } }
				]
			}
		}
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.changelog.effectiveChanges (trailing adds after delete)", () => {
	test("delete -> add -> add: a restored persisted link stays restored across a further addition", () => {
		const state = stateWithChangelog([
			linkDeleted("link-1", "src-1", "tgt-1"),
			linkAdded("link-1", "src-1", "tgt-1", { note: "v1" }),
			linkAdded("link-1", "src-1", "tgt-1", { note: "v2" })
		]);

		expect(effectiveChanges(ACTIVITY_ID)(state)).toEqual([]);
	});

	test("add -> delete -> add -> add: the earlier deletion does not survive the trailing run of adds", () => {
		const state = stateWithChangelog([
			linkAdded("link-1", "src-1", "tgt-1", { note: "original" }),
			linkDeleted("link-1", "src-1", "tgt-1"),
			linkAdded("link-1", "src-1", "tgt-1", { note: "v1" }),
			linkAdded("link-1", "src-1", "tgt-1", { note: "v2" })
		]);

		const result = effectiveChanges(ACTIVITY_ID)(state);

		expect(result.map((change) => change.kind)).toEqual(["linkAdded"]);
		expect(result[0]).toMatchObject({ kind: "linkAdded", linkId: "link-1", linkDocument: { note: "v2" } });
	});
});
