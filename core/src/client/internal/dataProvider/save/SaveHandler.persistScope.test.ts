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
import * as finalizeSaveModule from "./finalizeSave.js";
import * as handleMergeSaveModule from "./handleMergeSave.js";
import * as handlePersistSaveModule from "./handlePersistSave.js";
import { buildParams } from "./handlePersistSave.test-helpers.js";
import * as promptLinkDocumentFormModule from "./promptLinkDocumentForm.js";
import { createSaveHandler } from "./SaveHandler.js";

const PARENT_ACTIVITY_ID = "parent-1";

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
	},
	inherited: true
};

function buildActivity(initiatingActivityId?: string): Activity {
	return { initiatingActivityId } as Activity;
}

function mockMissingLinkDocuments(entries: Changelog.LinkAdded[] = [MISSING_ENTRY]) {
	return vi.spyOn(collectMissingLinkDocumentsModule, "collectMissingLinkDocuments").mockImplementation(function* () {
		return entries;
	});
}

function mockMergeShapedState(changes: readonly Changelog.Change[] = []): void {
	vi.spyOn(ActivitySelectors, "activityById").mockReturnValue(() => buildActivity(PARENT_ACTIVITY_ID));
	vi.spyOn(ChangelogSelectors, "changelog").mockReturnValue(() => ({ changes: [], checkpoints: [] }));
	vi.spyOn(ChangelogSelectors, "mergeableChanges").mockReturnValue(() => changes);
}

function mockNoopShapedState(): void {
	vi.spyOn(ActivitySelectors, "activityById").mockReturnValue(() => buildActivity(undefined));
	vi.spyOn(ChangelogSelectors, "changelog").mockReturnValue(() => undefined);
	vi.spyOn(ChangelogSelectors, "effectiveChanges").mockReturnValue(() => []);
}

function mockPersistShapedState(effectiveChanges: readonly Changelog.Change[]): void {
	vi.spyOn(ActivitySelectors, "activityById").mockReturnValue(() => buildActivity(undefined));
	vi.spyOn(ChangelogSelectors, "changelog").mockReturnValue(() => ({
		changes: [...effectiveChanges],
		checkpoints: []
	}));
	vi.spyOn(ChangelogSelectors, "effectiveChanges").mockReturnValue(() => effectiveChanges);
}

describe("SaveHandler gates the link-document pre-step on the persist save kind", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("does not collect or prompt on a merge save even with an inherited linkAdded missing its link document, and still merges", async () => {
		const collectSpy = mockMissingLinkDocuments();
		const promptSpy = vi.spyOn(promptLinkDocumentFormModule, "promptLinkDocumentForm");
		const mergeSpy = vi.spyOn(handleMergeSaveModule, "handleMergeSave").mockImplementation(function* () {});

		mockMergeShapedState();

		const handler = createSaveHandler();
		const { params, savingFailed } = buildParams();

		await expectSaga(handler.handle.bind(handler), params).run();

		expect(collectSpy).not.toHaveBeenCalled();
		expect(promptSpy).not.toHaveBeenCalled();
		expect(mergeSpy).toHaveBeenCalledTimes(1);
		expect(savingFailed).not.toHaveBeenCalled();
	});

	it("does not collect or prompt on a noop save, and finalizes immediately", async () => {
		const collectSpy = mockMissingLinkDocuments();
		const promptSpy = vi.spyOn(promptLinkDocumentFormModule, "promptLinkDocumentForm");
		const finalizeSpy = vi.spyOn(finalizeSaveModule, "finalizeSave").mockImplementation(function* () {});

		mockNoopShapedState();

		const handler = createSaveHandler();
		const { params } = buildParams();

		await expectSaga(handler.handle.bind(handler), params).run();

		expect(collectSpy).not.toHaveBeenCalled();
		expect(promptSpy).not.toHaveBeenCalled();
		expect(finalizeSpy).toHaveBeenCalledTimes(1);
	});

	it("still prompts on a persist save (FREELANCER/EMPLOYEE guard)", async () => {
		const collectSpy = mockMissingLinkDocuments();
		const promptSpy = vi.spyOn(promptLinkDocumentFormModule, "promptLinkDocumentForm").mockImplementation(function* () {
			return "confirmed" as const;
		});

		vi.spyOn(handlePersistSaveModule, "handlePersistSave").mockImplementation(function* () {});
		mockPersistShapedState([MISSING_ENTRY]);

		const handler = createSaveHandler();
		const { params } = buildParams();

		await expectSaga(handler.handle.bind(handler), params).run();

		expect(collectSpy).toHaveBeenCalledTimes(1);
		expect(promptSpy).toHaveBeenCalledTimes(1);
	});

	it("re-resolves the save state after a confirmed prompt, so handlePersistSave receives the collected link document", async () => {
		const beforeChange: Changelog.LinkAdded = MISSING_ENTRY;
		const afterChange: Changelog.LinkDocChanged.FieldPatch = {
			kind: "linkDocChanged",
			linkId: "link-1",
			linkRef: MISSING_ENTRY.linkRef,
			documentModelName: "LinkDocModel",
			path: [],
			value: "collected"
		};

		vi.spyOn(ActivitySelectors, "activityById").mockReturnValue(() => buildActivity(undefined));
		vi.spyOn(ChangelogSelectors, "changelog").mockReturnValue(() => ({
			changes: [beforeChange, afterChange],
			checkpoints: []
		}));

		const effectiveChangesSpy = vi.spyOn(ChangelogSelectors, "effectiveChanges");

		effectiveChangesSpy.mockReturnValueOnce(() => [beforeChange]);
		effectiveChangesSpy.mockReturnValueOnce(() => [beforeChange, afterChange]);

		mockMissingLinkDocuments([beforeChange]);
		vi.spyOn(promptLinkDocumentFormModule, "promptLinkDocumentForm").mockImplementation(function* () {
			return "confirmed" as const;
		});

		const handlePersistSpy = vi.spyOn(handlePersistSaveModule, "handlePersistSave").mockImplementation(function* () {});

		const handler = createSaveHandler();
		const { params } = buildParams();

		await expectSaga(handler.handle.bind(handler), params).run();

		expect(handlePersistSpy).toHaveBeenCalledTimes(1);

		const [, saveStateArg] = handlePersistSpy.mock.calls[0];

		expect(saveStateArg.effectiveChanges).toEqual([beforeChange, afterChange]);
	});
});
