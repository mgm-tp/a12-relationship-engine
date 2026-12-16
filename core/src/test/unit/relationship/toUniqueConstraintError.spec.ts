// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, it, expect } from "vitest";

import type { Activity } from "@com.mgmtp.a12.client/client-core";

import {
	isUniqueConstraintViolation,
	toUniqueConstraintError
} from "../../../internal/relationship/platform/relationshipDataProvider/server/toUniqueConstraintError.js";

const LANGUAGE = "de";

function uniqueConstraintResponse(id: string, key: string, defaultText: string) {
	return {
		jsonrpc: "2.0" as const,
		id,
		error: {
			code: -32060,
			message: "Unique Constraint Violation",
			data: {
				description: { default: defaultText, key },
				title: { default: "Unique Constraint Violation", key: "error.duc.title" },
				details: { code: "-32060", subsystem: "GENERIC", time: "2026-09-10T07:47:10.096+0700" },
				exception: null,
				level: "ERROR"
			}
		}
	};
}

function linkValidationResponse(id: string) {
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

describe("toUniqueConstraintError (legacy)", () => {
	it("returns the DUC shape for a single matching response", () => {
		const response = uniqueConstraintResponse("doc-1", "error.duc.personFullNameUnique", "Name must be unique.");

		const result = toUniqueConstraintError([response], LANGUAGE);

		expect(result?.messages).toEqual([
			{ key: "error.duc.personFullNameUnique", defaults: { [LANGUAGE]: "Name must be unique." } }
		]);
	});

	it("still returns the DUC shape when mixed with a -32024 link-validation entry", () => {
		const response = uniqueConstraintResponse("doc-1", "error.duc.personFullNameUnique", "Name must be unique.");

		const result = toUniqueConstraintError([linkValidationResponse("link-1"), response], LANGUAGE);

		expect(result?.messages).toEqual([
			{ key: "error.duc.personFullNameUnique", defaults: { [LANGUAGE]: "Name must be unique." } }
		]);
	});

	it("collects every DUC entry into messages", () => {
		const first = uniqueConstraintResponse("doc-1", "error.duc.first", "First conflict.");
		const second = uniqueConstraintResponse("doc-2", "error.duc.second", "Second conflict.");

		const result = toUniqueConstraintError([first, second], LANGUAGE);

		expect(result?.messages).toEqual([
			{ key: "error.duc.first", defaults: { [LANGUAGE]: "First conflict." } },
			{ key: "error.duc.second", defaults: { [LANGUAGE]: "Second conflict." } }
		]);
	});

	it("returns undefined for an array with no DUC entry", () => {
		expect(toUniqueConstraintError([linkValidationResponse("link-1")], LANGUAGE)).toBeUndefined();
	});

	it("returns undefined for non-array, undefined and already-Activity.Error input", () => {
		expect(toUniqueConstraintError(undefined, LANGUAGE)).toBeUndefined();
		expect(toUniqueConstraintError(new Error("not an array"), LANGUAGE)).toBeUndefined();

		const activityError: Activity.Error = { errorCode: "VALIDATION_ERROR", validationMessages: {} };
		expect(toUniqueConstraintError(activityError, LANGUAGE)).toBeUndefined();
	});

	it("returns the DUC shape for a single bare (non-array) response — a single-request save's rejection shape", () => {
		const response = uniqueConstraintResponse("doc-1", "error.duc.personFullNameUnique", "Name must be unique.");

		const result = toUniqueConstraintError(response, LANGUAGE);

		expect(result?.messages).toEqual([
			{ key: "error.duc.personFullNameUnique", defaults: { [LANGUAGE]: "Name must be unique." } }
		]);
	});
});

describe("isUniqueConstraintViolation (legacy)", () => {
	it("recognizes the DUC shape toUniqueConstraintError produces", () => {
		const response = uniqueConstraintResponse("doc-1", "error.duc.personFullNameUnique", "Name must be unique.");

		expect(isUniqueConstraintViolation(toUniqueConstraintError([response], LANGUAGE))).toBe(true);
	});

	it("rejects null, non-objects and objects missing the expected shape", () => {
		expect(isUniqueConstraintViolation(null)).toBe(false);
		expect(isUniqueConstraintViolation("UNIQUE_CONSTRAINT_VIOLATION")).toBe(false);
		expect(isUniqueConstraintViolation({ errorCode: "UNIQUE_CONSTRAINT_VIOLATION" })).toBe(false);
		expect(isUniqueConstraintViolation({ errorCode: "VALIDATION_ERROR", messages: [] })).toBe(false);
	});
});
