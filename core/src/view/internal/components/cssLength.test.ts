// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { it, expect, describe } from "vitest";

import { normalizeCssLength } from "./cssLength.js";

describe("normalizeCssLength", () => {
	it("appends px to a unitless integer", () => {
		expect(normalizeCssLength("600")).toBe("600px");
	});

	it("appends px to a unitless decimal", () => {
		expect(normalizeCssLength("12.5")).toBe("12.5px");
	});

	it("trims surrounding whitespace before appending px", () => {
		expect(normalizeCssLength("  600  ")).toBe("600px");
	});

	it("leaves percentage values unchanged", () => {
		expect(normalizeCssLength("50%")).toBe("50%");
	});

	it("leaves viewport units unchanged", () => {
		expect(normalizeCssLength("60vh")).toBe("60vh");
	});

	it("leaves pixel values unchanged", () => {
		expect(normalizeCssLength("200px")).toBe("200px");
	});

	it("leaves keywords unchanged", () => {
		expect(normalizeCssLength("auto")).toBe("auto");
	});
});
