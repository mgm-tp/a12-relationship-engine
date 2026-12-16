// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { expectSaga } from "redux-saga-test-plan";
import { afterEach, describe, it, vi } from "vitest";

import { ActivityActions, ActivitySelectors } from "@com.mgmtp.a12.client/client-core";

import { handleMergeSave } from "./handleMergeSave.js";
import {
	ACTIVITY_ID,
	mockFullChangelog,
	mockNonDraftingActivity,
	mockParentContext,
	PARENT_ACTIVITY_ID
} from "./handleMergeSave.test-helpers.js";
import { buildParams, DUC_ERROR } from "./handlePersistSave.test-helpers.js";
import type { SaveState } from "./types.js";

const INSTANCE = "RootModel/1";

function buildMergeSaveState(): Extract<SaveState, { kind: "merge" }> {
	return { kind: "merge", activityId: ACTIVITY_ID, parentActivityId: PARENT_ACTIVITY_ID, changes: [] };
}

describe("handleMergeSave", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("does not clear a stale uniqueness-constraint banner, since a merge persists nothing to the server", async () => {
		mockNonDraftingActivity();
		mockParentContext(undefined);
		mockFullChangelog();
		vi.spyOn(ActivitySelectors, "activityPropById").mockReturnValue(() => ({ instance: INSTANCE }));
		vi.spyOn(ActivitySelectors, "error").mockReturnValue(() => DUC_ERROR);

		const { params } = buildParams();

		await expectSaga(handleMergeSave, params, buildMergeSaveState())
			.not.put(ActivityActions.clearError({ activityId: ACTIVITY_ID }))
			.run();
	});
});
