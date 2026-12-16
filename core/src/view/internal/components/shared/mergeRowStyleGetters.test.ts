// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import type { RowStyles } from "@com.mgmtp.a12.widgets/widgets-core";

import { mergeRowStyleGetters } from "./mergeRowStyleGetters.js";

const PARAMS = { row: { id: "doc" }, rowIndex: 0 };

function merge(internal: RowStyles, consumer: RowStyles): RowStyles {
	return mergeRowStyleGetters<{ id: string }>(
		() => internal,
		() => consumer
	)(PARAMS);
}

describe("com.mgmtp.a12.relationshipengine-core.view.internal.components.shared.mergeRowStyleGetters", () => {
	test("internal interactive and title win over the consumer's", () => {
		const merged = merge({ interactive: false, title: "Removed" }, { interactive: true, title: "Custom" });

		expect(merged.interactive).toBe(false);
		expect(merged.title).toBe("Removed");
	});

	test("consumer interactive and title apply where the internal styling sets none", () => {
		const merged = merge({}, { interactive: true, title: "Custom" });

		expect(merged.interactive).toBe(true);
		expect(merged.title).toBe("Custom");
	});

	test("a style neither side sets stays absent, so Overview Engine's own default applies", () => {
		const merged = merge({ selected: true }, { className: "custom" });

		expect(merged).toStrictEqual({ selected: true, className: "custom" });
		expect({ interactive: false, ...merged }.interactive).toBe(false);
	});

	test("class names of both are kept", () => {
		expect(merge({ className: "internal" }, { className: "consumer" }).className).toBe("consumer internal");
		expect(merge({ className: "internal" }, {}).className).toBe("internal");
		expect(merge({}, {}).className).toBeUndefined();
	});
});
