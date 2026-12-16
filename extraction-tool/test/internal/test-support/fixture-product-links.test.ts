// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { it, expect, describe } from "vitest";

import type { GenericModel } from "@com.mgmtp.a12.migrationtool/migrationtool-core/types";

import { loadFixtureModels } from "./fixture-context-factory.js";

const PRODUCT_BUNDLE_PATHS = [
	"products/ProductBundle/relationship.json",
	"products/ProductBundle/document-model.json",
	"products/ProductBundle/link-document-model.json"
] as const;

const PRODUCT_BRAND_PATHS = [
	"products/ProductBrand/relationship.json",
	"products/ProductBrand/document-model.json",
	"products/ProductBrand/link-document-model.json"
] as const;

describe("product link document fixtures", () => {
	it("load link documents referenced by LINK relationship fixtures", () => {
		expect(loadableLinkDocumentIds(PRODUCT_BUNDLE_PATHS)).toContain("ProductBundle_LinkModel");
		expect(loadableLinkDocumentIds(PRODUCT_BRAND_PATHS)).toContain("ProductBrand_AdditionalFieldsModel");
	});
});

function loadableLinkDocumentIds(fixturePaths: readonly string[]): readonly string[] {
	const models = loadFixtureModels(fixturePaths);
	const fixtureIds = new Set(models.map(getModelId));
	const relationshipModel = models.find(hasLinkDocumentModel);
	const linkDocumentModel = relationshipModel?.content.linkDocumentModel;

	return typeof linkDocumentModel === "string" && fixtureIds.has(linkDocumentModel) ? [linkDocumentModel] : [];
}

function getModelId(model: GenericModel): string {
	const id = (model as { readonly header?: { readonly id?: unknown } }).header?.id;

	if (typeof id !== "string") {
		throw new Error("Fixture model must contain header.id");
	}

	return id;
}

function hasLinkDocumentModel(
	model: GenericModel
): model is GenericModel & { readonly content: { readonly linkDocumentModel: unknown } } {
	const content = (model as { readonly content?: unknown }).content;

	return typeof content === "object" && content !== null && "linkDocumentModel" in content;
}
