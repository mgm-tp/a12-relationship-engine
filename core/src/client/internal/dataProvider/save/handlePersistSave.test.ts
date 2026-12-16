// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { expectSaga } from "redux-saga-test-plan";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ActivityActions, ActivitySelectors, LocaleSelectors } from "@com.mgmtp.a12.client/client-core";
import { Dispatcher } from "@com.mgmtp.a12.dataservices/dataservices-access";

import * as reportModule from "../../../../store/internal/sagas/helpers/reportRelationshipServerErrors.js";
import * as toRelationshipServerErrorsModule from "../../../../store/internal/utils/toRelationshipServerErrors.js";

import * as documentResolversModule from "./documentResolvers.js";
import * as finalizeSaveModule from "./finalizeSave.js";
import { handlePersistSave } from "./handlePersistSave.js";
import {
	ACTIVITY_ID,
	ADD_LINK_REQUEST,
	buildParams,
	DUC_ERROR,
	LANGUAGE,
	mockRejectedBatch,
	REQUEST_SELECTOR_MAP,
	SAVE_STATE
} from "./handlePersistSave.test-helpers.js";
import * as saveRequestBuildersModule from "./saveRequestBuilders.js";

describe("handlePersistSave", () => {
	beforeEach(() => {
		vi.spyOn(ActivitySelectors, "error").mockReturnValue(() => undefined);
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("dispatches saving.failed and does not rethrow when the reporter shows the error", async () => {
		const originalError = new Error("DS_ERROR");

		mockRejectedBatch(originalError);
		vi.spyOn(reportModule, "reportRelationshipServerErrors").mockImplementation(function* () {
			return true;
		});

		const { params, savingDone, savingFailed } = buildParams();

		await expectSaga(handlePersistSave, params, SAVE_STATE, REQUEST_SELECTOR_MAP).silentRun();

		expect(savingFailed).toHaveBeenCalledWith({});
		expect(savingDone).not.toHaveBeenCalled();
	});

	it("dispatches saving.failed with the wrapped error and does not rethrow when the reporter shows nothing", async () => {
		const originalError = new Error("DS_ERROR");

		mockRejectedBatch(originalError);
		vi.spyOn(reportModule, "reportRelationshipServerErrors").mockImplementation(function* () {
			return false;
		});

		const { params, savingDone, savingFailed } = buildParams();

		await expectSaga(handlePersistSave, params, SAVE_STATE, REQUEST_SELECTOR_MAP).run();

		expect(savingFailed).toHaveBeenCalledWith({
			errorCode: "RELATIONSHIP_UNEXPECTED_ERROR",
			message: originalError.message
		});
		expect(savingDone).not.toHaveBeenCalled();
	});

	it("hands the reporter exactly the dispatched requests array", async () => {
		const originalError = new Error("DS_ERROR");

		mockRejectedBatch(originalError);
		vi.spyOn(reportModule, "reportRelationshipServerErrors").mockImplementation(function* () {
			return true;
		});

		const { params } = buildParams();

		await expectSaga(handlePersistSave, params, SAVE_STATE, REQUEST_SELECTOR_MAP).silentRun();

		expect(toRelationshipServerErrorsModule.correlateLinkRequests).toHaveBeenCalledWith([ADD_LINK_REQUEST], undefined);
	});

	it("reaches finalizeSave on a successful batch", async () => {
		vi.spyOn(LocaleSelectors, "locale").mockReturnValue(() => ({ language: LANGUAGE, country: "US" }));
		vi.spyOn(saveRequestBuildersModule, "buildDocumentRequests").mockImplementation(function* () {
			return { requests: [ADD_LINK_REQUEST], docRefPlaceholders: { "RootModel/1": "add-doc-1" } };
		});
		vi.spyOn(saveRequestBuildersModule, "buildLinkRequests").mockImplementation(function* () {
			return [];
		});

		const responses = [{ jsonrpc: "2.0", id: "add-doc-1", result: { docRef: "RootModel/42" } }];

		vi.spyOn(Dispatcher, "rpc").mockResolvedValue(responses);
		vi.spyOn(ActivitySelectors, "activityPropById").mockReturnValue(() => ({ instance: "RootModel/1" }));
		vi.spyOn(documentResolversModule, "resolveSavedRootDocRef").mockReturnValue("RootModel/42");

		const finalizeSaveSpy = vi.spyOn(finalizeSaveModule, "finalizeSave").mockImplementation(function* () {});

		const { params } = buildParams();

		await expectSaga(handlePersistSave, params, SAVE_STATE, REQUEST_SELECTOR_MAP).silentRun();

		expect(finalizeSaveSpy).toHaveBeenCalledWith(params, ACTIVITY_ID, {
			parentActivityId: undefined,
			instance: "RootModel/42"
		});
	});

	it("clears a stale uniqueness-constraint banner before persisting, even though the save succeeds", async () => {
		vi.spyOn(ActivitySelectors, "error").mockReturnValue(() => DUC_ERROR);
		vi.spyOn(LocaleSelectors, "locale").mockReturnValue(() => ({ language: LANGUAGE, country: "US" }));
		vi.spyOn(saveRequestBuildersModule, "buildDocumentRequests").mockImplementation(function* () {
			return { requests: [ADD_LINK_REQUEST], docRefPlaceholders: { "RootModel/1": "add-doc-1" } };
		});
		vi.spyOn(saveRequestBuildersModule, "buildLinkRequests").mockImplementation(function* () {
			return [];
		});
		vi.spyOn(Dispatcher, "rpc").mockResolvedValue([
			{ jsonrpc: "2.0", id: "add-doc-1", result: { docRef: "RootModel/42" } }
		]);
		vi.spyOn(ActivitySelectors, "activityPropById").mockReturnValue(() => ({ instance: "RootModel/1" }));
		vi.spyOn(documentResolversModule, "resolveSavedRootDocRef").mockReturnValue("RootModel/42");
		vi.spyOn(finalizeSaveModule, "finalizeSave").mockImplementation(function* () {});

		const { params } = buildParams();

		await expectSaga(handlePersistSave, params, SAVE_STATE, REQUEST_SELECTOR_MAP)
			.put(ActivityActions.clearError({ activityId: ACTIVITY_ID }))
			.silentRun();
	});

	it("clears a stale uniqueness-constraint banner before persisting, even though the save fails", async () => {
		mockRejectedBatch(new Error("DS_ERROR"));
		vi.spyOn(ActivitySelectors, "error").mockReturnValue(() => DUC_ERROR);
		vi.spyOn(reportModule, "reportRelationshipServerErrors").mockImplementation(function* () {
			return false;
		});

		const { params } = buildParams();

		await expectSaga(handlePersistSave, params, SAVE_STATE, REQUEST_SELECTOR_MAP)
			.put(ActivityActions.clearError({ activityId: ACTIVITY_ID }))
			.run();
	});
});
