// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { expectSaga } from "redux-saga-test-plan";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";

import * as reportModule from "../../../../store/internal/sagas/helpers/reportRelationshipServerErrors.js";

import { handlePersistSave } from "./handlePersistSave.js";
import {
	buildParams,
	LANGUAGE,
	mockRejectedBatch,
	REQUEST_SELECTOR_MAP,
	SAVE_STATE,
	upperLimitReachedResponse,
	uniqueConstraintViolationResponse
} from "./handlePersistSave.test-helpers.js";

describe("handlePersistSave — document-uniqueness-violation (DUC) classification", () => {
	beforeEach(() => {
		vi.spyOn(ActivitySelectors, "error").mockReturnValue(() => undefined);
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("dispatches saving.failed with the DUC shape, not RELATIONSHIP_SERVER_ERROR, for a -32060 array", async () => {
		mockRejectedBatch([uniqueConstraintViolationResponse("add-doc-1")]);
		const reportSpy = vi.spyOn(reportModule, "reportRelationshipServerErrors");

		const { params, savingDone, savingFailed } = buildParams();

		await expectSaga(handlePersistSave, params, SAVE_STATE, REQUEST_SELECTOR_MAP).silentRun();

		expect(savingFailed).toHaveBeenCalledWith({
			errorCode: "UNIQUE_CONSTRAINT_VIOLATION",
			messages: [{ key: "error.duc.personFullNameUnique", defaults: { [LANGUAGE]: "Name must be unique." } }]
		});
		expect(savingDone).not.toHaveBeenCalled();
		expect(reportSpy).not.toHaveBeenCalled();
	});

	it("still dispatches the RELATIONSHIP_SERVER_ERROR wrapper for a non-DUC server error (regression)", async () => {
		const nonDucError = [upperLimitReachedResponse("add-doc-1")];

		mockRejectedBatch(nonDucError);
		vi.spyOn(reportModule, "reportRelationshipServerErrors").mockImplementation(function* () {
			return false;
		});

		const { params, savingDone, savingFailed } = buildParams();

		await expectSaga(handlePersistSave, params, SAVE_STATE, REQUEST_SELECTOR_MAP).silentRun();

		expect(savingFailed).toHaveBeenCalledWith({
			errorCode: "RELATIONSHIP_SERVER_ERROR",
			errors: nonDucError
		});
		expect(savingDone).not.toHaveBeenCalled();
	});

	it("surfaces only the DUC when a DUC and an unrelated error occur in the same batch, dropping the other (accepted tradeoff)", async () => {
		const combinedError = [uniqueConstraintViolationResponse("add-doc-1"), upperLimitReachedResponse("link-1")];

		mockRejectedBatch(combinedError);
		const reportSpy = vi.spyOn(reportModule, "reportRelationshipServerErrors");

		const { params, savingDone, savingFailed } = buildParams();

		await expectSaga(handlePersistSave, params, SAVE_STATE, REQUEST_SELECTOR_MAP).silentRun();

		expect(savingFailed).toHaveBeenCalledWith({
			errorCode: "UNIQUE_CONSTRAINT_VIOLATION",
			messages: [{ key: "error.duc.personFullNameUnique", defaults: { [LANGUAGE]: "Name must be unique." } }]
		});
		expect(savingDone).not.toHaveBeenCalled();
		expect(reportSpy).not.toHaveBeenCalled();
	});
});
