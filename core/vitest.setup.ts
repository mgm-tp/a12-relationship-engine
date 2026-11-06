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
