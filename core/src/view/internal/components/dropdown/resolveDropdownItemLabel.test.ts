/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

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
