// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * This config contains the bindings, which need
 * to be executed once for all tests
 */
import "./mocks/config.js";

import { vi } from "vitest";

import { Settings, ConsoleLoggingStrategy } from "@com.mgmtp.a12.utils/utils-logging";
import { isBrowser } from "@com.mgmtp.a12.widgets/widgets-core";

const logStrategy = new ConsoleLoggingStrategy(console);
logStrategy.digest = function (..._params: any[]) {
	// do nothing
};

// Silence all logger for all tests
Settings.LogStrategy = logStrategy;

if (isBrowser) {
	class ResizeObserverMock {
		observe = vi.fn();
		unobserve = vi.fn();
		disconnect = vi.fn();
	}
	const IntersectionObserverMock = vi.fn(function (this: Record<string, unknown>) {
		this.disconnect = vi.fn();
		this.observe = vi.fn();
		this.takeRecords = vi.fn();
		this.unobserve = vi.fn();
	});

	vi.stubGlobal("ResizeObserver", ResizeObserverMock);
	vi.stubGlobal("IntersectionObserver", IntersectionObserverMock);
	Element.prototype.scrollIntoView = vi.fn();

	if (typeof DOMRect === "undefined") {
		class DOMRectPolyfill {
			constructor(
				public x = 0,
				public y = 0,
				public width = 0,
				public height = 0
			) {}
			get top() {
				return this.y;
			}
			get left() {
				return this.x;
			}
			get right() {
				return this.x + this.width;
			}
			get bottom() {
				return this.y + this.height;
			}
			toJSON() {
				return { x: this.x, y: this.y, width: this.width, height: this.height };
			}
			static fromRect(other?: DOMRectInit) {
				return new DOMRectPolyfill(other?.x, other?.y, other?.width, other?.height);
			}
		}
		vi.stubGlobal("DOMRect", DOMRectPolyfill);
	}
}
