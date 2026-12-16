// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */

import { Activity } from "@com.mgmtp.a12.client/client-core";
import { JsonRpc2Response } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { Relationship as RelationshipClientApi } from "../../../relationship.js";

/** @internal */
export function toActivityError(error: unknown): unknown {
	if (Activity.Error.isInstance(error)) {
		return error;
	}

	if (isJsonRpc2ResponseArray(error)) {
		return {
			errorCode: "RELATIONSHIP_SERVER_ERROR",
			errors: error
		} as RelationshipClientApi.Error.ServerError;
	}

	const message = toUnexpectedErrorMessage(error);

	return {
		errorCode: "RELATIONSHIP_UNEXPECTED_ERROR",
		...(message === undefined ? {} : { message })
	} as RelationshipClientApi.Error.UnexpectedError;
}

function isJsonRpc2ResponseArray(value: unknown): value is JsonRpc2Response[] {
	return Array.isArray(value) && value.every(JsonRpc2Response.isInstance);
}

function toUnexpectedErrorMessage(cause: unknown): string | undefined {
	if (cause instanceof Error) {
		return cause.message;
	}

	if (typeof cause === "string" && cause.length > 0) {
		return cause;
	}

	return undefined;
}
