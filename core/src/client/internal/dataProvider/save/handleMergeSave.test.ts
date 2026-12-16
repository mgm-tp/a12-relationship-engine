// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { afterEach, describe, expect, it, vi } from "vitest";

import { ActivitySelectors, NEW_INSTANCE_IDENTIFIER } from "@com.mgmtp.a12.client/client-core";

import { ChangelogSelectors, Changelog, DocumentGraph, DocumentSelectors } from "../../../../store/index.js";

import {
	buildActivity,
	buildLinkDocChanged,
	buildParentDocumentGraph,
	linkEntitiesOf,
	LINK_CHANGE_BUILDERS,
	mockChildDocumentGraph,
	mockFullChangelog,
	mockNonDraftingActivity,
	mockParentContext,
	OTHER_ENTITY_DOC_REF,
	PARENT_ROOT_DOC_REF,
	runMergeChanges
} from "./handleMergeSave.test-helpers.js";

const SENTINEL_ENTITY = { role: "source", docRef: DocumentGraph.ROOT_DOC_REF };
const OTHER_ENTITY = { role: "target", docRef: OTHER_ENTITY_DOC_REF };
const RESTORED_ENTITIES = [{ role: "source", docRef: PARENT_ROOT_DOC_REF }, OTHER_ENTITY];

describe("buildMergeChanges", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it.each(LINK_CHANGE_BUILDERS)(
		"restores the parent's real root docRef on a %s change carrying the ROOT_DOC_REF sentinel",
		async (_kind, buildChange) => {
			mockNonDraftingActivity();
			mockParentContext(PARENT_ROOT_DOC_REF);
			mockFullChangelog([buildChange([SENTINEL_ENTITY], { inherited: true })]);

			const changes = await runMergeChanges([buildChange([SENTINEL_ENTITY, OTHER_ENTITY])]);

			expect(linkEntitiesOf(changes[0])).toEqual(RESTORED_ENTITIES);
			expect(JSON.stringify(changes)).not.toContain(DocumentGraph.ROOT_DOC_REF);
		}
	);

	it("never touches a docAdded change whose docRef happens to equal ROOT_DOC_REF", async () => {
		mockNonDraftingActivity();
		mockParentContext(PARENT_ROOT_DOC_REF);
		mockFullChangelog();

		const docAddedAtRootDocRef: Changelog.DocAdded = {
			kind: "docAdded",
			docRef: DocumentGraph.ROOT_DOC_REF,
			document: { field: "value" },
			documentModelName: "RoomModel"
		};
		const changes = await runMergeChanges([docAddedAtRootDocRef]);

		expect(changes[0]).toBe(docAddedAtRootDocRef);
	});

	it("restores the parent's real root docRef from the parent Document Graph alone (fresh load, empty changelog)", async () => {
		mockNonDraftingActivity();
		mockFullChangelog();
		mockParentContext(
			PARENT_ROOT_DOC_REF,
			buildParentDocumentGraph([{ role: "source", docRef: PARENT_ROOT_DOC_REF }, OTHER_ENTITY])
		);

		const changes = await runMergeChanges([buildLinkDocChanged([SENTINEL_ENTITY, OTHER_ENTITY])]);

		expect(linkEntitiesOf(changes[0])).toEqual(RESTORED_ENTITIES);
	});

	it("leaves a link untouched when its parent-DG entry exists but no entity equals the parent's root docRef", async () => {
		mockNonDraftingActivity();
		mockFullChangelog();
		mockParentContext(
			PARENT_ROOT_DOC_REF,
			buildParentDocumentGraph([
				{ role: "source", docRef: OTHER_ENTITY_DOC_REF },
				{ role: "target", docRef: "RoomModel/9" }
			])
		);

		const unrelatedChange = buildLinkDocChanged([SENTINEL_ENTITY, OTHER_ENTITY]);
		const changes = await runMergeChanges([unrelatedChange]);

		expect(changes[0]).toBe(unrelatedChange);
	});

	it("leaves a sentinel-bearing link untouched when neither the parent DG nor an inherited entry anchors it on the parent root", async () => {
		mockNonDraftingActivity();
		mockFullChangelog();
		mockParentContext(
			PARENT_ROOT_DOC_REF,
			buildParentDocumentGraph([{ role: "source", docRef: OTHER_ENTITY_DOC_REF }], "link-elsewhere")
		);

		const unanchoredChange = buildLinkDocChanged([SENTINEL_ENTITY, OTHER_ENTITY], { linkId: "link-own-root" });
		const changes = await runMergeChanges([unanchoredChange]);

		expect(changes[0]).toBe(unanchoredChange);
	});

	it("leaves sibling entities and non-matching changes untouched, without copying when nothing matched", async () => {
		mockNonDraftingActivity();
		mockParentContext(PARENT_ROOT_DOC_REF);
		mockFullChangelog();

		const untouchedChange = buildLinkDocChanged([
			{ role: "source", docRef: OTHER_ENTITY_DOC_REF },
			{ role: "target", docRef: "RoomModel/8" }
		]);
		const changes = await runMergeChanges([untouchedChange]);

		expect(changes[0]).toBe(untouchedChange);
	});

	it.each([
		["parentActivityContext returns undefined", () => mockParentContext(undefined)],
		[
			"parentActivityContext.rootDocRef is undefined",
			() => {
				vi.spyOn(ChangelogSelectors, "parentActivityContext").mockReturnValue(() => ({
					changelog: { changes: [], checkpoints: [] },
					rootDocRef: undefined
				}));
			}
		]
	])("is a no-op when %s", async (_case, mockMissingParentRoot) => {
		mockNonDraftingActivity();
		mockFullChangelog();
		mockMissingParentRoot();

		const sentinelChange = buildLinkDocChanged([SENTINEL_ENTITY]);
		const changes = await runMergeChanges([sentinelChange]);

		expect(changes).toEqual([sentinelChange]);
	});

	it.each([
		["a parent root distinct from it", "RootModel_NEW_seed", PARENT_ROOT_DOC_REF],
		["a parent root colliding with it", NEW_INSTANCE_IDENTIFIER, NEW_INSTANCE_IDENTIFIER]
	])(
		"remaps the child's drafting docRef and restores the sentinel to %s in the same run",
		async (_case, draftingDocRef, parentRootDocRef) => {
			vi.spyOn(ActivitySelectors, "activityById").mockReturnValue(() =>
				buildActivity({ instance: draftingDocRef, model: "RootModel" })
			);
			mockChildDocumentGraph(undefined);
			mockParentContext(parentRootDocRef);
			mockFullChangelog([buildLinkDocChanged([SENTINEL_ENTITY], { inherited: true })]);
			vi.spyOn(DocumentSelectors, "document").mockReturnValue(() => ({ field: "value" }));

			const draftingDocAdded: Changelog.DocAdded = {
				kind: "docAdded",
				docRef: draftingDocRef,
				document: { field: "old" },
				documentModelName: "RootModel"
			};
			const changes = await runMergeChanges([draftingDocAdded, buildLinkDocChanged([SENTINEL_ENTITY])]);
			const docAdded = changes.find(Changelog.DocAdded.isInstance);

			expect(docAdded?.docRef).not.toBe(draftingDocRef);
			expect(docAdded?.docRef).toMatch(/^RootModel_NEW_\d+$/);
			expect(linkEntitiesOf(changes[1])).toEqual([{ role: "source", docRef: parentRootDocRef }]);
		}
	);
});
