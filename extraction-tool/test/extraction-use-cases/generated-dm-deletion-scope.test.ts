// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { vi } from "vitest";
import { it, expect, describe } from "vitest";

import type { GenericModel } from "@com.mgmtp.a12.migrationtool/migrationtool-core/types";

import { DOCUMENT_MODEL_VERSION } from "../../src/internal/steps/RuM/extraction/constants.js";
import { extractionTransform } from "../../src/internal/steps/RuM/extraction/index.js";
import { loadFixtureModel, createFixtureContext } from "../internal/test-support/fixture-context-factory.js";

import {
	FIXTURE_PATHS,
	runLocationExtraction,
	createLocationOnlyFormModel,
	LOCATION_GENERATED_DOCUMENT_ID,
	createGeneratedLocationDocument
} from "./location-dualpane-fixture.js";

describe("____generated deletion scope — referenced generated DM", () => {
	it("referenced Foo____generated appears in deletion tracking when keepModels=false", () => {
		// LocationLinks-overview references Location_address____generated as
		// document-model-for-overview — that DM is therefore "referenced".
		const result = runLocationExtraction(false);

		expect(result.deletedIds).toContain(LOCATION_GENERATED_DOCUMENT_ID);
	});

	it("referenced Foo____generated does NOT appear in deletion tracking when keepModels=true", () => {
		const result = runLocationExtraction(true);

		expect(result.deletedIds).not.toContain(LOCATION_GENERATED_DOCUMENT_ID);
	});
});

const BAR_GENERATED_ID = "Bar____generated";

function createUnreferencedGeneratedDoc(): GenericModel {
	return {
		header: {
			id: BAR_GENERATED_ID,
			modelType: "document",
			modelVersion: DOCUMENT_MODEL_VERSION
		}
	} as GenericModel;
}

function runExtractionWithUnreferencedGeneratedDoc(keepModels: boolean): readonly string[] {
	const fixtureModels = FIXTURE_PATHS.map(loadFixtureModel);
	const formModel = createLocationOnlyFormModel();
	const generatedDoc = createGeneratedLocationDocument();
	const barDoc = createUnreferencedGeneratedDoc();
	const harness = createFixtureContext({
		models: [...fixtureModels, formModel, generatedDoc, barDoc],
		config: { keepModels }
	});

	extractionTransform(formModel, { log: vi.fn(), info: vi.fn(), error: vi.fn() }, harness.context);

	return harness.getDeletedIds();
}

describe("____generated deletion scope — unreferenced generated DM", () => {
	it("unreferenced Bar____generated does NOT appear in deletion tracking when keepModels=false", () => {
		const deletedIds = runExtractionWithUnreferencedGeneratedDoc(false);

		expect(deletedIds).not.toContain(BAR_GENERATED_ID);
	});

	it("unreferenced Bar____generated does NOT appear in deletion tracking when keepModels=true", () => {
		const deletedIds = runExtractionWithUnreferencedGeneratedDoc(true);

		expect(deletedIds).not.toContain(BAR_GENERATED_ID);
	});
});
