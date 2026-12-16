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
	ADDRESS,
	NEW_LEGAL_ENTITY_PLACEHOLDER,
	postAddressLinkRequest,
	ROOT
} from "./toRelationshipServerErrors.rootReference.fixtures.js";

const trailingIdLessError = {
	jsonrpc: "2.0" as const,
	id: null,
	error: {
		code: -32024,
		message: "Upper Limit Reached",
		data: {
			description: {
				default: "Upper limit reached for role [businessPartner] in relationship model [PostAddress].",
				key: "error.link_validation.description"
			},
			title: { default: "Upper Limit Reached", key: "error.link_validation.title" },
			details: { code: "-32024", subsystem: "GENERIC", time: "2026-09-17T09:48:10.267+0700" },
			exception: null,
			level: "ERROR"
		}
	}
};

describe("toRelationshipServerErrors - root-reference attribution, DELETE/MODIFY and decline paths", () => {
	it.each(["DELETE_LINK", "MODIFY_LINK"] as const)("reads the root reference from a %s link ref", (method) => {
		const coInsurerLinkRefRequest = {
			jsonrpc: "2.0" as const,
			id: "__NEW__/CoInsurer/1",
			method,
			params: {
				linkRef: {
					id: "__NEW__/CoInsurer/1",
					linkDescriptor: {
						relationshipModel: "CoInsurer",
						entities: [
							{ role: "contract", docRef: ROOT },
							{ role: "businessPartner", docRef: NEW_LEGAL_ENTITY_PLACEHOLDER }
						]
					}
				}
			}
		} as RelationshipJsonRpc2request.DeleteLinkJsonRpc2request | RelationshipJsonRpc2request.ModifyLinkJsonRpc2request;
		const correlation = correlateLinkRequests([postAddressLinkRequest, coInsurerLinkRefRequest], ROOT);

		const [error] = toRelationshipServerErrors([trailingIdLessError], correlation, "en");

		expect(error).toMatchObject({ relationshipName: "CoInsurer" });
	});

	it("declines when two relationships link the saved root", () => {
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
		const secondPostAddressLinkRequest: RelationshipJsonRpc2request.AddLinkJsonRpc2request = {
			jsonrpc: "2.0",
			id: "__NEW__/PostAddress/3",
			method: "ADD_LINK",
			params: {
				linkDescriptor: {
					relationshipModel: "PostAddress",
					entities: [
						{ role: "businessPartner", docRef: ROOT },
						{ role: "address", docRef: ADDRESS }
					]
				}
			}
		};
		const correlation = correlateLinkRequests(
			[postAddressLinkRequest, coInsurerLinkRequest, secondPostAddressLinkRequest],
			ROOT
		);

		expect(toRelationshipServerErrors([trailingIdLessError], correlation, "en")).toEqual([]);
	});

	it("declines a new-root batch whose root is only a placeholder", () => {
		const contractPlaceholder = "#{#addDocumentOperationContractnewdocument.metadata.docRef}";
		const addContractRequest: DocumentJsonRpc2Request.AddJsonRpc2Request = {
			jsonrpc: "2.0",
			id: "addDocumentOperationContractnewdocument",
			method: "ADD_DOCUMENT",
			params: { documentModelName: "Contract-document", document: {}, locale: "en" }
		};
		const coInsurerForNewRootRequest: RelationshipJsonRpc2request.AddLinkJsonRpc2request = {
			jsonrpc: "2.0",
			id: "__NEW__/CoInsurer/1",
			method: "ADD_LINK",
			params: {
				linkDescriptor: {
					relationshipModel: "CoInsurer",
					entities: [
						{ role: "contract", docRef: contractPlaceholder },
						{ role: "businessPartner", docRef: NEW_LEGAL_ENTITY_PLACEHOLDER }
					]
				}
			}
		};
		const correlation = correlateLinkRequests(
			[addContractRequest, postAddressLinkRequest, coInsurerForNewRootRequest],
			undefined
		);

		expect(toRelationshipServerErrors([trailingIdLessError], correlation, "en")).toEqual([]);
	});
});
