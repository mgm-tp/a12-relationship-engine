// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, it, expect } from "vitest";

import type { RelationshipJsonRpc2request } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { correlateLinkRequests, toRelationshipServerErrors } from "./toRelationshipServerErrors.js";

/**
 * Trimmed from a live server response capture for the nested CoInsurer save scenario (composable route)
 * — the batch's two ADD_LINK requests plus the orphan `id: null` error entry.
 */
const postAddressLinkRequest: RelationshipJsonRpc2request.AddLinkJsonRpc2request = {
	jsonrpc: "2.0",
	id: "__NEW__/PostAddress/2",
	method: "ADD_LINK",
	params: {
		linkDescriptor: {
			relationshipModel: "PostAddress",
			entities: [
				{ role: "businessPartner", docRef: "NaturalPerson-document/1" },
				{ role: "address", docRef: "Address-document/c38abef2-863f-4f62-8b99-4dba03937a3a" }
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
				{ role: "contract", docRef: "Contract-document/1" },
				{ role: "businessPartner", docRef: "NaturalPerson-document/1" }
			]
		}
	}
};

const upperLimitErrorEntry = {
	jsonrpc: "2.0" as const,
	id: null,
	error: {
		code: -32024,
		message: "Upper Limit Reached",
		data: {
			description: {
				default:
					"Upper limit reached for role [businessPartner] in relationship model [PostAddress]. Document [Address-document/c38abef2-863f-4f62-8b99-4dba03937a3a] already has [2] links; maximum is [1]",
				key: "error.link_validation.description"
			},
			title: { default: "Upper Limit Reached", key: "error.link_validation.title" },
			details: { code: "-32024", subsystem: "GENERIC", time: "2026-09-16T18:29:15.817+0700" },
			level: "ERROR"
		}
	}
};

describe("toRelationshipServerErrors - PostAddress nested regression fixture", () => {
	it("declines an id-less error when the batch names two relationships (PostAddress, CoInsurer)", () => {
		const correlation = correlateLinkRequests([postAddressLinkRequest, coInsurerLinkRequest], undefined);

		expect(toRelationshipServerErrors([upperLimitErrorEntry], correlation, "en")).toEqual([]);
	});

	it("attributes the same id-less error when the batch names only PostAddress", () => {
		const correlation = correlateLinkRequests([postAddressLinkRequest], undefined);

		const [error] = toRelationshipServerErrors([upperLimitErrorEntry], correlation, "en");

		expect(error).toMatchObject({ relationshipName: "PostAddress" });
	});
});
