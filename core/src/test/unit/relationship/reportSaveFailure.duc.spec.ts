// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { expectSaga } from "redux-saga-test-plan";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

import { ActivitySelectors, type DataProvider } from "@com.mgmtp.a12.client/client-core";

import { reportLegacyRelationshipServerErrors } from "../../../internal/relationship/platform/relationshipDataProvider/server/reportLegacyRelationshipServerErrors.js";
import { reportSaveFailure } from "../../../internal/relationship/platform/relationshipDataProvider/server/reportSaveFailure.js";

import {
	modifyDocumentRequest,
	modifyLinkRequest,
	uniqueConstraintViolationError,
	upperLimitError
} from "./reportSaveFailure.test-helpers.js";

describe("reportSaveFailure — document-uniqueness-violation (DUC) classification", () => {
	const ACTIVITY_ID = "activity-1";
	const saving: DataProvider.SaveDataActionPayload["saving"] = {
		done: (result) => ({ type: "saving.done", payload: result }),
		failed: (result) => ({ type: "saving.failed", payload: result })
	};

	beforeEach(() => {
		vi.spyOn(ActivitySelectors, "activityPropById").mockReturnValue(() => undefined);
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("dispatches the DUC shape for a -32060 array, not RELATIONSHIP_SERVER_ERROR", async () => {
		const requests = [modifyDocumentRequest("save-1")];

		const { effects } = await expectSaga(
			reportSaveFailure,
			ACTIVITY_ID,
			[uniqueConstraintViolationError("save-1")],
			requests,
			"de",
			saving
		).run();

		expect(effects.put).toHaveLength(1);
		expect(effects.put![0].payload.action).toEqual(
			saving.failed({
				errorCode: "UNIQUE_CONSTRAINT_VIOLATION",
				messages: [{ key: "error.duc.personFullNameUnique", defaults: { de: "Name must be unique." } }]
			})
		);
		expect((effects.call ?? []).filter((c) => c.payload.fn === reportLegacyRelationshipServerErrors)).toHaveLength(0);
	});

	it("surfaces only the DUC when a DUC and an unrelated error occur in the same batch, dropping the other (accepted tradeoff)", async () => {
		const requests = [modifyDocumentRequest("save-1"), modifyLinkRequest("l1", "FacilityToRoom")];
		const combinedError = [uniqueConstraintViolationError("save-1"), upperLimitError("l1")];

		const { effects } = await expectSaga(reportSaveFailure, ACTIVITY_ID, combinedError, requests, "en", saving).run();

		expect((effects.call ?? []).filter((c) => c.payload.fn === reportLegacyRelationshipServerErrors)).toHaveLength(0);
		expect(effects.put).toHaveLength(1);
		expect(effects.put![0].payload.action).toEqual(
			saving.failed({
				errorCode: "UNIQUE_CONSTRAINT_VIOLATION",
				messages: [{ key: "error.duc.personFullNameUnique", defaults: { en: "Name must be unique." } }]
			})
		);
	});
});
