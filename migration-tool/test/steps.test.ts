// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import type { RelationshipUiModel } from "../src/internal/steps/version-2.0.0-alpha.1/relationship-ui-model.js";
import transform from "../src/internal/steps/version-2.0.0-alpha.2/transform.js";

const BASE_MODEL: RelationshipUiModel = {
	header: {
		id: "test-rum",
		modelType: "relationship-ui",
		modelVersion: "2.0.0-alpha.1"
	},
	content: {
		relationshipName: "ProductBrand",
		targetRole: "Product",
		component: {
			componentType: "TableList"
		}
	}
};

const LABEL = [{ locale: "en", text: "Products" }];

describe("@com.mgmtp.a12.relationshipengine/relationshipengine-model-migration steps", () => {
	test("moves content.label to header.labels and bumps the model version", () => {
		const migratedModel = transform({
			...BASE_MODEL,
			content: {
				...BASE_MODEL.content,
				label: LABEL
			}
		});

		expect(migratedModel.header.labels).toEqual(LABEL);
		expect(migratedModel.content).not.toHaveProperty("label");
	});

	test("keeps header.labels untouched when content.label is absent", () => {
		const migratedModel = transform({
			...BASE_MODEL,
			header: {
				...BASE_MODEL.header,
				labels: LABEL
			}
		});

		expect(migratedModel.header.labels).toEqual(LABEL);
		expect(migratedModel.content).not.toHaveProperty("label");
	});

	test("moves an empty content.label array to header.labels unchanged", () => {
		const migratedModel = transform({
			...BASE_MODEL,
			content: {
				...BASE_MODEL.content,
				label: []
			}
		});

		expect(migratedModel.header.labels).toEqual([]);
		expect(migratedModel.content).not.toHaveProperty("label");
	});
});
