// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { expectSaga } from "redux-saga-test-plan";
import { afterEach, describe, expect, test, vi } from "vitest";

import type { Changelog } from "../../../../store/index.js";
import { ChangelogSelectors, ModelSelectors } from "../../../../store/index.js";

import { collectMissingLinkDocuments } from "./collectMissingLinkDocuments.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_WITH_LINK_DOCUMENT = "RelWithLinkDoc";
const RELATIONSHIP_WITHOUT_LINK_DOCUMENT = "RelWithoutLinkDoc";

function linkRef(relationshipModel: string) {
	return {
		id: "link-1",
		linkDescriptor: {
			relationshipModel,
			entities: [
				{ role: "source", docRef: "src-1" },
				{ role: "target", docRef: "tgt-1" }
			]
		}
	};
}

function mockModels(): void {
	vi.spyOn(ModelSelectors, "relationshipModel").mockImplementation(
		(relationshipModel: string) => () =>
			relationshipModel === RELATIONSHIP_WITH_LINK_DOCUMENT
				? ({ header: { id: relationshipModel }, content: { linkDocumentModel: "LinkDoc" } } as never)
				: ({ header: { id: relationshipModel }, content: {} } as never)
	);
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe("com.mgmtp.a12.relationshipengine-core.client.dataProvider.save.collectMissingLinkDocuments", () => {
	test("reports a linkAdded with no document on a relationship that declares a link document model", async () => {
		mockModels();
		const missingEntry: Changelog.LinkAdded = {
			kind: "linkAdded",
			linkId: "link-1",
			linkRef: linkRef(RELATIONSHIP_WITH_LINK_DOCUMENT)
		};

		vi.spyOn(ChangelogSelectors, "changelog").mockReturnValue(() => ({ changes: [missingEntry], checkpoints: [] }));

		const { returnValue } = await expectSaga(collectMissingLinkDocuments, ACTIVITY_ID).run();

		expect(returnValue).toEqual([missingEntry]);
	});

	test("does not report a linkAdded that already carries a link document", async () => {
		mockModels();
		const satisfiedEntry: Changelog.LinkAdded = {
			kind: "linkAdded",
			linkId: "link-1",
			linkRef: linkRef(RELATIONSHIP_WITH_LINK_DOCUMENT),
			linkDocument: { field: "value" }
		};

		vi.spyOn(ChangelogSelectors, "changelog").mockReturnValue(() => ({ changes: [satisfiedEntry], checkpoints: [] }));

		const { returnValue } = await expectSaga(collectMissingLinkDocuments, ACTIVITY_ID).run();

		expect(returnValue).toEqual([]);
	});

	test("does not report a linkAdded on a relationship without a link document model", async () => {
		mockModels();
		const entry: Changelog.LinkAdded = {
			kind: "linkAdded",
			linkId: "link-1",
			linkRef: linkRef(RELATIONSHIP_WITHOUT_LINK_DOCUMENT)
		};

		vi.spyOn(ChangelogSelectors, "changelog").mockReturnValue(() => ({ changes: [entry], checkpoints: [] }));

		const { returnValue } = await expectSaga(collectMissingLinkDocuments, ACTIVITY_ID).run();

		expect(returnValue).toEqual([]);
	});

	test("returns an empty list when the activity has no changelog", async () => {
		vi.spyOn(ChangelogSelectors, "changelog").mockReturnValue(() => undefined);

		const { returnValue } = await expectSaga(collectMissingLinkDocuments, ACTIVITY_ID).run();

		expect(returnValue).toEqual([]);
	});
});
