// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import type { Labels, RelationshipModel } from "@com.mgmtp.a12.dataservices/dataservices-access";
import {
	type Locale,
	type LocalizationTreeMap,
	type Localizer,
	defaultLocalizerFactory
} from "@com.mgmtp.a12.utils/utils-localization";

import type { RelationshipUiModel } from "../../../../models/index.js";

import { resolveRelationshipLabel } from "./useResolveRelationshipLabel.js";

const US_LOCALE: Locale = { language: "en", country: "US" };
const DE_LOCALE: Locale = { language: "de", country: "DE" };

function buildLocalizer(locale: Locale, translations?: LocalizationTreeMap): Localizer {
	return defaultLocalizerFactory({ locale, translationSource: translations });
}

function buildUiModel(labels?: RelationshipUiModel["header"]["labels"]): RelationshipUiModel {
	const uiModel: DeepPartial<RelationshipUiModel> = {
		header: { id: "TeamComponents_RuM", modelType: "relationship-ui", modelVersion: "2.1.0", labels },
		content: {
			relationshipName: "ComponentTeam_Re",
			targetRole: "Component",
			component: { componentType: "TableList" }
		}
	};

	return uiModel as RelationshipUiModel;
}

function buildRelationshipModel(roleLabels: Labels[] = []): RelationshipModel {
	const relationshipModel: DeepPartial<RelationshipModel> = {
		header: { id: "ComponentTeam_Re" },
		content: {
			entityCharacteristics: [
				{ role: "Team", labels: [{ locale: "en", text: "Team" }] },
				{ role: "Component", labels: roleLabels }
			]
		}
	};

	return relationshipModel as RelationshipModel;
}

describe("resolveRelationshipLabel", () => {
	test("returns the label of the Relationship UI Model in the current language", () => {
		const uiModel = buildUiModel([
			{ locale: "en", text: "Shipped in" },
			{ locale: "de", text: "Ausgeliefert in" }
		]);
		const relationshipModel = buildRelationshipModel([{ locale: "de", text: "Komponente" }]);

		expect(resolveRelationshipLabel(uiModel, relationshipModel, buildLocalizer(DE_LOCALE))).toBe("Ausgeliefert in");
	});

	test("falls back to the target role label when the Relationship UI Model has no label", () => {
		const relationshipModel = buildRelationshipModel([{ locale: "en", text: "Components" }]);

		expect(resolveRelationshipLabel(buildUiModel(), relationshipModel, buildLocalizer(US_LOCALE))).toBe("Components");
	});

	test("falls back to the target role label when the Relationship UI Model label is empty", () => {
		const uiModel = buildUiModel([{ locale: "en", text: "" }]);
		const relationshipModel = buildRelationshipModel([{ locale: "en", text: "Components" }]);

		expect(resolveRelationshipLabel(uiModel, relationshipModel, buildLocalizer(US_LOCALE))).toBe("Components");
	});

	test("prefers the target role label in the current language over a Relationship UI Model label in another", () => {
		const uiModel = buildUiModel([{ locale: "en", text: "Shipped in" }]);
		const relationshipModel = buildRelationshipModel([
			{ locale: "en", text: "Components" },
			{ locale: "de", text: "Komponenten" }
		]);

		expect(resolveRelationshipLabel(uiModel, relationshipModel, buildLocalizer(DE_LOCALE))).toBe("Komponenten");
	});

	test("returns the application translation of the Relationship UI Model key", () => {
		const uiModel = buildUiModel([{ locale: "en", text: "Shipped in" }]);
		const localizer = buildLocalizer(US_LOCALE, {
			en: { relationship: { relationshipUiModel: { TeamComponents_RuM: { labels: "Delivered in" } } } }
		});

		expect(resolveRelationshipLabel(uiModel, buildRelationshipModel(), localizer)).toBe("Delivered in");
	});

	test("returns the application translation of the target role key", () => {
		const relationshipModel = buildRelationshipModel([{ locale: "en", text: "Components" }]);
		const localizer = buildLocalizer(US_LOCALE, {
			en: { relationship: { relationshipModel: { ComponentTeam_Re: { Component: { labels: "Parts" } } } } }
		});

		expect(resolveRelationshipLabel(buildUiModel(), relationshipModel, localizer)).toBe("Parts");
	});

	test.each([
		[
			"no label is in the current language",
			buildUiModel([{ locale: "en", text: "Shipped in" }]),
			buildRelationshipModel([{ locale: "en", text: "Components" }]),
			DE_LOCALE
		],
		["neither has a label", buildUiModel(), buildRelationshipModel(), US_LOCALE],
		["the relationship model is not loaded", buildUiModel(), undefined, US_LOCALE]
	])("returns an empty label when %s", (_case, uiModel, relationshipModel, locale) => {
		expect(resolveRelationshipLabel(uiModel, relationshipModel, buildLocalizer(locale))).toBe("");
	});
});
