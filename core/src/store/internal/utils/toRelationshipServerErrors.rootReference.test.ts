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

import { describe, it, expect } from "vitest";

import type {
	DocumentJsonRpc2Request,
	RelationshipJsonRpc2request
} from "@com.mgmtp.a12.dataservices/dataservices-access";

import { correlateLinkRequests, toRelationshipServerErrors } from "./toRelationshipServerErrors.js";
import {
	NEW_LEGAL_ENTITY_PLACEHOLDER,
	postAddressLinkRequest,
	ROOT
} from "./toRelationshipServerErrors.rootReference.fixtures.js";

const addLegalEntityRequest: DocumentJsonRpc2Request.AddJsonRpc2Request = {
	jsonrpc: "2.0",
	id: "addDocumentOperationLegalEntitydocumentNEW2",
	method: "ADD_DOCUMENT",
	params: { documentModelName: "LegalEntity-document", document: {}, locale: "en" }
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

const batch = [addLegalEntityRequest, postAddressLinkRequest, coInsurerLinkRequest];

const successResponses = [
	{
		jsonrpc: "2.0",
		id: "addDocumentOperationLegalEntitydocumentNEW2",
		result: { docRef: "LegalEntity-document/b35b6c4e" }
	},
	{ jsonrpc: "2.0", id: "__NEW__/PostAddress/2", result: { id: "baca3587-db85-4c52-a708-63dd0a9f193c" } },
	{ jsonrpc: "2.0", id: "__NEW__/CoInsurer/1", result: { id: "f7c868a4-edea-4630-b426-64522749020a" } }
];

const trailingIdLessError = {
	jsonrpc: "2.0" as const,
	id: null,
	error: {
		code: -32024,
		message: "Upper Limit Reached",
		data: {
			description: {
				default:
					"Upper limit reached for role [businessPartner] in relationship model [PostAddress]. Document [Address-document/129d443e-bd1a-4dcf-872b-dbdd895822e6] already has [2] links; maximum is [1]",
				key: "error.link_validation.description"
			},
			title: { default: "Upper Limit Reached", key: "error.link_validation.title" },
			details: { code: "-32024", subsystem: "GENERIC", time: "2026-09-17T09:48:10.267+0700" },
			exception: null,
			level: "ERROR"
		}
	}
};

describe("toRelationshipServerErrors - root-reference attribution", () => {
	it("attributes the trailing id-less link error to the relationship linking the saved root", () => {
		const responses = [...successResponses, trailingIdLessError];
		const correlation = correlateLinkRequests(batch, ROOT);

		const errors = toRelationshipServerErrors(responses, correlation, "en");

		expect(errors).toEqual([
			{
				relationshipName: "CoInsurer",
				errorText: trailingIdLessError.error.data.description.default,
				errorTextKey: "error.link_validation.description",
				errorCode: "-32024",
				severity: "ERROR",
				language: "en"
			}
		]);
	});

	it("declines the same batch when the saving activity has no root reference", () => {
		const correlation = correlateLinkRequests(batch, undefined);

		expect(toRelationshipServerErrors([trailingIdLessError], correlation, "en")).toEqual([]);
	});

	it("an exact request id still wins", () => {
		const exactError = { ...trailingIdLessError, id: "__NEW__/PostAddress/2" };
		const correlation = correlateLinkRequests(batch, ROOT);

		const [error] = toRelationshipServerErrors([exactError], correlation, "en");

		expect(error).toMatchObject({ relationshipName: "PostAddress" });
	});

	it("leaves non link-validation errors to the panel", () => {
		const notFoundError = {
			...trailingIdLessError,
			error: { ...trailingIdLessError.error, code: -32000 }
		};
		const correlation = correlateLinkRequests(batch, ROOT);

		expect(toRelationshipServerErrors([notFoundError], correlation, "en")).toEqual([]);
	});
});
