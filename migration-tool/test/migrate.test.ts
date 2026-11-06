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

import { test, expect, describe } from "vitest";

import { RelationshipUiMigrationTool } from "../src/api.js";

const LABEL = [{ locale: "en", text: "Edit" }];

function createModel(buttons: ReadonlyArray<Record<string, unknown>> | undefined, modelVersion: string) {
	return {
		header: { id: "RuMWithIcon", modelType: "relationship-ui", modelVersion },
		content: {
			relationshipName: "Brand_Product",
			targetRole: "product",
			component: {
				componentType: "TableList",
				...(buttons && { buttons })
			}
		}
	};
}

describe.each(["2.0.0-alpha.2", "2.0.0"])("RelationshipUiMigrationTool from %s", (modelVersion) => {
	test("drops a button icon that has no name", () => {
		const [result] = RelationshipUiMigrationTool.migrate([
			createModel([{ event: "event_open_edit_modal", icon: {}, label: LABEL }], modelVersion)
		]);

		expect(result.status).toBe("success");
		expect(result.status === "success" && result.model).toEqual(
			createModel([{ event: "event_open_edit_modal", label: LABEL }], "2.1.0")
		);
	});

	test("keeps a button icon that has a name", () => {
		const icon = { name: "edit", theme: "outlined" };
		const [result] = RelationshipUiMigrationTool.migrate([
			createModel([{ event: "event_open_edit_modal", icon, label: LABEL }], modelVersion)
		]);

		expect(result.status).toBe("success");
		expect(result.status === "success" && result.model).toEqual(
			createModel([{ event: "event_open_edit_modal", icon, label: LABEL }], "2.1.0")
		);
	});

	test("migrates a model without buttons unchanged apart from the version", () => {
		const [result] = RelationshipUiMigrationTool.migrate([createModel(undefined, modelVersion)]);

		expect(result.status).toBe("success");
		expect(result.status === "success" && result.model).toEqual(createModel(undefined, "2.1.0"));
	});

	test("migrates a model with button configurations have labelHidden set to false", () => {
		const [result] = RelationshipUiMigrationTool.migrate([
			createModel([{ event: "event_open_edit_modal", label: LABEL, labelHidden: false }], modelVersion)
		]);

		expect(result.status).toBe("success");
		expect(result.status === "success" && result.model).toEqual(
			createModel([{ event: "event_open_edit_modal", label: LABEL, labelHidden: false }], "2.1.0")
		);
	});
});
