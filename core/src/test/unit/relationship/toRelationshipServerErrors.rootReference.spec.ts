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

import { describe, it, expect } from "vitest";

import type {
	DocumentJsonRpc2Request,
	RelationshipJsonRpc2request
} from "@com.mgmtp.a12.dataservices/dataservices-access";

import {
	correlateLinkRequests,
	toRelationshipServerErrors
} from "../../../internal/relationship/platform/relationshipDataProvider/server/toRelationshipServerErrors.js";

const ROOT = "Contract-document/62c547d9-ae67-4f03-b1af-2f02d36c5f92";
const ADDRESS = "Address-document/129d443e-bd1a-4dcf-872b-dbdd895822e6";
const NEW_LEGAL_ENTITY_PLACEHOLDER = "#{#addDocumentOperationLegalEntitydocumentNEW1.metadata.docRef}";

const addLegalEntityRequest: DocumentJsonRpc2Request.AddJsonRpc2Request = {
	jsonrpc: "2.0",
	id: "addDocumentOperationLegalEntitydocumentNEW1",
	method: "ADD_DOCUMENT",
	params: { documentModelName: "LegalEntity-document", document: {}, locale: "en" }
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
				{ role: "address", docRef: ADDRESS }
			]
		}
	}
};

const batch = [addLegalEntityRequest, coInsurerLinkRequest, postAddressLinkRequest];

const successResponses = [
	{
		jsonrpc: "2.0",
		id: "addDocumentOperationLegalEntitydocumentNEW1",
		result: { docRef: "LegalEntity-document/3e16a70a" }
	},
	{ jsonrpc: "2.0", id: "CoInsurer_NEW_1", result: { id: "0fdddca5-3724-4bca-bbe8-44525ba775d0" } },
	{ jsonrpc: "2.0", id: "PostAddress_NEW_2", result: { id: "9dab1963-c44f-4d7e-b089-d89b7679f02e" } }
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
			details: { code: "-32024", subsystem: "GENERIC", time: "2026-09-17T09:44:13.464+0700" },
			exception: null,
			level: "ERROR"
		}
	}
};

describe("toRelationshipServerErrors (legacy) - root-reference attribution", () => {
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
		const exactError = { ...trailingIdLessError, id: "PostAddress_NEW_2" };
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
