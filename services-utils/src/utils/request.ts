// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import Chance from "chance";

import type {
	Relationship,
	JsonRpc2Request,
	JsonRpc2Response,
	DocumentJsonRpc2Request,
	RelationshipJsonRpc2request
} from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { BaseUrlOption } from "./common.js";

export async function rpcRequest(options: BaseUrlOption, requests: JsonRpc2Request[]): Promise<JsonRpc2Response[]> {
	const res = await fetch(`${options.baseUrl}/api/v2/rpc`, {
		method: "POST",
		body: JSON.stringify(requests),
		headers: { "Content-Type": "application/json", "Accept-Language": "en" }
	});

	if (res.status > 400) {
		throw new Error(`Cannot call the JSON RPC request. Error: ${res.status} - ${res.statusText}`);
	}

	return res.json();
}

type Document = Record<string, object>;

export function addRequest(
	documentModelName: string,
	document: Document,
	suffix: number
): DocumentJsonRpc2Request.AddJsonRpc2Request {
	return {
		jsonrpc: "2.0",
		id: `Add${documentModelName}${suffix}`,
		method: "ADD_DOCUMENT",
		params: { document, documentModelName, locale: "en_US" }
	};
}

export function linkEntities(
	suffix: string,
	relationshipModel: string,
	entities: Relationship.LinkEntitySpec[],
	linkDocument?: { [key: string]: object },
	position?: Relationship.LinkPosition
): RelationshipJsonRpc2request.AddLinkJsonRpc2request {
	return {
		jsonrpc: "2.0",
		id: `${relationshipModel}-${suffix}`,
		method: "ADD_LINK",
		params: { linkDescriptor: { entities, relationshipModel, position }, linkDocument }
	};
}

export function createRequests(
	size: number,
	documentName: string,
	documentGenerator: (chance: Chance.Chance) => Document
) {
	return Array.from({ length: size }, (_, index) => {
		return addRequest(documentName, documentGenerator(new Chance(index)), index);
	});
}
