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

import { describe, it, expect } from "vitest";

import type {
	DocumentJsonRpc2Request,
	RelationshipJsonRpc2request
} from "@com.mgmtp.a12.dataservices/dataservices-access";

import {
	correlateLinkRequests,
	toRelationshipServerErrors
} from "../../../internal/relationship/platform/relationshipDataProvider/server/toRelationshipServerErrors.js";

const LINK_ID = "dd8422e4-9a46-4ce5-8aef-62688d3f1c19";
const RELATIONSHIP = "ContractClaim";

/**
 * The upper-limit error as Data Services really answers it, taken from a run against the
 * showcase server (ADD_LINK exceeding `upperLimit: 1` on ContractClaim), for the case where
 * the response *does* echo back the failing request's own id.
 */
function upperLimitError(id: string = LINK_ID) {
	return {
		jsonrpc: "2.0" as const,
		id,
		error: {
			code: -32024,
			message: "Upper Limit Reached",
			data: {
				description: {
					default: "Upper limit reached for role [contract] in relationship model [ContractClaim].",
					key: "error.link_validation.description"
				},
				title: { default: "Upper Limit Reached", key: "error.link_validation.title" },
				details: { code: "-32024", subsystem: "GENERIC", time: "2026-09-10T07:47:10.096+0700" },
				exception: null,
				level: "ERROR"
			}
		}
	};
}

function addLinkRequest(id: string, relationshipModel: string): RelationshipJsonRpc2request.AddLinkJsonRpc2request {
	return {
		jsonrpc: "2.0",
		id,
		method: "ADD_LINK",
		params: {
			linkDescriptor: {
				relationshipModel,
				entities: [
					{ role: "Product", docRef: "Product-document/1" },
					{ role: "Brand", docRef: "Brand-document/1" }
				]
			}
		}
	};
}

const known = { byRequestId: new Map([[LINK_ID, RELATIONSHIP]]), referencingRoot: new Set<string>() };

describe("correlateLinkRequests (legacy)", () => {
	it("maps a link request onto its relationship", () => {
		const requests = [addLinkRequest(LINK_ID, RELATIONSHIP)];

		expect(correlateLinkRequests(requests, undefined).byRequestId.get(LINK_ID)).toBe(RELATIONSHIP);
	});

	it("reads the descriptor of a delete or modify request, which nests it under linkRef", () => {
		const requests: RelationshipJsonRpc2request.DeleteLinkJsonRpc2request[] = [
			{
				jsonrpc: "2.0",
				id: "l2",
				method: "DELETE_LINK",
				params: { linkRef: { id: "l2", linkDescriptor: { relationshipModel: "Other", entities: [] } } }
			}
		];

		expect(correlateLinkRequests(requests, undefined).byRequestId.get("l2")).toBe("Other");
	});

	it("ignores a DocumentJsonRpc2Request", () => {
		const documentRequest: DocumentJsonRpc2Request.ModifyJsonRpc2Request = {
			jsonrpc: "2.0",
			id: "d1",
			method: "MODIFY_DOCUMENT",
			params: { docRef: "Claim-document/1", document: {}, locale: "en" }
		};
		const requests = [documentRequest, addLinkRequest(LINK_ID, RELATIONSHIP)];

		expect([...correlateLinkRequests(requests, undefined).byRequestId.keys()]).toEqual([LINK_ID]);
	});
});

describe("toRelationshipServerErrors (legacy)", () => {
	it("names the relationship from the request the failed response answers", () => {
		const [error] = toRelationshipServerErrors([upperLimitError()], known, "en");

		expect(error).toEqual({
			relationshipName: RELATIONSHIP,
			errorText: "Upper limit reached for role [contract] in relationship model [ContractClaim].",
			errorTextKey: "error.link_validation.description",
			errorCode: "-32024",
			severity: "ERROR",
			language: "en"
		});
	});

	it("keeps only the failures of a partially applied batch", () => {
		const responses = [{ jsonrpc: "2.0", id: "ok-link", result: { id: "ok-link" } }, upperLimitError()];

		const errors = toRelationshipServerErrors(responses, known, "en");

		expect(errors).toHaveLength(1);
		expect(errors[0].relationshipName).toBe(RELATIONSHIP);
	});

	it("maps the level onto the severity", () => {
		const warning = upperLimitError();

		warning.error.data.level = "WARNING";

		expect(toRelationshipServerErrors([warning], known, "en")[0].severity).toBe("WARNING");
	});

	it("maps DEBUG onto the INFO severity", () => {
		const debug = upperLimitError();

		debug.error.data.level = "DEBUG";

		expect(toRelationshipServerErrors([debug], known, "en")[0].severity).toBe("INFO");
	});

	it("reports nothing when the caller sent no link requests", () => {
		expect(
			toRelationshipServerErrors([upperLimitError()], { byRequestId: new Map(), referencingRoot: new Set() }, "en")
		).toEqual([]);
	});

	it("ignores anything that is not a JSON-RPC error response", () => {
		expect(toRelationshipServerErrors(new Error("network down"), known, "en")).toEqual([]);
		expect(toRelationshipServerErrors([{ jsonrpc: "2.0", id: LINK_ID, result: {} }], known, "en")).toEqual([]);
	});

	it("reports nothing when the payload is not a JsonRpc2Response.Exception", () => {
		const response = upperLimitError();

		response.error.data = { level: "ERROR" } as never;

		expect(toRelationshipServerErrors([response], known, "en")).toEqual([]);
	});
});
