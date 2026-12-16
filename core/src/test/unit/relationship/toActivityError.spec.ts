// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, it, expect } from "vitest";

import type { Activity } from "@com.mgmtp.a12.client/client-core";

import { toActivityError } from "../../../internal/relationship/platform/relationshipDataProvider/server/toActivityError.js";

function serverErrorResponse(id: string) {
	return {
		jsonrpc: "2.0" as const,
		id,
		error: {
			code: -32024,
			message: "Upper Limit Reached",
			data: {
				description: {
					default: "Upper limit reached for role [contract] in relationship model [ContractClaim].",
					key: "error.link_validation.description"
				},
				title: { default: "Upper Limit Reached", key: "error.link_validation.title" },
				details: { code: "-32024", subsystem: "GENERIC", time: "2026-09-10T07:47:10.096+0700" },
				exception: null,
				level: "ERROR"
			}
		}
	};
}

describe("toActivityError", () => {
	it("wraps a JsonRpc2Response[] into RELATIONSHIP_SERVER_ERROR", () => {
		const responses = [serverErrorResponse("doc-1")];

		expect(toActivityError(responses)).toEqual({
			errorCode: "RELATIONSHIP_SERVER_ERROR",
			errors: responses
		});
	});

	it("passes an existing Activity.Error through untouched", () => {
		const activityError: Activity.Error = { errorCode: "INTERNAL_CLIENT_ERROR", message: "boom" };

		expect(toActivityError(activityError)).toBe(activityError);
	});

	it("wraps a plain Error into RELATIONSHIP_UNEXPECTED_ERROR with the cause's message", () => {
		const error = new Error("network down");

		expect(toActivityError(error)).toEqual({
			errorCode: "RELATIONSHIP_UNEXPECTED_ERROR",
			message: "network down"
		});
	});

	it("wraps a single (un-arrayed) JsonRpc2Response into RELATIONSHIP_UNEXPECTED_ERROR", () => {
		const response = serverErrorResponse("doc-1");

		expect(toActivityError(response)).toEqual({ errorCode: "RELATIONSHIP_UNEXPECTED_ERROR" });
	});

	it("wraps undefined and null into RELATIONSHIP_UNEXPECTED_ERROR with no message", () => {
		expect(toActivityError(undefined)).toEqual({ errorCode: "RELATIONSHIP_UNEXPECTED_ERROR" });
		expect(toActivityError(null)).toEqual({ errorCode: "RELATIONSHIP_UNEXPECTED_ERROR" });
	});
});
