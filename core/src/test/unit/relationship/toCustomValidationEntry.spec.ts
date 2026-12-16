// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, expect, it } from "vitest";

import { ModelPath } from "@com.mgmtp.a12.base/base-model-api";
import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";

import {
	buildFormModelIndex,
	type FormModelIndex
} from "../../../internal/relationship/platform/relationshipDataProvider/server/formModelLookup.js";
import {
	toClearedCustomValidationEntryForElement,
	toCustomValidationEntryForElement
} from "../../../internal/relationship/platform/relationshipDataProvider/server/toCustomValidationEntry.js";
import type { RelationshipServerError } from "../../../internal/relationship/platform/relationshipDataProvider/server/toRelationshipServerErrors.js";

function formModelIndex(screenElements: readonly unknown[]): FormModelIndex {
	const formModel = {
		header: { id: "form", name: "form" },
		content: { screens: [{ id: "Screen1", name: "Screen1", type: "Screen", screenElements }] }
	} as unknown as FormModel;

	return buildFormModelIndex(formModel);
}

const index = formModelIndex([{ id: "relElement1", name: "relElement1", type: "CustomScreenElement" }]);

const message: RelationshipServerError = {
	relationshipName: "FacilityToRoom",
	errorText: "Too many links selected.",
	errorTextKey: "re.error.upperBound",
	errorCode: "UPPER_BOUND_REACHED",
	language: "en"
};

describe("toCustomValidationEntryForElement (legacy)", () => {
	it("resolves the form element addressed by id", () => {
		const entry = toCustomValidationEntryForElement(index, "relElement1", message);

		expect(entry).toBeDefined();
		expect(ModelPath.toString(entry!.formModelPath)).toBe("/Screen1/relElement1");
		expect(entry!.validationMessages[0].customFormElement).toEqual(entry!.formModelPath);
	});

	it("carries the server text as the default for the returned localization key", () => {
		const entry = toCustomValidationEntryForElement(index, "relElement1", message);
		const [localizable] = entry!.validationMessages[0].errorText;

		expect(localizable.key).toBe("re.error.upperBound");
		expect(localizable.defaults).toEqual({ en: "Too many links selected." });
	});

	it("falls back to a generic key when the server returns none", () => {
		const entry = toCustomValidationEntryForElement(index, "relElement1", { ...message, errorTextKey: undefined });

		expect(entry!.validationMessages[0].errorText[0].key).toBe("relationshipengine.error.server");
		expect(entry!.validationMessages[0].errorKey).toBe("relationshipengine.error.server");
	});

	it("defaults the severity to ERROR and keeps an explicit one", () => {
		expect(toCustomValidationEntryForElement(index, "relElement1", message)!.validationMessages[0].severity).toBe(
			"ERROR"
		);
		expect(
			toCustomValidationEntryForElement(index, "relElement1", { ...message, severity: "WARNING" })!
				.validationMessages[0].severity
		).toBe("WARNING");
	});

	it("returns undefined when no element matches the given id", () => {
		expect(toCustomValidationEntryForElement(index, "unknownElement", message)).toBeUndefined();
	});
});

describe("toClearedCustomValidationEntryForElement (legacy)", () => {
	it("produces an empty message list, which removes the entry", () => {
		const entry = toClearedCustomValidationEntryForElement(index, "relElement1");

		expect(ModelPath.toString(entry!.formModelPath)).toBe("/Screen1/relElement1");
		expect(entry!.validationMessages).toEqual([]);
	});

	it("returns undefined for an unknown element id", () => {
		expect(toClearedCustomValidationEntryForElement(index, "unknownElement")).toBeUndefined();
	});
});
