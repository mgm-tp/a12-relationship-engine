// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import { hasMoreItems } from "./useDropDownSelectionData.js";

describe("com.mgmtp.a12.relationshipengine-core.view.components.dropdown.useDropDownSelectionData.hasMoreItems", () => {
	test("offers another page while unloaded entries remain", () => {
		expect(hasMoreItems(0, 10, 18)).toBe(true);
	});

	test("stops on the last, partially filled page", () => {
		expect(hasMoreItems(1, 10, 18)).toBe(false);
	});

	test("stops on the last, exactly filled page", () => {
		expect(hasMoreItems(1, 10, 20)).toBe(false);
	});

	test("stops once the page number has moved past the last page", () => {
		expect(hasMoreItems(2, 10, 18)).toBe(false);
	});

	test("offers no page when the result fits on the first one", () => {
		expect(hasMoreItems(0, 50, 50)).toBe(false);
	});

	test("offers no page for an empty result", () => {
		expect(hasMoreItems(0, 10, 0)).toBe(false);
	});

	test("offers no page when the query model declares no page size", () => {
		expect(hasMoreItems(0, 0, 18)).toBe(false);
	});
});
