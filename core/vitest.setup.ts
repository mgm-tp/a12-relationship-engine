// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { vi, afterEach, beforeEach } from "vitest";

import { resetDraftingIdCountersForTests } from "./src/store/internal/utils/linkIdAndDocRef.js";

class ResizeObserverMock {
	observe = vi.fn();
	unobserve = vi.fn();
	disconnect = vi.fn();
}
class IntersectionObserverMock {
	disconnect = vi.fn();
	observe = vi.fn();
	takeRecords = vi.fn();
	unobserve = vi.fn();
}

vi.stubGlobal("ResizeObserver", ResizeObserverMock);
vi.stubGlobal("IntersectionObserver", IntersectionObserverMock);
beforeEach(() => {
	// Mirrors the afterEach reset below: covers counters incremented at module scope, in a
	// beforeAll, or elsewhere before the first afterEach fires under the shared `isolate: false`
	// worker pool (vitest.shared.js).
	resetDraftingIdCountersForTests();
});
afterEach(() => {
	cleanup();
	// One global reset, not per-file copies: `isolate: false` (vitest.shared.js) shares module
	// state across test files in a worker, so the drafting-id counters must be deterministically
	// reset after every test regardless of which file it ran in.
	resetDraftingIdCountersForTests();
});
