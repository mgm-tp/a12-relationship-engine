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

	test("delete then re-add of the same link keeps both entries, deletion before the re-addition", () => {
		const state = stateWithChangelog([linkDeleted("link-1", "src-1", "tgt-1"), linkAdded("link-1", "src-1", "tgt-1")]);

		const result = effectiveChanges(ACTIVITY_ID)(state);

		expect(result).toHaveLength(2);
		expect(result[0]).toMatchObject({ kind: "linkDeleted", linkId: "link-1" });
		expect(result[1]).toMatchObject({ kind: "linkAdded", linkId: "link-1" });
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
