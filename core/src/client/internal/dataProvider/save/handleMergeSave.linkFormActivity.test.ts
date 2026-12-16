// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { expectSaga } from "redux-saga-test-plan";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import { ActivitySelectors, NEW_INSTANCE_IDENTIFIER } from "@com.mgmtp.a12.client/client-core";

import { ChangelogSelectors, Changelog, DocumentGraphSelectors, DocumentSelectors } from "../../../../store/index.js";

import { buildMergeChanges } from "./handleMergeSave.js";
import type { SaveState } from "./types.js";

const ACTIVITY_ID = "link-form-activity";
const PARENT_ACTIVITY_ID = "parent-activity";
const DRAFTING_LINK_ID = "__NEW__/TeamPerson_Re/1";
const DOCUMENT_MODEL_ID = "TeamPerson_LinkFields_Dc";

function mockActivity(descriptorInstance: string | undefined): void {
	const activity: Partial<Activity> = {
		descriptor: { instance: descriptorInstance, model: DOCUMENT_MODEL_ID, dynamicLinkForm: "true" }
	};

	vi.spyOn(ActivitySelectors, "activityById").mockReturnValue(() => activity as never);
}

/** `buildOpenLinkFormAction` seeds the document under `NEW_INSTANCE_IDENTIFIER`, never under the
 * drafting link id, so a merge keyed by the drafting link id cannot find it. */
function mockSeededDocument(): void {
	vi.spyOn(DocumentSelectors, "document").mockImplementation(
		(_activityId: string, docRef: string) => () => (docRef === NEW_INSTANCE_IDENTIFIER ? { field: "value" } : undefined)
	);
}

function mockEmptyParentAndChangelog(): void {
	vi.spyOn(ChangelogSelectors, "parentActivityContext").mockReturnValue(() => undefined);
	vi.spyOn(ChangelogSelectors, "changelog").mockReturnValue(() => ({ changes: [], checkpoints: [] }));
}

function mockEmptyChildDocumentGraph(): void {
	vi.spyOn(DocumentGraphSelectors, "documentGraph").mockReturnValue(() => undefined);
}

function buildSaveState(): Extract<SaveState, { kind: "merge" }> {
	return { kind: "merge", activityId: ACTIVITY_ID, parentActivityId: PARENT_ACTIVITY_ID, changes: [] };
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe("com.mgmtp.a12.relationshipengine-core.client.dataProvider.save.handleMergeSave link-form activity characterisation", () => {
	it("throws when descriptor.instance is keyed by the drafting link id instead of NEW_INSTANCE_IDENTIFIER, since the seeded document cannot be found under that docRef", async () => {
		mockEmptyParentAndChangelog();
		mockEmptyChildDocumentGraph();
		mockSeededDocument();
		mockActivity(DRAFTING_LINK_ID);

		const result = expectSaga(buildMergeChanges, buildSaveState()).run();

		await expect(result).rejects.toThrow(`Document missing from DocumentGraph for docRef "${DRAFTING_LINK_ID}"`);
	});

	it("records every change buildMergeChanges returns for a NEW_INSTANCE_IDENTIFIER-keyed activity", async () => {
		mockEmptyParentAndChangelog();
		mockEmptyChildDocumentGraph();
		mockSeededDocument();
		mockActivity(NEW_INSTANCE_IDENTIFIER);

		const result = await expectSaga(buildMergeChanges, buildSaveState()).run();
		const changes = result.returnValue as Changelog.Change[];

		expect(changes).toHaveLength(1);
		expect(Changelog.DocAdded.isInstance(changes[0])).toBe(true);

		if (Changelog.DocAdded.isInstance(changes[0])) {
			expect(changes[0].docRef).not.toBe(NEW_INSTANCE_IDENTIFIER);
			expect(changes[0].document).toEqual({ field: "value" });
			expect(changes[0].documentModelName).toBe(DOCUMENT_MODEL_ID);
		}
	});
});
