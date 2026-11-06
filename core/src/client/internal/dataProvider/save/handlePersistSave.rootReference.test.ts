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

// Verbatim request/response capture from a live server run against the showcase server (composable route)

import { expectSaga } from "redux-saga-test-plan";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { DataProvider } from "@com.mgmtp.a12.client/client-core";
import { ActivitySelectors, LocaleSelectors } from "@com.mgmtp.a12.client/client-core";
import { Dispatcher, type RelationshipJsonRpc2request } from "@com.mgmtp.a12.dataservices/dataservices-access";

import * as reportModule from "../../../../store/internal/sagas/helpers/reportRelationshipServerErrors.js";
import type { RequestSelectorMapNG as RERequestSelectorMap } from "../../requestSelectorMap.js";

import * as documentResolversModule from "./documentResolvers.js";
import * as finalizeSaveModule from "./finalizeSave.js";
import { handlePersistSave } from "./handlePersistSave.js";
import * as saveRequestBuildersModule from "./saveRequestBuilders.js";
import type { SaveState } from "./types.js";

const ACTIVITY_ID = "activity-1";
const LANGUAGE = "en";
const ROOT = "Contract-document/62c547d9-ae67-4f03-b1af-2f02d36c5f92";
const NEW_LEGAL_ENTITY_PLACEHOLDER = "#{#addDocumentOperationLegalEntitydocumentNEW2.metadata.docRef}";

const postAddressLinkRequest: RelationshipJsonRpc2request.AddLinkJsonRpc2request = {
	jsonrpc: "2.0",
	id: "__NEW__/PostAddress/2",
	method: "ADD_LINK",
	params: {
		linkDescriptor: {
			relationshipModel: "PostAddress",
			entities: [
				{ role: "businessPartner", docRef: NEW_LEGAL_ENTITY_PLACEHOLDER },
				{ role: "address", docRef: "Address-document/129d443e-bd1a-4dcf-872b-dbdd895822e6" }
			]
		}
	}
};

const coInsurerLinkRequest: RelationshipJsonRpc2request.AddLinkJsonRpc2request = {
	jsonrpc: "2.0",
	id: "__NEW__/CoInsurer/1",
	method: "ADD_LINK",
	params: {
		linkDescriptor: {
			relationshipModel: "CoInsurer",
			entities: [
				{ role: "contract", docRef: ROOT },
				{ role: "businessPartner", docRef: NEW_LEGAL_ENTITY_PLACEHOLDER }
			]
		}
	}
};

const rejectedError = {
	jsonrpc: "2.0" as const,
	id: null,
	error: {
		code: -32024,
		message: "Upper Limit Reached",
		data: {
			description: { default: "Upper limit reached.", key: "error.link_validation.description" },
			title: { default: "Upper Limit Reached", key: "error.link_validation.title" },
			details: { code: "-32024", subsystem: "GENERIC", time: "2026-09-17T09:48:10.267+0700" },
			level: "ERROR"
		}
	}
};

const SAVE_STATE: Extract<SaveState, { kind: "persist" }> = {
	kind: "persist",
	activityId: ACTIVITY_ID,
	effectiveChanges: [],
	changelog: { changes: [], checkpoints: [] }
};

function buildParams(): { params: DataProvider.SaveConfig; savingFailed: ReturnType<typeof vi.fn> } {
	const savingFailed = vi.fn((error: object) => ({ type: "SAVE_FAILED", error }));
	const params = {
		activityId: ACTIVITY_ID,
		operation: "save",
		dataHolders: [],
		details: { updateActivityData: false, saving: { done: vi.fn(), failed: savingFailed } }
	} as unknown as DataProvider.SaveConfig;

	return { params, savingFailed };
}

function mockBatch(instance: string | undefined): void {
	vi.spyOn(LocaleSelectors, "locale").mockReturnValue(() => ({ language: LANGUAGE, country: "US" }));
	vi.spyOn(saveRequestBuildersModule, "buildDocumentRequests").mockImplementation(function* () {
		return { requests: [], docRefPlaceholders: {} };
	});
	vi.spyOn(saveRequestBuildersModule, "buildLinkRequests").mockImplementation(function* () {
		return [postAddressLinkRequest, coInsurerLinkRequest];
	});
	vi.spyOn(Dispatcher, "rpc").mockRejectedValue([rejectedError]);
	vi.spyOn(ActivitySelectors, "activityPropById").mockReturnValue(() => ({ instance }));
}

describe("handlePersistSave - root-reference attribution", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("attributes the id-less error to CoInsurer when the activity's root docRef is known", async () => {
		mockBatch(ROOT);

		let receivedErrors: readonly { relationshipName: string }[] = [];

		vi.spyOn(reportModule, "reportRelationshipServerErrors").mockImplementation(function* (_activityId, errors) {
			receivedErrors = errors;

			return true;
		});

		const { params, savingFailed } = buildParams();

		await expectSaga(handlePersistSave, params, SAVE_STATE, {} as RERequestSelectorMap).silentRun();

		expect(receivedErrors.map((e) => e.relationshipName)).toEqual(["CoInsurer"]);
		expect(savingFailed).toHaveBeenCalledWith({});
	});

	it("reports nothing when the activity has no root docRef", async () => {
		mockBatch(undefined);

		let receivedErrors: readonly { relationshipName: string }[] = [];

		vi.spyOn(reportModule, "reportRelationshipServerErrors").mockImplementation(function* (_activityId, errors) {
			receivedErrors = errors;

			return false;
		});

		const { params, savingFailed } = buildParams();

		await expectSaga(handlePersistSave, params, SAVE_STATE, {} as RERequestSelectorMap).run();

		expect(receivedErrors).toEqual([]);
		expect(savingFailed).toHaveBeenCalledWith({ errorCode: "RELATIONSHIP_SERVER_ERROR", errors: [rejectedError] });
	});

	it("reaches finalizeSave with the hoisted activityDescriptor's instance on a successful batch", async () => {
		vi.spyOn(LocaleSelectors, "locale").mockReturnValue(() => ({ language: LANGUAGE, country: "US" }));
		vi.spyOn(saveRequestBuildersModule, "buildDocumentRequests").mockImplementation(function* () {
			return { requests: [postAddressLinkRequest], docRefPlaceholders: { "RootModel/1": "add-doc-1" } };
		});
		vi.spyOn(saveRequestBuildersModule, "buildLinkRequests").mockImplementation(function* () {
			return [];
		});
		vi.spyOn(Dispatcher, "rpc").mockResolvedValue([{ jsonrpc: "2.0", id: "add-doc-1", result: {} }]);
		vi.spyOn(ActivitySelectors, "activityPropById").mockReturnValue(() => ({ instance: ROOT }));
		vi.spyOn(documentResolversModule, "resolveSavedRootDocRef").mockReturnValue(ROOT);

		const finalizeSaveSpy = vi.spyOn(finalizeSaveModule, "finalizeSave").mockImplementation(function* () {});

		const { params } = buildParams();

		await expectSaga(handlePersistSave, params, SAVE_STATE, {} as RERequestSelectorMap).run();

		expect(finalizeSaveSpy).toHaveBeenCalledWith(params, ACTIVITY_ID, { parentActivityId: undefined, instance: ROOT });
	});
});
