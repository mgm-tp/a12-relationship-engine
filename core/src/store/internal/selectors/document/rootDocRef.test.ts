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
