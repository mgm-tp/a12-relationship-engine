// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { it, expect, describe } from "vitest";

import { buildQueryId } from "../../client/internal/dataProvider/queryId.js";

describe("buildQueryId", () => {
	it("concatenates segments with underscores", () => {
		expect(buildQueryId("RelModel", "target", "dropdown")).toBe("RelModel_target_dropdown");
	});

	it("appends suffix when provided", () => {
		expect(buildQueryId("RelModel", "target", "dropdown", "selected")).toBe("RelModel_target_dropdown_selected");
	});

	it("sanitizes spaces and slashes to underscores", () => {
		expect(buildQueryId("Rel Model", "tar/get", "drop down")).toBe("Rel_Model_tar_get_drop_down");
	});

	it("preserves dots and dashes", () => {
		expect(buildQueryId("rel.model", "tar-get", "type")).toBe("rel.model_tar-get_type");
	});

	it("sanitizes suffix as well", () => {
		expect(buildQueryId("Rel", "role", "type", "suf fix")).toBe("Rel_role_type_suf_fix");
	});
});
