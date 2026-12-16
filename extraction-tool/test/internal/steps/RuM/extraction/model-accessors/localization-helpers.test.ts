// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { it, expect, describe } from "vitest";

import { isValidLocalizedModelText } from "../../../../../../src/internal/steps/RuM/extraction/model-accessors/localization-helpers.js";

describe("isValidLocalizedModelText", () => {
	it("should return true for localized text arrays", () => {
		expect(isValidLocalizedModelText([{ locale: "de", text: "Beispiel" }])).toBe(true);
	});

	it("should return false for non-array values", () => {
		expect(isValidLocalizedModelText(undefined)).toBe(false);
		expect(isValidLocalizedModelText("bad")).toBe(false);
	});

	it("should return false for entries without string locale/text", () => {
		expect(isValidLocalizedModelText([{ locale: "de", text: 1 }])).toBe(false);
		expect(isValidLocalizedModelText([{ locale: 1, text: "Example" }])).toBe(false);
		expect(isValidLocalizedModelText([null])).toBe(false);
	});
});
