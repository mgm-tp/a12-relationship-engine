// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// Covers: ChangelogSelectors.effectiveChanges — restoring a link that is already persisted on the server
// (A12RE-333). The restore appends a `linkAdded` after the `linkDeleted`. Emitting both as save requests
// makes DataServices reject the creation against the link that still exists ("Duplicated link constraint
// violated"), so a restored persisted link must produce no link request at all.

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

function linkDocChanged(linkId: string, sourceDocRef: string, targetDocRef: string, linkDocument: object) {
	return {
		kind: "linkDocChanged",
		linkId,
		linkRef: makeLinkRef(linkId, sourceDocRef, targetDocRef),
		linkDocument
	} as Changelog.Change;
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

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.changelog.effectiveChanges (restored link)", () => {
	test("delete -> add on a persisted link is a restore and produces no link request", () => {
		const state = stateWithChangelog([linkDeleted("link-1", "src-1", "tgt-1"), linkAdded("link-1", "src-1", "tgt-1")]);

		expect(effectiveChanges(ACTIVITY_ID)(state).map((change) => change.kind)).toEqual([]);
	});

	test("delete -> add -> delete on a persisted link deletes it again", () => {
		const state = stateWithChangelog([
			linkDeleted("link-1", "src-1", "tgt-1"),
			linkAdded("link-1", "src-1", "tgt-1"),
			linkDeleted("link-1", "src-1", "tgt-1")
		]);

		expect(effectiveChanges(ACTIVITY_ID)(state).map((change) => change.kind)).toEqual(["linkDeleted"]);
	});

	test("delete -> add -> edit on a persisted link modifies the surviving link", () => {
		const state = stateWithChangelog([
			linkDeleted("link-1", "src-1", "tgt-1"),
			linkAdded("link-1", "src-1", "tgt-1"),
			linkDocChanged("link-1", "src-1", "tgt-1", { note: "edited" })
		]);

		const result = effectiveChanges(ACTIVITY_ID)(state);

		expect(result.map((change) => change.kind)).toEqual(["linkDocChanged"]);
		expect(result[0]).toMatchObject({ linkId: "link-1", linkDocument: { note: "edited" } });
	});

	test("add -> delete -> add on a link created in this session creates it once", () => {
		const state = stateWithChangelog([
			linkAdded("link-1", "src-1", "tgt-1"),
			linkDeleted("link-1", "src-1", "tgt-1"),
			linkAdded("link-1", "src-1", "tgt-1", { note: "v2" })
		]);

		const result = effectiveChanges(ACTIVITY_ID)(state);

		expect(result.map((change) => change.kind)).toEqual(["linkAdded"]);
		expect(result[0]).toMatchObject({ linkId: "link-1", linkDocument: { note: "v2" } });
	});
});
