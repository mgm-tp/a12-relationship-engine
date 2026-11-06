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

import { RelationshipEngineDataHolder } from "../dataHolder.js";
import { ChangelogSelectors } from "../selectors/changelog.js";
import { Changelog } from "../state.js";

import { handleMergeChangelog } from "./mergeChangelog.js";
import {
	CATEGORY_DOCUMENT_MODEL,
	PARENT_INSTANCE,
	SECOND_EDIT_DOCUMENT,
	buildAddFlowMergeChanges,
	buildMergeAction,
	buildParentDataHolders,
	runBuildMergeChanges,
	targetDocRefOf
} from "./mergeChangelog.sameChildReedit.test-helpers.js";

describe("same drafting child re-edited before parent save reconciles onto one parent-side docRef", () => {
	test("first merge never reuses (no established parent-side docRef exists yet)", async () => {
		const addFlowChanges = await buildAddFlowMergeChanges("child-1", buildParentDataHolders());
		const docAdded = addFlowChanges.find(Changelog.DocAdded.isInstance);

		expect(docAdded?.docRef).toMatch(/^Category-document_NEW_\d+$/);
	});

	test("second merge reuses the first merge's docRef instead of orphaning a duplicate document", async () => {
		const addFlowChanges = await buildAddFlowMergeChanges("child-1");
		let parentDataHolders = buildParentDataHolders();
		parentDataHolders = handleMergeChangelog(parentDataHolders, buildMergeAction(addFlowChanges));

		const firstMergeChangelog = parentDataHolders.find(RelationshipEngineDataHolder.ChangelogDataHolder.isInstance);
		const firstLinkAdded = firstMergeChangelog?.data.changes.find(Changelog.LinkAdded.isInstance);
		const firstDocAdded = firstMergeChangelog?.data.changes.find(Changelog.DocAdded.isInstance);

		if (!firstLinkAdded || !firstDocAdded) {
			throw new Error("Expected merge #1 to yield a linkAdded and a docAdded");
		}

		const reopenChanges = await runBuildMergeChanges(
			"child-1-reopened",
			[],
			{ instance: firstDocAdded.docRef, model: CATEGORY_DOCUMENT_MODEL, selectedLinkId: firstLinkAdded.linkId },
			firstDocAdded.docRef,
			SECOND_EDIT_DOCUMENT,
			parentDataHolders
		);
		parentDataHolders = handleMergeChangelog(parentDataHolders, buildMergeAction(reopenChanges));

		const parentState = {
			activities: {
				parent: {
					id: "parent",
					descriptor: { instance: PARENT_INSTANCE, model: CATEGORY_DOCUMENT_MODEL },
					dataHolders: parentDataHolders
				}
			}
		};
		const effectiveChanges = ChangelogSelectors.effectiveChanges("parent")(parentState);
		const docAddedEntries = effectiveChanges.filter(Changelog.DocAdded.isInstance);
		const linkAddedEntries = effectiveChanges.filter(Changelog.LinkAdded.isInstance);

		expect(linkAddedEntries).toHaveLength(1);
		expect(docAddedEntries).toHaveLength(1);
		expect(docAddedEntries[0]?.document).toEqual(SECOND_EDIT_DOCUMENT);
		expect(targetDocRefOf(linkAddedEntries[0]!)).toBe(docAddedEntries[0]?.docRef);
	});
});
