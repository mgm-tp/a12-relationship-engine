// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { vi, afterEach } from "vitest";

// Constructor mocks: an arrow implementation cannot be called with `new`.
const ResizeObserverMock = vi.fn(function (this: Record<string, unknown>) {
	this.observe = vi.fn();
	this.unobserve = vi.fn();
	this.disconnect = vi.fn();
});
const IntersectionObserverMock = vi.fn(function (this: Record<string, unknown>) {
	this.disconnect = vi.fn();
	this.observe = vi.fn();
	this.takeRecords = vi.fn();
	this.unobserve = vi.fn();
});

vi.stubGlobal("ResizeObserver", ResizeObserverMock);
vi.stubGlobal("IntersectionObserver", IntersectionObserverMock);
afterEach(() => {
	cleanup();
});
