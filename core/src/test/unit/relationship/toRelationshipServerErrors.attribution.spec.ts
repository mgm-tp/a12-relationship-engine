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

import type { RelationshipJsonRpc2request } from "@com.mgmtp.a12.dataservices/dataservices-access";

import {
	correlateLinkRequests,
	toRelationshipServerErrors
} from "../../../internal/relationship/platform/relationshipDataProvider/server/toRelationshipServerErrors.js";

/**
 * Captured from a live showcase server against error -32024; the server answered with id: null,
 * not echoing the failing `ADD_LINK` request's own id.
 */
function productBrandUpperLimitError() {
	return {
		jsonrpc: "2.0" as const,
		id: null,
		error: {
			code: -32024,
			message: "Upper Limit Reached",
			data: {
				description: {
					default:
						"Upper limit reached for role [Brand] in relationship model [ProductBrand]. Document [Product-document/10cd0d8c-99c4-46f5-92ea-80d612bd99e3] already has [2] links; maximum is [1]",
					key: "error.link_validation.description"
				},
				title: { default: "Upper Limit Reached", key: "error.link_validation.title" },
				details: { code: "-32024", subsystem: "GENERIC", time: "2026-09-14T18:53:37.114+0700" },
				exception: null,
				level: "ERROR",
				logId: "92c57fc4-961c-4f9b-951b-aa8aecdc0869",
				source: "",
				stacktrace: null,
				timestamp: "2026-09-14T11:53:37.116+0000"
			}
		}
	};
}

/**
 * A non-link-validation error, also answered with id: null - real evidence that an unattributed
 * id alone must not be enough to attribute an error.
 */
function documentNotFoundError() {
	return {
		jsonrpc: "2.0" as const,
		id: null,
		error: {
			code: -32004,
			message: "Document [Product-document/f30b86c0-b06d-4318-b02f-1d0b08781a9c] was not found",
			data: {
				description: {
					default: "Document [Product-document/f30b86c0-b06d-4318-b02f-1d0b08781a9c] not found",
					key: "error.modify_document.document.notFound.description"
				},
				title: {
					default: "Document [Product-document/f30b86c0-b06d-4318-b02f-1d0b08781a9c] was not found",
					key: "error.modify_document.document.notFound.title"
				},
				details: { code: "-32004", subsystem: "GENERIC", time: "2026-09-14T18:36:32.692+0700" },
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

const productBrandLinkRequest = addLinkRequest("__NEW__/ProductBrand/1", "ProductBrand");

describe("toRelationshipServerErrors (legacy) - attribution when the server answers with no request id", () => {
	it("attributes an unattributed link-validation error to the batch's single relationship (ProductBrand regression, id: null)", () => {
		const correlation = correlateLinkRequests([productBrandLinkRequest], undefined);

		const [error] = toRelationshipServerErrors([productBrandUpperLimitError()], correlation, "en");

		expect(error).toEqual({
			relationshipName: "ProductBrand",
			errorText:
				"Upper limit reached for role [Brand] in relationship model [ProductBrand]. Document [Product-document/10cd0d8c-99c4-46f5-92ea-80d612bd99e3] already has [2] links; maximum is [1]",
			errorTextKey: "error.link_validation.description",
			errorCode: "-32024",
			severity: "ERROR",
			language: "en"
		});
	});

	it("attributes an unattributed link-validation error when the batch stages two links on the same relationship", () => {
		const correlation = correlateLinkRequests(
			[productBrandLinkRequest, addLinkRequest("__NEW__/ProductBrand/2", "ProductBrand")],
			undefined
		);

		const [error] = toRelationshipServerErrors([productBrandUpperLimitError()], correlation, "en");

		expect(error).toMatchObject({ relationshipName: "ProductBrand" });
	});

	it("leaves an unattributed link-validation error to the caller when the batch spans multiple relationships", () => {
		const correlation = correlateLinkRequests(
			[productBrandLinkRequest, addLinkRequest("__NEW__/Other/1", "Other")],
			undefined
		);

		expect(toRelationshipServerErrors([productBrandUpperLimitError()], correlation, "en")).toEqual([]);
	});

	it("leaves an unattributed non-link-validation error to the caller", () => {
		const correlation = correlateLinkRequests([productBrandLinkRequest], undefined);

		expect(toRelationshipServerErrors([documentNotFoundError()], correlation, "en")).toEqual([]);
	});
});
