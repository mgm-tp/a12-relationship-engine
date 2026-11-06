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

import { it, expect, describe } from "vitest";

import { nextDraftingLinkId, nextDraftingDocRef, resetDraftingIdCountersForTests } from "./linkIdAndDocRef.js";

describe("com.mgmtp.a12.relationshipengine-core.store.utils.linkIdAndDocRef", () => {
	describe("nextDraftingLinkId", () => {
		it("produces the `__NEW__/<relationshipModel>/<n>` shape", () => {
			resetDraftingIdCountersForTests();

			expect(nextDraftingLinkId("SomeRelationship")).toBe("__NEW__/SomeRelationship/1");
		});

		it("increments monotonically across repeated calls with no repeats or gaps", () => {
			resetDraftingIdCountersForTests();

			expect(nextDraftingLinkId("Rel")).toBe("__NEW__/Rel/1");
			expect(nextDraftingLinkId("Rel")).toBe("__NEW__/Rel/2");
			expect(nextDraftingLinkId("Rel")).toBe("__NEW__/Rel/3");
		});
	});

	describe("nextDraftingDocRef", () => {
		it("produces the `<base>_NEW_<n>` shape", () => {
			resetDraftingIdCountersForTests();

			expect(nextDraftingDocRef("SomeModel")).toBe("SomeModel_NEW_1");
		});

		it("increments monotonically across repeated calls with no repeats or gaps", () => {
			resetDraftingIdCountersForTests();

			expect(nextDraftingDocRef("Model")).toBe("Model_NEW_1");
			expect(nextDraftingDocRef("Model")).toBe("Model_NEW_2");
			expect(nextDraftingDocRef("Model")).toBe("Model_NEW_3");
		});
	});

	describe("resetDraftingIdCountersForTests", () => {
		it("resets both counters back to their starting value of 1", () => {
			resetDraftingIdCountersForTests();
			nextDraftingLinkId("Rel");
			nextDraftingLinkId("Rel");
			nextDraftingDocRef("Model");
			nextDraftingDocRef("Model");

			resetDraftingIdCountersForTests();

			expect(nextDraftingLinkId("Rel")).toBe("__NEW__/Rel/1");
			expect(nextDraftingDocRef("Model")).toBe("Model_NEW_1");
		});
	});
});
