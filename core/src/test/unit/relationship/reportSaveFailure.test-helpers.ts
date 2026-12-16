// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type {
	DocumentJsonRpc2Request,
	RelationshipJsonRpc2request
} from "@com.mgmtp.a12.dataservices/dataservices-access";

export function modifyDocumentRequest(id: string): DocumentJsonRpc2Request.ModifyJsonRpc2Request {
	return {
		jsonrpc: "2.0",
		id,
		method: "MODIFY_DOCUMENT",
		params: { docRef: "Doc-document/1", document: {}, locale: "en" }
	};
}

export function modifyLinkRequest(
	id: string,
	relationshipModel: string
): RelationshipJsonRpc2request.ModifyLinkJsonRpc2request {
	return {
		jsonrpc: "2.0",
		id,
		method: "MODIFY_LINK",
		params: { linkRef: { id, linkDescriptor: { relationshipModel, entities: [] } } }
	};
}

/** The server does not always echo the failing request's own id back in a link error. */
export function upperLimitError(id: string) {
	return {
		jsonrpc: "2.0" as const,
		id,
		error: {
			code: -32024,
			message: "Upper Limit Reached",
			data: {
				description: { default: "Upper limit reached.", key: "error.link_validation.description" },
				title: { default: "Upper Limit Reached", key: "error.link_validation.title" },
				details: { code: "-32024", subsystem: "GENERIC", time: "2026-09-10T07:47:10.096+0700" },
				level: "ERROR"
			}
		}
	};
}

export function uniqueConstraintViolationError(id: string) {
	return {
		jsonrpc: "2.0" as const,
		id,
		error: {
			code: -32060,
			message: "Unique Constraint Violation",
			data: {
				description: { default: "Name must be unique.", key: "error.duc.personFullNameUnique" },
				title: { default: "Unique Constraint Violation", key: "error.duc.title" },
				details: { code: "-32060", subsystem: "GENERIC", time: "2026-09-10T07:47:10.096+0700" },
				exception: null,
				level: "ERROR"
			}
		}
	};
}
