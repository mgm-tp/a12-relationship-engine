// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// A missing thumbnail makes the inherited attachment field render a generic mime-type icon (A12-19430).

import { expectSaga } from "redux-saga-test-plan";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";

import { ChangelogSelectors, ModelSelectors as REModelSelectors, type DocumentGraph } from "../../../../store/index.js";

import { resolveSeedFromParent } from "./resolveSeedFromParent.js";

const ACTIVITY_ID = "child-activity";
const TARGET_DOC_REF = "RoomModel/7";
const PARENT_THUMBNAILS = { "attachment-1": "https://example.test/attachment-1" };

function mockChildDescriptor(): void {
	vi.spyOn(ActivitySelectors, "activityPropById").mockReturnValue(() => ({
		instance: TARGET_DOC_REF,
		model: "RoomModel"
	}));
	// Thumbnails travel independently of the graph slice, so declaring no relationship is enough here.
	vi.spyOn(REModelSelectors, "uiModels").mockReturnValue(() => []);
}

function mockParentContext(
	documentGraph: DocumentGraph | undefined,
	thumbnails: Record<string, string> | undefined
): void {
	vi.spyOn(ChangelogSelectors, "parentActivityContext").mockReturnValue(() => ({
		changelog: { changes: [], checkpoints: [] },
		rootDocRef: "RootModel/1",
		documentGraph,
		thumbnails
	}));
}

const EMPTY_DOCUMENT_GRAPH: DocumentGraph = {
	documents: { byDocRef: {} },
	links: { byId: {}, linkIdsByDocId: {} },
	changelogIndex: 0
};

describe("com.mgmtp.a12.relationshipengine-core.client.dataProvider.load.resolveSeedFromParent — thumbnails", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("carries the parent's resolved thumbnails into the seeded Child Activity's data", async () => {
		mockChildDescriptor();
		mockParentContext(EMPTY_DOCUMENT_GRAPH, PARENT_THUMBNAILS);

		const result = await expectSaga(resolveSeedFromParent, { activityId: ACTIVITY_ID }).run();

		expect(result.returnValue?.thumbnails).toEqual(PARENT_THUMBNAILS);
	});

	it("leaves thumbnails undefined when the parent has none resolved yet", async () => {
		mockChildDescriptor();
		mockParentContext(EMPTY_DOCUMENT_GRAPH, undefined);

		const result = await expectSaga(resolveSeedFromParent, { activityId: ACTIVITY_ID }).run();

		expect(result.returnValue?.thumbnails).toBeUndefined();
	});

	it("does not carry parent thumbnails when there is no Document Graph to seed — the child loads (or drafts) independently", async () => {
		mockChildDescriptor();
		mockParentContext(undefined, PARENT_THUMBNAILS);

		const result = await expectSaga(resolveSeedFromParent, { activityId: ACTIVITY_ID }).run();

		expect(result.returnValue?.documentGraph).toBeUndefined();
		expect(result.returnValue?.thumbnails).toBeUndefined();
	});
});
