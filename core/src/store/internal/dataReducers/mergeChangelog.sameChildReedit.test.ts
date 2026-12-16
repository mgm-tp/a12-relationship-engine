// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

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
