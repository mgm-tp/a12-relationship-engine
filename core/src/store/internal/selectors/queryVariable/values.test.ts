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

import { vi, test, expect, describe, afterEach } from "vitest";

import { values } from "./values.js";
import {
	ACTIVITY_ID,
	DOCUMENT_MODEL_NAME,
	DOC_REF,
	HOLDER_DESCRIPTOR,
	stateWith,
	stateWithDivergentDocumentModelId
} from "./values.test-helpers.js";

const TYPE_KEY = `${DOCUMENT_MODEL_NAME}/Properties/type`;

function resolvedValues(state: object) {
	return values(ACTIVITY_ID, HOLDER_DESCRIPTOR)(state);
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.queryVariable.values", () => {
	afterEach(() => vi.restoreAllMocks());

	test("reports a referenced scalar field under its placeholder key", () => {
		expect(resolvedValues(stateWith({ Properties: { type: "footwear" } }))[TYPE_KEY]).toBe("footwear");
	});

	test("omits a field the holder's queries do not reference", () => {
		const resolved = resolvedValues(stateWith({ Properties: { type: "footwear", name: "Runner" } }));

		expect(resolved).not.toHaveProperty(`${DOCUMENT_MODEL_NAME}/Properties/name`);
	});

	test("reports the document's own reference when a query names it", () => {
		const docRefPlaceholder = `\${${DOCUMENT_MODEL_NAME}, [/__meta/docRef]}`;
		const state = stateWith({ Properties: { type: "footwear" } }, docRefPlaceholder);

		expect(resolvedValues(state)[`${DOCUMENT_MODEL_NAME}/__meta/docRef`]).toBe(DOC_REF);
	});

	test("omits a referenced field that holds no value", () => {
		expect(resolvedValues(stateWith({ Properties: { type: "" } }))).not.toHaveProperty(TYPE_KEY);
	});

	test("reports nothing while the document is not loaded", () => {
		expect(resolvedValues(stateWith(undefined))).toEqual({});
	});

	test("reports nothing without a data holder", () => {
		expect(values(ACTIVITY_ID, undefined)(stateWith({ Properties: { type: "footwear" } }))).toEqual({});
	});

	test("returns the same reference for an unchanged document", () => {
		const state = stateWith({ Properties: { type: "footwear" } });

		expect(resolvedValues(state)).toBe(resolvedValues(state));
	});

	test("reports the new value once the document changes", () => {
		const before = resolvedValues(stateWith({ Properties: { type: "footwear" } }));
		const after = resolvedValues(stateWith({ Properties: { type: "apparel" } }));

		expect(before[TYPE_KEY]).toBe("footwear");
		expect(after[TYPE_KEY]).toBe("apparel");
	});

	test("keys by the ModelMap-registered name even when it differs from the model's own header.id", () => {
		const state = stateWithDivergentDocumentModelId({ Properties: { type: "footwear" } });

		expect(resolvedValues(state)[TYPE_KEY]).toBe("footwear");
	});
});
