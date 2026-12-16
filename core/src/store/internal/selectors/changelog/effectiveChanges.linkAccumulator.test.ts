// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// Covers: ChangelogSelectors.effectiveChanges — the `finalizeLinkChangeAccumulator` state machine
// (add→delete cancellation, delete→re-add, modification-after-delete no-op, modification folding).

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

function linkAdded(linkId: string, sourceDocRef: string, targetDocRef: string): Changelog.LinkAdded {
	return { kind: "linkAdded", linkId, linkRef: makeLinkRef(linkId, sourceDocRef, targetDocRef) };
}

function linkDeleted(linkId: string, sourceDocRef: string, targetDocRef: string): Changelog.LinkDeleted {
	return { kind: "linkDeleted", linkId, linkRef: makeLinkRef(linkId, sourceDocRef, targetDocRef) };
}

function linkDocChanged(
	linkId: string,
	sourceDocRef: string,
	targetDocRef: string,
	overrides: Partial<Changelog.LinkDocChanged.DocumentReplacement> = {}
): Changelog.LinkDocChanged.DocumentReplacement {
	return {
		kind: "linkDocChanged",
		linkId,
		linkRef: makeLinkRef(linkId, sourceDocRef, targetDocRef),
		linkDocument: {},
		documentModelName: "TestLinkDocModel",
		...overrides
	};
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

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.changelog.effectiveChanges (link accumulator)", () => {
	test("add then delete of the same link cancels out to no change", () => {
		const state = stateWithChangelog([linkAdded("link-1", "src-1", "tgt-1"), linkDeleted("link-1", "src-1", "tgt-1")]);

		expect(effectiveChanges(ACTIVITY_ID)(state)).toEqual([]);
	});

	test("delete then re-add of the same link restores it and cancels out to no change", () => {
		const state = stateWithChangelog([linkDeleted("link-1", "src-1", "tgt-1"), linkAdded("link-1", "src-1", "tgt-1")]);

		expect(effectiveChanges(ACTIVITY_ID)(state)).toEqual([]);
	});

	test("a modification recorded after a deletion is a no-op — only the deletion survives", () => {
		const state = stateWithChangelog([
			linkDeleted("link-1", "src-1", "tgt-1"),
			linkDocChanged("link-1", "src-1", "tgt-1", { linkDocument: { note: "too late" } })
		]);

		const result = effectiveChanges(ACTIVITY_ID)(state);

		expect(result).toEqual([expect.objectContaining({ kind: "linkDeleted", linkId: "link-1" })]);
	});

	test("a modification following an addition folds into the addition instead of appearing separately", () => {
		const state = stateWithChangelog([
			linkAdded("link-1", "src-1", "tgt-1"),
			linkDocChanged("link-1", "src-1", "tgt-1", { linkDocument: { note: "revised" } })
		]);

		const result = effectiveChanges(ACTIVITY_ID)(state);

		expect(result).toHaveLength(1);
		expect(result[0]).toMatchObject({ kind: "linkAdded", linkId: "link-1", linkDocument: { note: "revised" } });
	});

	test("only the latest of several modifications after an addition is folded in", () => {
		const state = stateWithChangelog([
			linkAdded("link-1", "src-1", "tgt-1"),
			linkDocChanged("link-1", "src-1", "tgt-1", { linkDocument: { note: "first revision" } }),
			linkDocChanged("link-1", "src-1", "tgt-1", { linkDocument: { note: "final revision" } })
		]);

		const result = effectiveChanges(ACTIVITY_ID)(state);

		expect(result).toEqual([
			expect.objectContaining({ kind: "linkAdded", linkId: "link-1", linkDocument: { note: "final revision" } })
		]);
	});

	test("links sharing the same source docRef are ordered deletion, modification, then addition", () => {
		const state = stateWithChangelog([
			linkAdded("link-added", "src-1", "tgt-added"),
			linkDocChanged("link-modified", "src-1", "tgt-modified", { linkDocument: { note: "patched" } }),
			linkDeleted("link-deleted", "src-1", "tgt-deleted")
		]);

		const result = effectiveChanges(ACTIVITY_ID)(state);

		expect(result.map((change) => change.kind)).toEqual(["linkDeleted", "linkDocChanged", "linkAdded"]);
	});
});
