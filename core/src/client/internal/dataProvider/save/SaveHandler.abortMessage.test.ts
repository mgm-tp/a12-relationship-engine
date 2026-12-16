// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { expectSaga } from "redux-saga-test-plan";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";

import type { Changelog } from "../../../../store/index.js";
import { ChangelogSelectors } from "../../../../store/index.js";

import * as collectMissingLinkDocumentsModule from "./collectMissingLinkDocuments.js";
import * as handlePersistSaveModule from "./handlePersistSave.js";
import { buildParams } from "./handlePersistSave.test-helpers.js";
import * as promptLinkDocumentFormModule from "./promptLinkDocumentForm.js";
import { createSaveHandler } from "./SaveHandler.js";

const MISSING_ENTRY: Changelog.LinkAdded = {
	kind: "linkAdded",
	linkId: "link-1",
	linkRef: {
		id: "link-1",
		linkDescriptor: {
			relationshipModel: "TestRel",
			entities: [
				{ role: "parent", docRef: "Parent/1" },
				{ role: "child", docRef: "Child/1" }
			]
		}
	}
};

function mockOneMissingLinkDocument(): void {
	vi.spyOn(collectMissingLinkDocumentsModule, "collectMissingLinkDocuments").mockImplementation(function* () {
		return [MISSING_ENTRY];
	});
}

/** Makes `resolveSaveState` resolve to "persist" — the gate the prompt must clear to run at all. */
function mockPersistShapedState(): void {
	vi.spyOn(ActivitySelectors, "activityById").mockReturnValue(() => ({}) as Activity);
	vi.spyOn(ChangelogSelectors, "changelog").mockReturnValue(() => ({ changes: [MISSING_ENTRY], checkpoints: [] }));
	vi.spyOn(ChangelogSelectors, "effectiveChanges").mockReturnValue(() => [MISSING_ENTRY]);
	vi.spyOn(handlePersistSaveModule, "handlePersistSave").mockImplementation(function* () {});
}

describe("SaveHandler surfaces promptLinkDocumentForm's abort outcome on saving.failed", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("puts exactly one saving.failed carrying the Activity.Error payload when the outcome is an error", async () => {
		mockPersistShapedState();
		mockOneMissingLinkDocument();
		const errorOutcome = {
			errorCode: "INTERNAL_CLIENT_ERROR",
			message: 'No link form is configured for relationship "TestRel".'
		} as const;

		vi.spyOn(promptLinkDocumentFormModule, "promptLinkDocumentForm").mockImplementation(function* () {
			return errorOutcome;
		});

		const handler = createSaveHandler();
		const { params, savingFailed } = buildParams();

		await expectSaga(handler.handle.bind(handler), params).run();

		expect(savingFailed).toHaveBeenCalledTimes(1);
		expect(savingFailed).toHaveBeenCalledWith(errorOutcome);
	});

	it("still puts saving.failed({}) when the outcome is a user cancellation", async () => {
		mockPersistShapedState();
		mockOneMissingLinkDocument();

		vi.spyOn(promptLinkDocumentFormModule, "promptLinkDocumentForm").mockImplementation(function* () {
			return "cancelled";
		});

		const handler = createSaveHandler();
		const { params, savingFailed } = buildParams();

		await expectSaga(handler.handle.bind(handler), params).run();

		expect(savingFailed).toHaveBeenCalledTimes(1);
		expect(savingFailed).toHaveBeenCalledWith({});
	});
});
