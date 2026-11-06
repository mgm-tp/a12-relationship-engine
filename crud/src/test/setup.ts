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
