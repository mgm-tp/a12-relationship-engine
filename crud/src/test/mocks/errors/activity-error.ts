// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import type { JsonRpc2ResponseError } from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { Relationship } from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";

export function createRelationshipServerError(
	errors: JsonRpc2ResponseError[]
): Activity.Error<Relationship.Error.ServerError> {
	return {
		errorCode: "RELATIONSHIP_SERVER_ERROR",
		errors
	};
}

export function createSavingFailedError(content: object): Activity.Error.Saving {
	return {
		errorCode: "SAVING_FAILED_ERROR",
		content
	};
}

export function createInternalClientError(message = "Mock Internal client error"): Activity.Error.InternalClient {
	return {
		errorCode: "INTERNAL_CLIENT_ERROR",
		message
	};
}

export function createUnexpectedError(message?: string): Activity.Error<Relationship.Error.UnexpectedError> {
	return {
		errorCode: "RELATIONSHIP_UNEXPECTED_ERROR",
		...(message === undefined ? {} : { message })
	};
}
