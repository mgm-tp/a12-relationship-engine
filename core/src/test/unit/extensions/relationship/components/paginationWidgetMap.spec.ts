// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import { DefaultWidgetMap } from "@com.mgmtp.a12.overviewengine/overviewengine-core";

import { paginationWidgetMap } from "../../../../../internal/relationship/ui/components/paginationWidgetMap.js";

describe("com.mgmtp.a12.relationshipengine-core.relationship-engine.paginationWidgetMap", () => {
	test.each([undefined, "default" as const])("keeps the Overview Engine's widget map for %s", (paginationType) => {
		expect(paginationWidgetMap(paginationType)).toBeUndefined();
	});

	test("replaces only the Pagination widget for 'input'", () => {
		const widgetMap = paginationWidgetMap("input");

		expect(widgetMap?.Pagination).not.toBe(DefaultWidgetMap.Pagination);
		expect({ ...widgetMap, Pagination: undefined }).toEqual({ ...DefaultWidgetMap, Pagination: undefined });
	});

	test("returns the same widget map on every call, so the Overview Engine does not re-render", () => {
		expect(paginationWidgetMap("input")).toBe(paginationWidgetMap("input"));
	});
});
