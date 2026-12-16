// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { expectSaga } from "redux-saga-test-plan";
import * as matchers from "redux-saga-test-plan/matchers.js";
import { dynamic } from "redux-saga-test-plan/providers.js";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

import { ActivitySelectors, type DataProvider } from "@com.mgmtp.a12.client/client-core";

import { reportLegacyRelationshipServerErrors } from "../../../internal/relationship/platform/relationshipDataProvider/server/reportLegacyRelationshipServerErrors.js";
import { reportSaveFailure } from "../../../internal/relationship/platform/relationshipDataProvider/server/reportSaveFailure.js";
import { toActivityError } from "../../../internal/relationship/platform/relationshipDataProvider/server/toActivityError.js";

import { modifyDocumentRequest, modifyLinkRequest, upperLimitError } from "./reportSaveFailure.test-helpers.js";

describe("reportSaveFailure", () => {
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

	it("attributes an unmatched id error to the single relationship the save touched", async () => {
		const saveRequest = modifyDocumentRequest("save-1");
		const linkRequest = modifyLinkRequest("l1", "FacilityToRoom");
		const error = upperLimitError("unrelated-id");

		let receivedErrors: readonly { relationshipName: string }[] = [];

		await expectSaga(reportSaveFailure, ACTIVITY_ID, error, [saveRequest, linkRequest], "en", saving)
			.provide([
				[
					matchers.call.fn(reportLegacyRelationshipServerErrors),
					dynamic((effect: { args: readonly [string, readonly { relationshipName: string }[]] }) => {
						[, receivedErrors] = effect.args;

						return false;
					})
				],
				[matchers.call.fn(toActivityError), {}]
			])
			.run();

		expect(receivedErrors.map((e) => e.relationshipName)).toEqual(["FacilityToRoom"]);
	});

	it("puts saving.failed({}) once the reporter placed the error", async () => {
		const requests = [modifyDocumentRequest("save-1")];

		const { effects } = await expectSaga(
			reportSaveFailure,
			ACTIVITY_ID,
			upperLimitError("save-1"),
			requests,
			"en",
			saving
		)
			.provide([[matchers.call.fn(reportLegacyRelationshipServerErrors), true]])
			.run();

		expect(effects.put).toHaveLength(1);
		expect(effects.put![0].payload.action).toEqual(saving.failed({}));
	});

	it("falls back to toActivityError when nothing could be shown", async () => {
		const requests = [modifyDocumentRequest("save-1")];
		const wrappedError = { message: "wrapped" };

		const { effects } = await expectSaga(
			reportSaveFailure,
			ACTIVITY_ID,
			upperLimitError("save-1"),
			requests,
			"en",
			saving
		)
			.provide([
				[matchers.call.fn(reportLegacyRelationshipServerErrors), false],
				[matchers.call.fn(toActivityError), wrappedError]
			])
			.run();

		expect(effects.put).toHaveLength(1);
		expect(effects.put![0].payload.action).toEqual(saving.failed(wrappedError));
	});
});
