/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

import { expectSaga } from "redux-saga-test-plan";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { DataProvider } from "@com.mgmtp.a12.client/client-core";
import { ActivitySelectors, LocaleSelectors } from "@com.mgmtp.a12.client/client-core";
import type { DocumentJsonRpc2Request } from "@com.mgmtp.a12.dataservices/dataservices-access";
import { Dispatcher } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { RelationshipServerError } from "../../../../store/internal/sagas/helpers/reportRelationshipServerErrors.js";
import * as reportModule from "../../../../store/internal/sagas/helpers/reportRelationshipServerErrors.js";
import * as toRelationshipServerErrorsModule from "../../../../store/internal/utils/toRelationshipServerErrors.js";
import type { RequestSelectorMapNG as RERequestSelectorMap } from "../../requestSelectorMap.js";

import * as documentResolversModule from "./documentResolvers.js";
import * as finalizeSaveModule from "./finalizeSave.js";
import { handlePersistSave } from "./handlePersistSave.js";
import * as saveRequestBuildersModule from "./saveRequestBuilders.js";
import type { SaveState } from "./types.js";

const ACTIVITY_ID = "activity-1";
const LANGUAGE = "en";

const ADD_LINK_REQUEST: DocumentJsonRpc2Request.AddJsonRpc2Request = {
	jsonrpc: "2.0",
	id: "add-doc-1",
	method: "ADD_DOCUMENT",
	params: { document: {}, documentModelName: "TestModel", locale: LANGUAGE }
};

const REQUEST_SELECTOR_MAP = {} as RERequestSelectorMap;

const SAVE_STATE: Extract<SaveState, { kind: "persist" }> = {
	kind: "persist",
	activityId: ACTIVITY_ID,
	effectiveChanges: [],
	changelog: { changes: [], checkpoints: [] }
};

const REPORTED_ERROR: RelationshipServerError = {
	relationshipName: "FacilityToRoom",
	errorText: "Too many links.",
	errorTextKey: "re.error.upperBound",
	errorCode: "UPPER_BOUND_REACHED",
	language: LANGUAGE
};

function buildParams(): {
	params: DataProvider.SaveConfig;
	savingDone: ReturnType<typeof vi.fn>;
	savingFailed: ReturnType<typeof vi.fn>;
} {
	const savingDone = vi.fn((result: object) => ({ type: "SAVE_DONE", result }));
	const savingFailed = vi.fn((error: object) => ({ type: "SAVE_FAILED", error }));
	const params = {
		activityId: ACTIVITY_ID,
		operation: "save",
		dataHolders: [],
		details: { updateActivityData: false, saving: { done: savingDone, failed: savingFailed } }
	} as unknown as DataProvider.SaveConfig;

	return { params, savingDone, savingFailed };
}

function mockRejectedBatch(error: unknown): void {
	vi.spyOn(LocaleSelectors, "locale").mockReturnValue(() => ({ language: LANGUAGE, country: "US" }));
	vi.spyOn(saveRequestBuildersModule, "buildDocumentRequests").mockImplementation(function* () {
		return { requests: [ADD_LINK_REQUEST], docRefPlaceholders: {} };
	});
	vi.spyOn(saveRequestBuildersModule, "buildLinkRequests").mockImplementation(function* () {
		return [];
	});
	vi.spyOn(Dispatcher, "rpc").mockRejectedValue(error);
	vi.spyOn(ActivitySelectors, "activityPropById").mockReturnValue(() => undefined);
	vi.spyOn(toRelationshipServerErrorsModule, "correlateLinkRequests").mockReturnValue({
		byRequestId: new Map(),
		referencingRoot: new Set()
	});
	vi.spyOn(toRelationshipServerErrorsModule, "toRelationshipServerErrors").mockReturnValue([REPORTED_ERROR]);
}

describe("handlePersistSave", () => {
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

		expect(savingFailed).toHaveBeenCalledWith(originalError);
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
});
