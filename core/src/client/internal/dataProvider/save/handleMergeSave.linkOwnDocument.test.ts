// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { afterEach, describe, expect, it, vi } from "vitest";

import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import type { EntityInstancePath } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { Changelog, DocumentSelectors } from "../../../../store/index.js";

import {
	buildActivity,
	buildLinkAdded,
	buildLinkDocChanged,
	buildParentDocumentGraph,
	mockChildDocumentGraph,
	mockFullChangelog,
	mockNonDraftingActivity,
	mockParentContext,
	OTHER_ENTITY_DOC_REF,
	runMergeChanges
} from "./handleMergeSave.test-helpers.js";

const LINK_ID = "link-1";
const LINK_DOC_REF = "LinkDocModel_NEW_3";
const ENTITIES = [
	{ role: "source", docRef: OTHER_ENTITY_DOC_REF },
	{ role: "target", docRef: "Category-document/9" }
];

function buildStrayDocChanged(path: EntityInstancePath): Changelog.DocChanged.FieldPatch {
	return { kind: "docChanged", docRef: LINK_DOC_REF, documentModelName: "LinkDocModel", path, value: "new value" };
}

function isLinkOwnDocumentChange(change: Changelog.Change): boolean {
	return (
		Changelog.LinkDocChanged.isInstance(change) ||
		(Changelog.DocChanged.isInstance(change) && change.docRef === LINK_DOC_REF)
	);
}

describe("buildMergeChanges — link own-document reconciliation", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("add link (empty linkDocument) → row-click own-document edit before save → merge leaves exactly one changelog entry family", async () => {
		mockNonDraftingActivity();
		mockChildDocumentGraph(buildParentDocumentGraph(ENTITIES, LINK_ID, LINK_DOC_REF));
		mockParentContext(undefined);
		mockFullChangelog();

		const linkAdded = buildLinkAdded(ENTITIES, { linkId: LINK_ID });
		const properLinkDocChanged = buildLinkDocChanged(ENTITIES, { linkId: LINK_ID });
		const changes = await runMergeChanges([linkAdded, buildStrayDocChanged([]), properLinkDocChanged]);

		expect(changes.filter(isLinkOwnDocumentChange)).toEqual([properLinkDocChanged]);
	});

	it("add link → child activity drafting on the link's own document → merge emits only the linkDocChanged, not a competing condensed docAdded for the same edit", async () => {
		vi.spyOn(ActivitySelectors, "activityById").mockReturnValue(() =>
			buildActivity({ instance: LINK_DOC_REF, model: "LinkDocModel" })
		);
		mockChildDocumentGraph(buildParentDocumentGraph(ENTITIES, LINK_ID, LINK_DOC_REF));
		mockParentContext(undefined);
		mockFullChangelog();
		vi.spyOn(DocumentSelectors, "document").mockReturnValue(() => ({ field: "new value" }));

		const originalDocAdded: Changelog.DocAdded = {
			kind: "docAdded",
			docRef: LINK_DOC_REF,
			document: { field: "old" },
			documentModelName: "LinkDocModel"
		};
		const properLinkDocChanged = buildLinkDocChanged(ENTITIES, { linkId: LINK_ID });

		const changes = await runMergeChanges([originalDocAdded, properLinkDocChanged]);

		const docAdded = changes.find(Changelog.DocAdded.isInstance);
		const linkDocChanged = changes.find(Changelog.LinkDocChanged.isInstance);

		// The field edit is already represented by `properLinkDocChanged`, so the resynthesized
		// docAdded keeps the pre-edit document rather than baking in the live Document Graph state
		// a second time.
		expect(docAdded?.docRef).not.toBe(LINK_DOC_REF);
		expect(docAdded?.document).toEqual({ field: "old" });
		expect(linkDocChanged).toEqual(properLinkDocChanged);
	});
});
