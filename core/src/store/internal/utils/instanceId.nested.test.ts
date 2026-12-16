// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, expect, it } from "vitest";

import {
	parseInstanceId,
	isInstanceId,
	serializeInstanceId,
	serializeNestedInstanceId,
	isNestedInstanceId
} from "./instanceId.js";

describe("serializeNestedInstanceId", () => {
	it("derives an id distinct from the parent", () => {
		const parentInstanceId = serializeInstanceId("PersonContracts", "TableList");
		const nestedInstanceId = serializeNestedInstanceId(parentInstanceId);

		expect(nestedInstanceId).not.toBe(parentInstanceId);
		expect(nestedInstanceId).toBe("PersonContracts__TableListEditModal");
	});

	it("round-trips through parseInstanceId and reports as a valid instance id", () => {
		const parentInstanceId = serializeInstanceId("PersonContracts", "TableList");
		const nestedInstanceId = serializeNestedInstanceId(parentInstanceId);

		expect(parseInstanceId(nestedInstanceId)).toEqual({
			uiModelName: "PersonContracts",
			componentName: "TableListEditModal"
		});
		expect(isInstanceId(nestedInstanceId)).toBe(true);
	});

	it("throws on an unparseable parent instance id", () => {
		expect(() => serializeNestedInstanceId("noDelimiter")).toThrow(
			"parentInstanceId is not a valid instance id: noDelimiter"
		);
	});

	it("throws when the parent instance id contains an extra delimiter", () => {
		expect(() => serializeNestedInstanceId("Person__Table__List")).toThrow(
			"parentInstanceId is not a valid instance id: Person__Table__List"
		);
	});

	it("preserves the parent's uiModelName segment (relied on by groupPath.ts and formModelLookup.ts)", () => {
		const parentInstanceId = serializeInstanceId("PersonContracts", "TableList");
		const nestedInstanceId = serializeNestedInstanceId(parentInstanceId);

		expect(parseInstanceId(nestedInstanceId)?.uiModelName).toBe(parseInstanceId(parentInstanceId)?.uiModelName);
	});
});

describe("isNestedInstanceId", () => {
	it("is true for a nested edit-dialog instance id", () => {
		expect(isNestedInstanceId("Model__TableListEditModal")).toBe(true);
	});

	it("is false for a host instance id", () => {
		expect(isNestedInstanceId("Model__TableList")).toBe(false);
	});

	it("is false for a malformed id with no delimiter", () => {
		expect(isNestedInstanceId("NotAnInstanceId")).toBe(false);
	});

	it("is false for a malformed id with an extra delimiter", () => {
		expect(isNestedInstanceId("a__b__c")).toBe(false);
	});

	it("is false when the suffix is contained but not at the end of the component name", () => {
		expect(isNestedInstanceId("Model__EditModalThing")).toBe(false);
	});
});
