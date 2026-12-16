// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { it, vi, expect, describe } from "vitest";

import type { GenericModel } from "@com.mgmtp.a12.migrationtool/migrationtool-core/types";

import { extractionTransform } from "../../src/internal/steps/RuM/extraction/index.js";
import {
	loadFixtureModel,
	loadFixtureModels,
	createFixtureContext
} from "../internal/test-support/fixture-context-factory.js";

import { findScreenElementById } from "./annotation-form-fixture.js";
import { getHeaderLabels, runMultiRelCandidateExtraction } from "./category-candidate-fixture.js";
import { FIXTURES, INLINE_MODELS } from "./co-insurer-dualpane-fixture.js";
import { must, single, isRecord } from "./fixture-utils.js";

const CONTRACT_FORM_PATH = "shared/form-models/Contract-form.json";
/** The CustomScreenElement that hosts the CoInsurer DualPane binding of the Contract form. */
const DUAL_PANE_HOST_ID = "binding_909e2";
const AUTHORED_TITLE = {
	type: "Multilingual",
	multilingualText: {
		text: [
			{ locale: "en", text: "Co-insurers" },
			{ locale: "de", text: "Mitversicherer" }
		]
	}
};

interface ExtractionOutput {
	readonly dualPaneRuM: GenericModel;
	readonly updatedForm: GenericModel;
}

/** Runs the Contract form through extraction after giving the DualPane host the authored title. */
function extractContractFormWithAuthoredHostTitle(): ExtractionOutput {
	const form = structuredClone(loadFixtureModel(CONTRACT_FORM_PATH));
	const host = must(findScreenElementById(form, DUAL_PANE_HOST_ID), DUAL_PANE_HOST_ID) as { title?: unknown };
	host.title = AUTHORED_TITLE;

	const otherFixtures = FIXTURES.filter((path) => path !== CONTRACT_FORM_PATH);
	const harness = createFixtureContext({ models: [...loadFixtureModels(otherFixtures), form, ...INLINE_MODELS] });
	const updatedForm = extractionTransform(form, { log: vi.fn(), info: vi.fn(), error: vi.fn() }, harness.context);

	return { dualPaneRuM: single(harness.getAddedModels().filter(isDualPaneRuM), "DualPane RuM"), updatedForm };
}

function isDualPaneRuM(model: GenericModel): boolean {
	const { header, content } = model as { readonly header?: unknown; readonly content?: unknown };
	const component = isRecord(content) && isRecord(content.component) ? content.component : {};

	return isRecord(header) && header.modelType === "relationship-ui" && component.componentType === "DualPaneSelection";
}

describe("DualPane host element title", () => {
	// The CategoryCategoryAlias DualPane binding sits on a Section titled "Alias categories".
	it("leaves the DualPane RuM without header labels when the host is a titled Section", () => {
		const { dualPaneRuM } = runMultiRelCandidateExtraction(false);

		expect(getHeaderLabels(must(dualPaneRuM, "DualPane RuM"))).toEqual([]);
	});

	it("keeps an authored host title on the form element and out of the RuM", () => {
		const { dualPaneRuM, updatedForm } = extractContractFormWithAuthoredHostTitle();
		const host = findScreenElementById(updatedForm, DUAL_PANE_HOST_ID) as { title?: unknown } | undefined;

		expect(getHeaderLabels(dualPaneRuM)).toEqual([]);
		expect(host?.title).toEqual(AUTHORED_TITLE);
	});
});
