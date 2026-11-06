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

// Covers: ChangelogSelectors.effectiveChanges — trailing runs of 2+ consecutive linkAdded entries
// after a linkDeleted (defect 1). This branch's `precedingDeletion` is transient: it is recomputed
// fresh from only the immediately preceding fold state on every linkAdded, so it survives exactly one
// post-delete addition, not an unbounded run. All 5 cases in
// effectiveChanges.linkAccumulator.sequences.test.ts end in a trailing run of exactly one add and
// cannot distinguish this from the alternative "sticky" policy (where the captured deletion survives
// any number of subsequent adds) — these two sequences close that gap and pin the transient policy as
// the intended contract (precedingDeletion is not to be changed).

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
	test("delete -> add -> add: the captured deletion does not survive the second addition", () => {
		const state = stateWithChangelog([
			linkDeleted("link-1", "src-1", "tgt-1"),
			linkAdded("link-1", "src-1", "tgt-1", { note: "v1" }),
			linkAdded("link-1", "src-1", "tgt-1", { note: "v2" })
		]);

		const result = effectiveChanges(ACTIVITY_ID)(state);

		expect(result.map((change) => change.kind)).toEqual(["linkAdded"]);
		expect(result[0]).toMatchObject({ kind: "linkAdded", linkId: "link-1", linkDocument: { note: "v2" } });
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
