// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { expectSaga } from "redux-saga-test-plan";
import { afterEach, describe, it, vi } from "vitest";

import { ActivityActions, ActivitySelectors } from "@com.mgmtp.a12.client/client-core";

import { ChangelogSelectors } from "../../../../store/index.js";

import * as collectMissingLinkDocumentsModule from "./collectMissingLinkDocuments.js";
import { buildParams, DUC_ERROR } from "./handlePersistSave.test-helpers.js";
import { createSaveHandler } from "./SaveHandler.js";

const ACTIVITY_ID = "activity-1";
const INSTANCE = "RootModel/1";

describe("SaveHandler", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("does not clear a stale uniqueness-constraint banner on a no-op save, since nothing was persisted", async () => {
		vi.spyOn(collectMissingLinkDocumentsModule, "collectMissingLinkDocuments").mockImplementation(function* () {
			return [];
		});
		vi.spyOn(ActivitySelectors, "activityById").mockReturnValue(() => undefined);
		vi.spyOn(ActivitySelectors, "activityPropById").mockReturnValue(() => ({ instance: INSTANCE }));
		vi.spyOn(ActivitySelectors, "error").mockReturnValue(() => DUC_ERROR);
		vi.spyOn(ChangelogSelectors, "changelog").mockReturnValue(() => undefined);
		vi.spyOn(ChangelogSelectors, "effectiveChanges").mockReturnValue(() => []);

		const handler = createSaveHandler();
		const { params } = buildParams();

		await expectSaga(handler.handle.bind(handler), params)
			.not.put(ActivityActions.clearError({ activityId: ACTIVITY_ID }))
			.run();
	});
});
