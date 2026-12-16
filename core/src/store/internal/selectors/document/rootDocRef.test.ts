// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// Covers: DocumentSelectors.rootDocRef

import { test, expect, describe } from "vitest";

import { rootDocRef } from "./rootDocRef.js";

const ACTIVITY_ID = "test-activity";

function stateWithActivity(descriptor: object | undefined): object {
	return descriptor ? { activities: { [ACTIVITY_ID]: { id: ACTIVITY_ID, descriptor } } } : { activities: {} };
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.document.rootDocRef", () => {
	test("returns the root document reference when present", () => {
		const state = stateWithActivity({ type: "selected", feature: "relationship", instance: "root-doc-1" });

		expect(rootDocRef(ACTIVITY_ID)(state)).toBe("root-doc-1");
	});

	test("returns undefined when the descriptor has no instance", () => {
		const state = stateWithActivity({ type: "selected", feature: "relationship" });

		expect(rootDocRef(ACTIVITY_ID)(state)).toBeUndefined();
	});

	test("resolves the instance from a non-relationship-engine activity descriptor", () => {
		const state = stateWithActivity({ type: "selected", feature: "overview", instance: "other-feature-doc" });

		expect(rootDocRef(ACTIVITY_ID)(state)).toBe("other-feature-doc");
	});

	test("returns undefined when the activity does not exist", () => {
		const state = stateWithActivity(undefined);

		expect(rootDocRef(ACTIVITY_ID)(state)).toBeUndefined();
	});
});
