// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, test, expect } from "vitest";

import { ModelPath } from "@com.mgmtp.a12.base/base-model-api/lib/main/model/index.js";
import type { EngineStore } from "@com.mgmtp.a12.formengine/formengine-core";

import { isAttachmentStateEqual } from "../../../../internal/utils/are-state-props-equal.js";

interface TestCase {
	readonly condition: string;
	readonly oldState?: EngineStore.AttachmentState;
	readonly newState?: EngineStore.AttachmentState;
	readonly expected: boolean;
}

const testCases: TestCase[] = [
	{
		condition: "both states do not exist",
		expected: true
	},
	{
		condition: "only old state exists",
		oldState: {
			unassigned: ["a1"],
			thumbnails: { a1: "url1" },
			loading: ModelPath.fromString("/g1/f1")
		},
		expected: false
	},
	{
		condition: "only new state exists",
		newState: {
			unassigned: ["a1"],
			thumbnails: { a1: "url1" },
			loading: ModelPath.fromString("/g1/f1")
		},
		expected: false
	},
	{
		condition: "loading state is different",
		oldState: { loading: ModelPath.fromString("/g1/f1") },
		newState: { loading: ModelPath.fromString("/g2/f2") },
		expected: false
	},
	{
		condition: "unassigned ids are different",
		oldState: { unassigned: ["a1", "a2"] },
		newState: { unassigned: ["a3", "a4"] },
		expected: false
	},
	{
		condition: "thumbnails are different",
		oldState: { thumbnails: { a1: "url1" } },
		newState: { thumbnails: { a2: "url2" } },
		expected: false
	},
	{
		condition: "all properties are equal (compared by their values)",
		oldState: {
			loading: ModelPath.fromString("/g1/f1"),
			unassigned: ["a1", "a2"],
			thumbnails: { a1: "url1", a2: "url2" }
		},
		newState: {
			loading: ModelPath.fromString("/g1/f1"),
			unassigned: ["a1", "a2"],
			thumbnails: { a1: "url1", a2: "url2" }
		},
		expected: true
	}
];

describe("com.mgmtp.a12.client.lib.extensions.crud.internal", () => {
	describe("isAttachmentStateEqual", () => {
		testCases.forEach(({ condition, oldState, newState, expected }) => {
			test(`returns ${expected} when ${condition}`, () => {
				const actual = isAttachmentStateEqual(oldState, newState);
				expect(actual).equals(expected);
			});
		});
	});
});
