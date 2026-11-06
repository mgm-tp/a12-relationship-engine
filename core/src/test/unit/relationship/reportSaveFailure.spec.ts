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
import * as matchers from "redux-saga-test-plan/matchers.js";
import { dynamic } from "redux-saga-test-plan/providers.js";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

import { ActivitySelectors, type DataProvider } from "@com.mgmtp.a12.client/client-core";
import type {
	DocumentJsonRpc2Request,
	RelationshipJsonRpc2request
} from "@com.mgmtp.a12.dataservices/dataservices-access";

import { reportLegacyRelationshipServerErrors } from "../../../internal/relationship/platform/relationshipDataProvider/server/reportLegacyRelationshipServerErrors.js";
import { reportSaveFailure } from "../../../internal/relationship/platform/relationshipDataProvider/server/reportSaveFailure.js";
import { wrapIfServerError } from "../../../internal/relationship/platform/relationshipDataProvider/server/wrapIfServerError.js";

function modifyDocumentRequest(id: string): DocumentJsonRpc2Request.ModifyJsonRpc2Request {
	return {
		jsonrpc: "2.0",
		id,
		method: "MODIFY_DOCUMENT",
		params: { docRef: "Doc-document/1", document: {}, locale: "en" }
	};
}

function modifyLinkRequest(
	id: string,
	relationshipModel: string
): RelationshipJsonRpc2request.ModifyLinkJsonRpc2request {
	return {
		jsonrpc: "2.0",
		id,
		method: "MODIFY_LINK",
		params: { linkRef: { id, linkDescriptor: { relationshipModel, entities: [] } } }
	};
}

/** The server does not always echo the failing request's own id back in a link error. */
function upperLimitError(id: string) {
	return {
		jsonrpc: "2.0" as const,
		id,
		error: {
			code: -32024,
			message: "Upper Limit Reached",
			data: {
				description: { default: "Upper limit reached.", key: "error.link_validation.description" },
				title: { default: "Upper Limit Reached", key: "error.link_validation.title" },
				details: { code: "-32024", subsystem: "GENERIC", time: "2026-09-10T07:47:10.096+0700" },
				level: "ERROR"
			}
		}
	};
}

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
				[matchers.call.fn(wrapIfServerError), {}]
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

	it("falls back to wrapIfServerError when nothing could be shown", async () => {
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
				[matchers.call.fn(wrapIfServerError), wrappedError]
			])
			.run();

		expect(effects.put).toHaveLength(1);
		expect(effects.put![0].payload.action).toEqual(saving.failed(wrappedError));
	});
});
