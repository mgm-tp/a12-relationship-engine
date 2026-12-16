// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { Activity } from "@com.mgmtp.a12.client/client-core";
import { JsonRpc2Response, type JsonRpc2ResponseError } from "@com.mgmtp.a12.dataservices/dataservices-access";

/** Same shape as the legacy `Relationship.Error.ServerError`, kept local to avoid a legacy import. @internal */
export interface WrappedServerError extends Activity.Error.Base {
	readonly errorCode: "RELATIONSHIP_SERVER_ERROR";
	readonly errors: JsonRpc2ResponseError[];
}

/** Same shape as the legacy `Relationship.Error.UnexpectedError`, kept local to avoid a legacy import. @internal */
export interface UnexpectedError extends Activity.Error.Base {
	readonly errorCode: "RELATIONSHIP_UNEXPECTED_ERROR";
	readonly message?: string;
}

/** @internal */
export function toActivityError(error: unknown): unknown {
	if (Activity.Error.isInstance(error)) {
		return error;
	}

	if (isJsonRpc2ResponseArray(error)) {
		return {
			errorCode: "RELATIONSHIP_SERVER_ERROR",
			errors: error
		} as WrappedServerError;
	}

	const message = toUnexpectedErrorMessage(error);

	return {
		errorCode: "RELATIONSHIP_UNEXPECTED_ERROR",
		...(message === undefined ? {} : { message })
	} as UnexpectedError;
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
