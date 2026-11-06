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

import type { Activity } from "@com.mgmtp.a12.client/client-core";

import { RelationshipEngineDataHolder } from "../dataHolder.js";
import { ChangelogSelectors } from "../selectors/changelog.js";
import { DocumentGraphSelectors } from "../selectors/documentGraph.js";
import { Changelog } from "../state.js";

import { handleMergeChangelog } from "./mergeChangelog.js";
import {
	dispatchRealRowClick,
	expectNoOrphans,
	parentDocumentGraphOf,
	resolveSeedForReopenedChild
} from "./mergeChangelog.reeditReopen.test-helpers.js";
import {
	CATEGORY_DOCUMENT_MODEL,
	FIRST_EDIT_DOCUMENT,
	PARENT_INSTANCE,
	PARENT_ROLE,
	SECOND_EDIT_DOCUMENT,
	buildAddFlowMergeChanges,
	buildMergeAction,
	buildParentDataHolders,
	runBuildMergeChanges,
	targetDocRefOf
} from "./mergeChangelog.sameChildReedit.test-helpers.js";

describe("A12RE-326 full-repro regression: merge, real reopen, reseed, re-merge", () => {
	async function mergeOnceAndCapturePost(): Promise<{
		parentDataHolders: Activity.DataHolder[];
		docAddedDocRef: string;
		linkId: string;
	}> {
		const addFlowChanges = await buildAddFlowMergeChanges("child-1");
		const parentDataHolders = handleMergeChangelog(buildParentDataHolders(), buildMergeAction(addFlowChanges));
		const changelogDH = parentDataHolders.find(RelationshipEngineDataHolder.ChangelogDataHolder.isInstance);
		const linkAdded = changelogDH?.data.changes.find(Changelog.LinkAdded.isInstance);
		const docAdded = changelogDH?.data.changes.find(Changelog.DocAdded.isInstance);

		if (!linkAdded || !docAdded) {
			throw new Error("Expected merge #1 to yield a linkAdded and a docAdded");
		}

		// The clicked row's target is harvested from the parent's post-merge effective changes, not
		// authored — and must equal what merge #1 (buildMergeChanges) actually minted.
		const parentState = {
			activities: {
				parent: {
					id: "parent",
					descriptor: { instance: PARENT_INSTANCE, model: CATEGORY_DOCUMENT_MODEL },
					dataHolders: parentDataHolders
				}
			}
		};
		const harvestedLinkAdded = ChangelogSelectors.effectiveChanges("parent")(parentState).find(
			Changelog.LinkAdded.isInstance
		);
		const harvestedDocumentId = harvestedLinkAdded && targetDocRefOf(harvestedLinkAdded);

		expect(harvestedDocumentId).toBe(docAdded.docRef);

		return { parentDataHolders, docAddedDocRef: docAdded.docRef, linkId: linkAdded.linkId };
	}

	test("real reopen carries the reused docRef and linkId; reseeding shows the previous edit, not a blank form", async () => {
		const { parentDataHolders, docAddedDocRef, linkId } = await mergeOnceAndCapturePost();

		const created = dispatchRealRowClick(parentDataHolders, docAddedDocRef, linkId);
		const reopenedActivity = created.payload.activity;

		expect(reopenedActivity.initiatingActivityId).toBe("parent");
		expect(reopenedActivity.descriptor.instance).toBe(docAddedDocRef);
		expect(reopenedActivity.descriptor.selectedLinkId).toBe(linkId);
		// Without extendParentActivityDescriptor, the parent's own descriptor fields must not leak in.
		expect(reopenedActivity.descriptor.parentRelationshipRole).toBeUndefined();

		const seed = await resolveSeedForReopenedChild(reopenedActivity, parentDataHolders);

		expect(DocumentGraphSelectors.resolveLoadedDocumentByDocRef(seed?.documentGraph, docAddedDocRef)).toEqual(
			FIRST_EDIT_DOCUMENT
		);

		const reopenChanges = await runBuildMergeChanges(
			reopenedActivity.id,
			[],
			reopenedActivity.descriptor,
			docAddedDocRef,
			SECOND_EDIT_DOCUMENT,
			parentDataHolders
		);
		const secondDocAdded = reopenChanges.find(Changelog.DocAdded.isInstance);

		expect(secondDocAdded?.docRef).toBe(docAddedDocRef);

		const mergedDataHolders = handleMergeChangelog(parentDataHolders, buildMergeAction(reopenChanges));

		const finalState = {
			activities: {
				parent: {
					id: "parent",
					descriptor: { instance: PARENT_INSTANCE, model: CATEGORY_DOCUMENT_MODEL },
					dataHolders: mergedDataHolders
				}
			}
		};
		const finalChanges = ChangelogSelectors.effectiveChanges("parent")(finalState);
		const docAddedEntries = finalChanges.filter(Changelog.DocAdded.isInstance);
		const linkAddedEntries = finalChanges.filter(Changelog.LinkAdded.isInstance);

		expect(docAddedEntries).toHaveLength(1);
		expect(docAddedEntries[0]?.document).toEqual(SECOND_EDIT_DOCUMENT);
		expect(linkAddedEntries).toHaveLength(1);
		expect(targetDocRefOf(linkAddedEntries[0]!)).toBe(docAddedEntries[0]?.docRef);

		const finalDocumentGraph = parentDocumentGraphOf(mergedDataHolders);

		expectNoOrphans(finalDocumentGraph);
		expect(DocumentGraphSelectors.resolveLoadedDocumentByDocRef(finalDocumentGraph, docAddedDocRef)).toEqual(
			SECOND_EDIT_DOCUMENT
		);
	});

	test("inherited-descriptor variant: extendParentActivityDescriptor still reuses the correct docRef, never the parent's own root", async () => {
		const { parentDataHolders, docAddedDocRef, linkId } = await mergeOnceAndCapturePost();

		const created = dispatchRealRowClick(parentDataHolders, docAddedDocRef, linkId, true);
		const reopenedActivity = created.payload.activity;

		expect(reopenedActivity.descriptor.instance).toBe(docAddedDocRef);
		expect(reopenedActivity.descriptor.selectedLinkId).toBe(linkId);
		expect(reopenedActivity.descriptor.parentRelationshipRole).toBe(PARENT_ROLE);

		const reopenChanges = await runBuildMergeChanges(
			reopenedActivity.id,
			[],
			reopenedActivity.descriptor,
			docAddedDocRef,
			SECOND_EDIT_DOCUMENT,
			parentDataHolders
		);
		const secondDocAdded = reopenChanges.find(Changelog.DocAdded.isInstance);

		expect(secondDocAdded?.docRef).toBe(docAddedDocRef);
	});
});
