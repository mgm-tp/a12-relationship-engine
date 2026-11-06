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

// Covers: ChangelogSelectors.effectiveChanges — multi-event link chains beyond the 2-3 event cases in
// effectiveChanges.linkAccumulator.test.ts. Expected values are derived from the deduplication contract in
// documentation/relationship/src/internal-changelog-document-graph.adoc ("Effective-changes deduplication"):
// add→delete neutralizes; delete→add is preserved as both; modifications fold into the addition they follow.
// Written against the pre-refactor implementation to lock in behavior before the accumulator was rewritten
// as a bounded fold.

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

function linkDocChanged(
	linkId: string,
	sourceDocRef: string,
	targetDocRef: string,
	linkDocument: object
): Changelog.LinkDocChanged.DocumentReplacement {
	return {
		kind: "linkDocChanged",
		linkId,
		linkRef: makeLinkRef(linkId, sourceDocRef, targetDocRef),
		linkDocument,
		documentModelName: "TestLinkDocModel"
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

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.changelog.effectiveChanges (link accumulator sequences)", () => {
	test("add -> delete -> add -> edit: preserved as delete-then-add, edit folded into the re-addition", () => {
		const state = stateWithChangelog([
			linkAdded("link-1", "src-1", "tgt-1", { note: "v1" }),
			linkDeleted("link-1", "src-1", "tgt-1"),
			linkAdded("link-1", "src-1", "tgt-1", { note: "v2" }),
			linkDocChanged("link-1", "src-1", "tgt-1", { note: "v3" })
		]);

		const result = effectiveChanges(ACTIVITY_ID)(state);

		expect(result.map((change) => change.kind)).toEqual(["linkDeleted", "linkAdded"]);
		expect(result[1]).toMatchObject({ kind: "linkAdded", linkId: "link-1", linkDocument: { note: "v3" } });
	});

	test("add -> delete -> add -> delete: the newest lifecycle event is a deletion, net effect is neutralised", () => {
		const state = stateWithChangelog([
			linkAdded("link-1", "src-1", "tgt-1"),
			linkDeleted("link-1", "src-1", "tgt-1"),
			linkAdded("link-1", "src-1", "tgt-1"),
			linkDeleted("link-1", "src-1", "tgt-1")
		]);

		expect(effectiveChanges(ACTIVITY_ID)(state)).toEqual([]);
	});

	test("delete -> add -> edit: preserved as delete-then-add, edit folded into the addition", () => {
		const state = stateWithChangelog([
			linkDeleted("link-1", "src-1", "tgt-1"),
			linkAdded("link-1", "src-1", "tgt-1", { note: "v1" }),
			linkDocChanged("link-1", "src-1", "tgt-1", { note: "v2" })
		]);

		const result = effectiveChanges(ACTIVITY_ID)(state);

		expect(result.map((change) => change.kind)).toEqual(["linkDeleted", "linkAdded"]);
		expect(result[1]).toMatchObject({ kind: "linkAdded", linkId: "link-1", linkDocument: { note: "v2" } });
	});

	test("add -> edit -> delete: add+delete neutralise, the intervening edit is discarded with it", () => {
		const state = stateWithChangelog([
			linkAdded("link-1", "src-1", "tgt-1"),
			linkDocChanged("link-1", "src-1", "tgt-1", { note: "v1" }),
			linkDeleted("link-1", "src-1", "tgt-1")
		]);

		expect(effectiveChanges(ACTIVITY_ID)(state)).toEqual([]);
	});

	test("add -> edit -> delete -> add: re-addition carries no document (the earlier edit predates the deletion)", () => {
		const state = stateWithChangelog([
			linkAdded("link-1", "src-1", "tgt-1", { note: "original" }),
			linkDocChanged("link-1", "src-1", "tgt-1", { note: "discarded-with-the-delete" }),
			linkDeleted("link-1", "src-1", "tgt-1"),
			linkAdded("link-1", "src-1", "tgt-1", { note: "re-added" })
		]);

		const result = effectiveChanges(ACTIVITY_ID)(state);

		expect(result.map((change) => change.kind)).toEqual(["linkDeleted", "linkAdded"]);
		expect(result[1]).toMatchObject({ kind: "linkAdded", linkId: "link-1", linkDocument: { note: "re-added" } });
	});
});
