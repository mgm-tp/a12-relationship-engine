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

// Verbatim request/response capture from a live server run against the showcase server (legacy route)

import { expectSaga } from "redux-saga-test-plan";
import * as matchers from "redux-saga-test-plan/matchers.js";
import { dynamic } from "redux-saga-test-plan/providers.js";
import { describe, it, expect, afterEach, vi } from "vitest";

import type { DataProvider } from "@com.mgmtp.a12.client/client-core";
import type { RelationshipJsonRpc2request } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { reportLegacyRelationshipServerErrors } from "../../../internal/relationship/platform/relationshipDataProvider/server/reportLegacyRelationshipServerErrors.js";
import { reportSaveFailure } from "../../../internal/relationship/platform/relationshipDataProvider/server/reportSaveFailure.js";
import { wrapIfServerError } from "../../../internal/relationship/platform/relationshipDataProvider/server/wrapIfServerError.js";
import { createActivity } from "../../utils/activity.js";

const ACTIVITY_ID = "activity-1";
const ROOT = "Contract-document/62c547d9-ae67-4f03-b1af-2f02d36c5f92";
const NEW_LEGAL_ENTITY_PLACEHOLDER = "#{#addDocumentOperationLegalEntitydocumentNEW1.metadata.docRef}";

const saving: DataProvider.SaveDataActionPayload["saving"] = {
	done: (result) => ({ type: "saving.done", payload: result }),
	failed: (result) => ({ type: "saving.failed", payload: result })
};

const coInsurerLinkRequest: RelationshipJsonRpc2request.AddLinkJsonRpc2request = {
	jsonrpc: "2.0",
	id: "CoInsurer_NEW_1",
	method: "ADD_LINK",
	params: {
		linkDescriptor: {
			relationshipModel: "CoInsurer",
			entities: [
				{ docRef: ROOT, role: "contract" },
				{ docRef: NEW_LEGAL_ENTITY_PLACEHOLDER, role: "businessPartner" }
			]
		}
	}
};

const postAddressLinkRequest: RelationshipJsonRpc2request.AddLinkJsonRpc2request = {
	jsonrpc: "2.0",
	id: "PostAddress_NEW_2",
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

const legacyRequests = [coInsurerLinkRequest, postAddressLinkRequest];

const legacyResponse = {
	jsonrpc: "2.0" as const,
	id: null,
	error: {
		code: -32024,
		message: "Upper Limit Reached",
		data: {
			description: { default: "Upper limit reached.", key: "error.link_validation.description" },
			title: { default: "Upper Limit Reached", key: "error.link_validation.title" },
			details: { code: "-32024", subsystem: "GENERIC", time: "2026-09-17T09:44:13.464+0700" },
			level: "ERROR"
		}
	}
};

describe("reportSaveFailure - root-reference attribution", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("attributes the id-less error through the activity's root docRef", async () => {
		let receivedErrors: readonly { relationshipName: string }[] = [];

		await expectSaga(reportSaveFailure, ACTIVITY_ID, legacyResponse, legacyRequests, "en", saving)
			.withState({
				activities: {
					[ACTIVITY_ID]: createActivity({ id: ACTIVITY_ID, descriptor: { model: "Contract-document", instance: ROOT } })
				}
			})
			.provide([
				[
					matchers.call.fn(reportLegacyRelationshipServerErrors),
					dynamic((effect: { args: readonly [string, readonly { relationshipName: string }[]] }) => {
						[, receivedErrors] = effect.args;

						return true;
					})
				]
			])
			.run();

		expect(receivedErrors.map((e) => e.relationshipName)).toEqual(["CoInsurer"]);
	});

	it("reports nothing when the activity has no root docRef, falling back to wrapIfServerError", async () => {
		let receivedErrors: readonly { relationshipName: string }[] = [];

		const { effects } = await expectSaga(reportSaveFailure, ACTIVITY_ID, legacyResponse, legacyRequests, "en", saving)
			.withState({
				activities: { [ACTIVITY_ID]: createActivity({ id: ACTIVITY_ID, descriptor: { model: "Contract-document" } }) }
			})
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

		expect(receivedErrors).toEqual([]);
		expect(effects.put![0].payload.action).toEqual(saving.failed({}));
	});
});
