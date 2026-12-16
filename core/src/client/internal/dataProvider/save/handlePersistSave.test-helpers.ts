// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { vi } from "vitest";

import type { Activity, DataProvider } from "@com.mgmtp.a12.client/client-core";
import { ActivitySelectors, LocaleSelectors } from "@com.mgmtp.a12.client/client-core";
import type { DocumentJsonRpc2Request } from "@com.mgmtp.a12.dataservices/dataservices-access";
import { Dispatcher } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { RelationshipServerError } from "../../../../store/internal/sagas/helpers/reportRelationshipServerErrors.js";
import * as toRelationshipServerErrorsModule from "../../../../store/internal/utils/toRelationshipServerErrors.js";
import type { RequestSelectorMapNG as RERequestSelectorMap } from "../../requestSelectorMap.js";

import * as saveRequestBuildersModule from "./saveRequestBuilders.js";
import type { SaveState } from "./types.js";

export const ACTIVITY_ID = "activity-1";
export const LANGUAGE = "en";

export const DUC_ERROR = { errorCode: "UNIQUE_CONSTRAINT_VIOLATION", messages: [] } as unknown as Activity.Error;

export const ADD_LINK_REQUEST: DocumentJsonRpc2Request.AddJsonRpc2Request = {
	jsonrpc: "2.0",
	id: "add-doc-1",
	method: "ADD_DOCUMENT",
	params: { document: {}, documentModelName: "TestModel", locale: LANGUAGE }
};

export const REQUEST_SELECTOR_MAP = {} as RERequestSelectorMap;

export const SAVE_STATE: Extract<SaveState, { kind: "persist" }> = {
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

/** A -32060 server response, the code the DUC (Document Uniqueness Criterion) classifier matches on. */
export function uniqueConstraintViolationResponse(id: string): object {
	return {
		jsonrpc: "2.0",
		id,
		error: {
			code: -32060,
			message: "Unique Constraint Violation",
			data: {
				description: { default: "Name must be unique.", key: "error.duc.personFullNameUnique" },
				title: { default: "Unique Constraint Violation", key: "error.duc.title" },
				details: { code: "-32060", subsystem: "GENERIC", time: "2026-09-10T07:47:10.096+0700" },
				exception: null,
				level: "ERROR"
			}
		}
	};
}

/** A non-DUC server response, used as the regression counter-example. */
export function upperLimitReachedResponse(id: string): object {
	return {
		jsonrpc: "2.0",
		id,
		error: {
			code: -32024,
			message: "Upper Limit Reached",
			data: {
				description: { default: "Upper limit reached.", key: "error.link_validation.description" },
				title: { default: "Upper Limit Reached", key: "error.link_validation.title" },
				details: { code: "-32024", subsystem: "GENERIC", time: "2026-09-10T07:47:10.096+0700" },
				exception: null,
				level: "ERROR"
			}
		}
	};
}

export function buildParams(): {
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

export function mockRejectedBatch(error: unknown): void {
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
