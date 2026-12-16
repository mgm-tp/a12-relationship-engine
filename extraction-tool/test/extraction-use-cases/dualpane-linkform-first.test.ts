// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { it, expect, describe } from "vitest";

import { record } from "./co-insurer-dualpane-fixture.js";
import {
	PRODUCT_BINDING,
	CUSTOMER_BINDING,
	runDualPaneLinkFormFirstExtraction
} from "./dualpane-linkform-first-fixture.js";
import { array, optionalRecord } from "./fixture-utils.js";

function headerLabelTexts(header: unknown): readonly string[] {
	const labels = record(header).labels;

	if (labels === undefined) {
		return [];
	}

	return array(labels, "header labels").map((label) => {
		const text = optionalRecord(label)?.text;

		return typeof text === "string" ? text : "";
	});
}

describe("A12RE-360: DualPaneSelection models[] with the link form before the overview", () => {
	it("does not throw ModelNotFoundError — extractionTransform completes for the form-first binding shape", () => {
		expect(() => runDualPaneLinkFormFirstExtraction()).not.toThrow();
	});

	it("produces a RuM for both bindings, proving the second binding is reached", () => {
		const result = runDualPaneLinkFormFirstExtraction();

		const productRum = result.rumModelFor(PRODUCT_BINDING);
		const customerRum = result.rumModelFor(CUSTOMER_BINDING);

		expect(record(productRum.content).relationshipName).toBe(PRODUCT_BINDING.relationshipId);
		expect(record(customerRum.content).relationshipName).toBe(CUSTOMER_BINDING.relationshipId);
	});

	it("resolves the selected-items overview on each RuM's component to the overview, not the link form", () => {
		const result = runDualPaneLinkFormFirstExtraction();

		for (const spec of [PRODUCT_BINDING, CUSTOMER_BINDING]) {
			const rum = result.rumModelFor(spec);
			const component = record(record(rum.content).component);

			expect(component.selectedItemsOverviewModel).toBe(spec.selectedOverviewId);
			expect(component.selectedItemsOverviewModel).not.toBe(spec.linkFormId);
			expect(component.linkFormModel).toBe(spec.linkFormId);
		}
	});

	it("lands the selected-pane label on the selected-items overview, not on the link form", () => {
		const result = runDualPaneLinkFormFirstExtraction();

		for (const spec of [PRODUCT_BINDING, CUSTOMER_BINDING]) {
			const selectedOverview = result.findSurvivingById(spec.selectedOverviewId);

			expect(selectedOverview).toBeDefined();
			expect(headerLabelTexts(selectedOverview?.header)).toContain(spec.selectedPaneLabelText);

			const linkForm = result.findSurvivingById(spec.linkFormId);

			expect(headerLabelTexts(linkForm?.header)).toHaveLength(0);
		}
	});
});
