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

// The Document Graph read must not be a createSelector input of draftingLinksReselect — its reference churns on every dispatch and would defeat memoization.

import { vi, test, expect, describe, afterEach } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { Changelog, DocumentGraph } from "../../state.js";
import * as LinkParticipantPredicate from "../../utils/linkParticipantPredicate.js";
import * as ModelBase from "../model/base.js";

import { draftingLinks } from "./drafting.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_MODEL = "CategoryCategory";
const PARENT_ROLE = "ParentCategory";

function linkAdded(): Changelog.LinkAdded {
	const linkDescriptor: Relationship.LinkDescriptor = {
		relationshipModel: RELATIONSHIP_MODEL,
		entities: [
			{ role: PARENT_ROLE, docRef: "parent-doc" },
			{ role: "ChildCategory", docRef: "child-doc" }
		]
	};

	return {
		kind: "linkAdded",
		linkId: "link-1",
		linkRef: { id: "link-1", linkDescriptor },
		targetDocument: { name: "Parent" },
		targetDocumentModelName: "CategoryDoc"
	};
}

function documentGraphWithChangelogIndex(changelogIndex: number): DocumentGraph {
	return {
		documents: { byDocRef: {} },
		links: { byId: {}, linkIdsByDocId: {} },
		changelogIndex
	};
}

function stateWithChangelogAndGraph(changelogData: object, graph: DocumentGraph): object {
	return {
		activities: {
			[ACTIVITY_ID]: {
				id: ACTIVITY_ID,
				dataHolders: [
					{ descriptor: { type: "changelog", feature: "relationship" }, data: changelogData },
					{ descriptor: { type: "document_graph", feature: "relationship" }, data: graph, slices: {} }
				]
			}
		}
	};
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe("draftingLinks — Document Graph reference is not part of the memoization key", () => {
	test("does not recompute the link-matching pass when only the Document Graph reference changes", () => {
		vi.spyOn(ModelBase, "isExcludeMode").mockReturnValue(() => false);
		const findDistinctTargetEntitySpy = vi.spyOn(LinkParticipantPredicate, "findDistinctTargetEntity");

		const changelogData = { changes: [linkAdded()], checkpoints: [] };
		const firstState = stateWithChangelogAndGraph(changelogData, documentGraphWithChangelogIndex(0));
		const secondState = stateWithChangelogAndGraph(changelogData, documentGraphWithChangelogIndex(1));

		const first = draftingLinks(ACTIVITY_ID, "child-doc", RELATIONSHIP_MODEL, PARENT_ROLE)(firstState);
		const callsAfterFirst = findDistinctTargetEntitySpy.mock.calls.length;

		const second = draftingLinks(ACTIVITY_ID, "child-doc", RELATIONSHIP_MODEL, PARENT_ROLE)(secondState);

		expect(findDistinctTargetEntitySpy.mock.calls.length).toBe(callsAfterFirst);
		expect(second).toEqual(first);
		expect(second).toBe(first);
		expect(second).toEqual([
			{
				linkId: "link-1",
				targetDocRef: "parent-doc",
				targetDocument: { name: "Parent" },
				targetDocumentModelName: "CategoryDoc"
			}
		]);
	});
});
