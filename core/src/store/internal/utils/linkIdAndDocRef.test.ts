// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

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
