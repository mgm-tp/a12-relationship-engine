// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import { toServerErrors } from "../../../../internal/components/error-panel.js";
import { createJsonRpc2ResponseError } from "../../../mocks/errors/server-exceptions.js";

describe("toServerErrors", () => {
	test("unwraps a single response, as rejected by Dispatcher.rpcSettled", () => {
		const error = createJsonRpc2ResponseError("ERROR");

		expect(toServerErrors(error)).toStrictEqual([error]);
	});

	test("keeps an array of responses, as thrown by Dispatcher.rpc", () => {
		const first = createJsonRpc2ResponseError("ERROR", "error1");
		const second = createJsonRpc2ResponseError("ERROR", "error2");

		expect(toServerErrors([first, second])).toStrictEqual([first, second]);
	});

	test("drops entries that are no json-rpc error responses", () => {
		const error = createJsonRpc2ResponseError("ERROR");

		expect(toServerErrors([error, { some: "other error" }])).toStrictEqual([error]);
	});

	const nonErrorContents = [
		{ condition: "an unrelated object", content: { some: "other error" } },
		{ condition: "an empty array", content: [] },
		{ condition: "a plain error", content: new Error("boom") },
		{ condition: "undefined", content: undefined }
	];

	test.each(nonErrorContents)("returns no errors for $condition", ({ content }) => {
		expect(toServerErrors(content)).toStrictEqual([]);
	});
});
