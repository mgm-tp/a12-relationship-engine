// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import {
	JsonRpc2Response,
	type JsonRpc2UniqueConstraintErrorResponse
} from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { Localizable } from "@com.mgmtp.a12.utils/utils-localization";

/** Mirrors formengine-core's internal `UniqueConstraintError`, which is unreachable through that package's `exports` map. @internal */
export interface UniqueConstraintViolationError extends Activity.Error.Base {
	readonly errorCode: "UNIQUE_CONSTRAINT_VIOLATION";
	readonly messages: Localizable[];
}

/** @internal */
export function toUniqueConstraintError(error: unknown, language: string): UniqueConstraintViolationError | undefined {
	const responses = Array.isArray(error) ? error : [error];
	const matches = responses.filter(JsonRpc2Response.uniqueConstraintViolationError.isInstance);

	if (matches.length === 0) {
		return undefined;
	}

	return {
		errorCode: "UNIQUE_CONSTRAINT_VIOLATION",
		messages: matches.map((match) => toLocalizable(match, language))
	};
}

/** @internal */
export function isUniqueConstraintViolation(error: unknown): error is UniqueConstraintViolationError {
	if (typeof error !== "object" || error === null) {
		return false;
	}

	const { errorCode, messages } = error as Partial<UniqueConstraintViolationError>;

	return errorCode === "UNIQUE_CONSTRAINT_VIOLATION" && Array.isArray(messages);
}

function toLocalizable(response: JsonRpc2UniqueConstraintErrorResponse, language: string): Localizable {
	return {
		key: response.error.data.description.key,
		defaults: { [language]: response.error.data.description.default }
	};
}
