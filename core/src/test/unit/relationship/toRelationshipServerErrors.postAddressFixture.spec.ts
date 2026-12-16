// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, it, expect } from "vitest";

import type { RelationshipJsonRpc2request } from "@com.mgmtp.a12.dataservices/dataservices-access";

import {
	correlateLinkRequests,
	toRelationshipServerErrors
} from "../../../internal/relationship/platform/relationshipDataProvider/server/toRelationshipServerErrors.js";

/**
 * Trimmed from a live server response capture for the nested CoInsurer save scenario (legacy route)
 * — the batch's two ADD_LINK requests plus the orphan `id: null` error entry.
 */
const coInsurerLinkRequest: RelationshipJsonRpc2request.AddLinkJsonRpc2request = {
	jsonrpc: "2.0",
	id: "CoInsurer_NEW_1",
	method: "ADD_LINK",
	params: {
		linkDescriptor: {
			relationshipModel: "CoInsurer",
			entities: [
				{ docRef: "Contract-document/1", role: "contract" },
				{ docRef: "NaturalPerson-document/1", role: "businessPartner" }
			]
		}
	}
};

const postAddressLinkRequest: RelationshipJsonRpc2request.AddLinkJsonRpc2request = {
	jsonrpc: "2.0",
	id: "PostAddress_NEW_3",
	method: "ADD_LINK",
	params: {
		linkDescriptor: {
			relationshipModel: "PostAddress",
			entities: [
				{ role: "businessPartner", docRef: "NaturalPerson-document/1" },
				{ role: "address", docRef: "Address-document/9810a1dc-1190-4c60-8330-e86354c49f5c" }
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
					"Upper limit reached for role [businessPartner] in relationship model [PostAddress]. Document [Address-document/9810a1dc-1190-4c60-8330-e86354c49f5c] already has [2] links; maximum is [1]",
				key: "error.link_validation.description"
			},
			title: { default: "Upper Limit Reached", key: "error.link_validation.title" },
			details: { code: "-32024", subsystem: "GENERIC", time: "2026-09-16T18:51:20.340+0700" },
			level: "ERROR"
		}
	}
};

describe("toRelationshipServerErrors (legacy) - PostAddress nested regression fixture", () => {
	it("declines an id-less error when the batch names two relationships (CoInsurer, PostAddress)", () => {
		const correlation = correlateLinkRequests([coInsurerLinkRequest, postAddressLinkRequest], undefined);

		expect(toRelationshipServerErrors([upperLimitErrorEntry], correlation, "en")).toEqual([]);
	});

	it("attributes the same id-less error when the batch names only PostAddress", () => {
		const correlation = correlateLinkRequests([postAddressLinkRequest], undefined);

		const [error] = toRelationshipServerErrors([upperLimitErrorEntry], correlation, "en");

		expect(error).toMatchObject({ relationshipName: "PostAddress" });
	});
});
