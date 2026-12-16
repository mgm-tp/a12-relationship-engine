// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import { RelationshipUiMigrationTool } from "../src/api.js";
import Schema_2_1_0 from "../src/internal/steps/version-2.1.0/schema.json" with { type: "json" };
import Schema_2_2_0 from "../src/internal/steps/version-2.2.0/schema.json" with { type: "json" };

const LABEL = [{ locale: "en", text: "Edit" }];
const LATEST_VERSION = "2.2.0";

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
			createModel([{ event: "event_open_edit_modal", label: LABEL }], LATEST_VERSION)
		);
	});

	test("keeps a button icon that has a name", () => {
		const icon = { name: "edit", theme: "outlined" };
		const [result] = RelationshipUiMigrationTool.migrate([
			createModel([{ event: "event_open_edit_modal", icon, label: LABEL }], modelVersion)
		]);

		expect(result.status).toBe("success");
		expect(result.status === "success" && result.model).toEqual(
			createModel([{ event: "event_open_edit_modal", icon, label: LABEL }], LATEST_VERSION)
		);
	});

	test("migrates a model without buttons unchanged apart from the version", () => {
		const [result] = RelationshipUiMigrationTool.migrate([createModel(undefined, modelVersion)]);

		expect(result.status).toBe("success");
		expect(result.status === "success" && result.model).toEqual(createModel(undefined, LATEST_VERSION));
	});

	test("migrates a model with button configurations have labelHidden set to false", () => {
		const [result] = RelationshipUiMigrationTool.migrate([
			createModel([{ event: "event_open_edit_modal", label: LABEL, labelHidden: false }], modelVersion)
		]);

		expect(result.status).toBe("success");
		expect(result.status === "success" && result.model).toEqual(
			createModel([{ event: "event_open_edit_modal", label: LABEL, labelHidden: false }], LATEST_VERSION)
		);
	});
});

describe("RelationshipUiMigrationTool from 2.1.0", () => {
	test("migrates a model unchanged apart from the version", () => {
		const [result] = RelationshipUiMigrationTool.migrate([createModel(undefined, "2.1.0")]);

		expect(result.status).toBe("success");
		expect(result.status === "success" && result.model).toEqual(createModel(undefined, LATEST_VERSION));
	});
});

describe("Relationship UI Model schema 2.2.0", () => {
	test("allows only true for content.labelHidden", () => {
		expect(Schema_2_2_0.definitions["RelationshipUiModel.Content"].properties.labelHidden).toMatchObject({
			type: "boolean",
			const: true
		});
	});

	test("has no content.labelHidden in 2.1.0", () => {
		expect(Schema_2_1_0.definitions["RelationshipUiModel.Content"].properties).not.toHaveProperty("labelHidden");
	});
});
