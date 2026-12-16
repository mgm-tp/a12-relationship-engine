// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { resolveDropdownItemLabel } from "./resolveDropdownItemLabel.js";

function createRepeatableGroupDocumentModel(): DocumentModel {
	return {
		header: {
			id: "MOCK_MODEL",
			modelType: "document",
			modelVersion: "26.0.0",
			locales: [{ code: "de" }]
		},
		content: {
			modelInfo: {},
			modelConfig: { timeZone: "UTC" },
			modelRoot: {
				type: "Group",
				id: "RootGroup",
				name: "RootGroup",
				repeatability: 1,
				elements: [
					{
						id: "Contacts",
						type: "Group",
						name: "contacts",
						repeatability: 2,
						elements: [
							{
								id: "Name",
								type: "Field",
								name: "name",
								fieldType: { type: "StringType" }
							}
						]
					}
				]
			},
			documentUniquenessCriteria: []
		}
	};
}

describe("resolveDropdownItemLabel", () => {
	test("returns empty string when no model path is given", () => {
		expect(resolveDropdownItemLabel({ name: "Acme Corp" }, undefined)).toBe("");
	});

	test("returns the string field value at the resolved path", () => {
		expect(resolveDropdownItemLabel({ name: "Acme Corp" }, "/name")).toBe("Acme Corp");
	});

	test("resolves a nested field path", () => {
		expect(resolveDropdownItemLabel({ contact: { name: "Jane Doe" } }, "/contact/name")).toBe("Jane Doe");
	});

	test("stringifies a non-string field value", () => {
		expect(resolveDropdownItemLabel({ code: 42 }, "/code")).toBe("42");
	});

	test("falls back to String(undefined) when the field is missing", () => {
		expect(resolveDropdownItemLabel({}, "/missingField")).toBe("undefined");
	});

	test("falls back to String(null) when the field value is null", () => {
		expect(resolveDropdownItemLabel({ name: null }, "/name")).toBe("null");
	});

	test("without a document model, a repeatable-group field path resolves to undefined (available-items behavior)", () => {
		const document = { contacts: [{ name: "Jane Doe" }] };

		expect(resolveDropdownItemLabel(document, "/contacts/name")).toBe("undefined");
	});

	test("with a document model, a repeatable-group field path resolves the array element (selected-item behavior)", () => {
		const document = { contacts: [{ name: "Jane Doe" }] };
		const documentModel = createRepeatableGroupDocumentModel();

		expect(resolveDropdownItemLabel(document, "/contacts/name", documentModel)).toBe("Jane Doe");
	});
});
