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

import { describe, expect, it } from "vitest";

import { ModelPath } from "@com.mgmtp.a12.base/base-model-api";
import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";
import { DocumentPath } from "@com.mgmtp.a12.formengine/formengine-core";

import { buildFormModelIndex, type FormModelIndex } from "./formModelLookup.js";
import { toClearedCustomValidationEntry, toCustomValidationEntry } from "./toCustomValidationEntry.js";

function formModelIndex(screenElements: readonly unknown[]): FormModelIndex {
	const formModel = {
		header: { id: "form", name: "form" },
		content: { screens: [{ id: "Screen1", name: "Screen1", type: "Screen", screenElements }] }
	} as unknown as FormModel;

	return buildFormModelIndex(formModel);
}

const byReference = formModelIndex([
	{ id: "dualPane1", name: "dualPane1", type: "CustomScreenElement", reference: "reFacilities" }
]);

const message = {
	uiModelId: "reFacilities",
	errorText: "Too many links selected.",
	errorTextKey: "re.error.upperBound",
	errorCode: "UPPER_BOUND_REACHED",
	language: "en"
};

describe("toCustomValidationEntry", () => {
	it("resolves the Custom Screen Element that references the UI model", () => {
		const entry = toCustomValidationEntry(byReference, message);

		expect(entry).toBeDefined();
		expect(ModelPath.toString(entry!.formModelPath)).toBe("/Screen1/dualPane1");
		expect(entry!.validationMessages[0].customFormElement).toEqual(entry!.formModelPath);
	});

	it("resolves an element that references the UI model by annotation", () => {
		const byAnnotation = formModelIndex([
			{
				id: "repeatWithPane",
				name: "repeatWithPane",
				type: "DetachedRepeat",
				annotations: [{ name: "a12-relationship-ui-model-reference", value: "reFacilities" }],
				repeatOverviewColumn: [],
				detailScreen: { id: "detail", name: "detail", type: "Screen", screenElements: [] }
			}
		]);

		const entry = toCustomValidationEntry(byAnnotation, message);

		expect(ModelPath.toString(entry!.formModelPath)).toBe("/Screen1/repeatWithPane");
	});

	it("carries the server text as the default for the returned localization key", () => {
		const entry = toCustomValidationEntry(byReference, message);
		const [localizable] = entry!.validationMessages[0].errorText;

		expect(localizable.key).toBe("re.error.upperBound");
		expect(localizable.defaults).toEqual({ en: "Too many links selected." });
	});

	it("falls back to a generic key when the server returns none", () => {
		const entry = toCustomValidationEntry(byReference, { ...message, errorTextKey: undefined });

		expect(entry!.validationMessages[0].errorText[0].key).toBe("relationshipengine.error.server");
		expect(entry!.validationMessages[0].errorKey).toBe("relationshipengine.error.server");
	});

	it("defaults to an empty data context outside a repeat row", () => {
		const entry = toCustomValidationEntry(byReference, message);

		expect(entry!.dataContext).toEqual([]);
		expect(entry!.validationMessages[0].dataContext).toEqual([]);
	});

	it("keeps the data context of an element inside a repeat row", () => {
		const dataContext = DocumentPath.fromString("/g[1]/rep[3]");
		const entry = toCustomValidationEntry(byReference, { ...message, dataContext });

		expect(entry!.dataContext).toEqual(dataContext);
		expect(entry!.validationMessages[0].dataContext).toEqual(dataContext);
	});

	it("defaults the severity to ERROR and keeps an explicit one", () => {
		expect(toCustomValidationEntry(byReference, message)!.validationMessages[0].severity).toBe("ERROR");
		expect(
			toCustomValidationEntry(byReference, { ...message, severity: "WARNING" })!.validationMessages[0].severity
		).toBe("WARNING");
	});

	it("returns undefined when no element references the UI model", () => {
		expect(toCustomValidationEntry(byReference, { ...message, uiModelId: "reUnknown" })).toBeUndefined();
	});
});

describe("toClearedCustomValidationEntry", () => {
	it("produces an empty message list, which removes the entry", () => {
		const entry = toClearedCustomValidationEntry(byReference, "reFacilities");

		expect(ModelPath.toString(entry!.formModelPath)).toBe("/Screen1/dualPane1");
		expect(entry!.validationMessages).toEqual([]);
	});

	it("clears only the addressed repeat row", () => {
		const dataContext = DocumentPath.fromString("/g[1]/rep[3]");
		const entry = toClearedCustomValidationEntry(byReference, "reFacilities", dataContext);

		expect(entry!.dataContext).toEqual(dataContext);
	});

	it("returns undefined for an unknown UI model", () => {
		expect(toClearedCustomValidationEntry(byReference, "reUnknown")).toBeUndefined();
	});
});
