// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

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
