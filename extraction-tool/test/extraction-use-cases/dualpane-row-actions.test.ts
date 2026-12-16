// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { it, expect, describe } from "vitest";

import { getRowActivation } from "./fixture-utils.js";
import {
	isRecord,
	requireModel,
	getRowActions,
	type FixtureModel,
	getRowActionEvents,
	loadTypedFixtureModel,
	runLocationExtraction,
	LOCATION_EDIT_OVERVIEW_ID
} from "./location-dualpane-fixture.js";

describe("DualPane CHILD keepModels row actions", () => {
	it("keepModels DualPane CHILD selected overview has delete and restore row actions", () => {
		const result = runLocationExtraction(true);
		const selectedOverview = requireModel(result.findAddedById(LOCATION_EDIT_OVERVIEW_ID), LOCATION_EDIT_OVERVIEW_ID);

		expect(getRowActionEvents(selectedOverview)).toEqual(["event_delete_link", "event_restore_link"]);
		expect(getRowActions(selectedOverview)).toEqual(
			expect.arrayContaining([
				expect.objectContaining({ event: "event_delete_link", labelHidden: true }),
				expect.objectContaining({ event: "event_restore_link", labelHidden: true })
			])
		);
		expect(getRowActivation(selectedOverview)).toEqual({ type: "event", event: "event_delete_link" });
	});

	it("keepModels DualPane CHILD selected overview does NOT have edit-link action without linkDocumentModel", () => {
		const result = runLocationExtraction(true);
		const selectedOverview = requireModel(result.findAddedById(LOCATION_EDIT_OVERVIEW_ID), LOCATION_EDIT_OVERVIEW_ID);
		const relationship = loadTypedFixtureModel("shared/relationship-models/Location.json");

		expect(getRelationshipLinkDocumentModel(relationship)).toBeNull();
		expect(getRowActionEvents(selectedOverview)).not.toContain("event_edit_link_document");
	});

	it("DualPane row actions are present across all generated selected DualPane overviews", () => {
		const result = runLocationExtraction(true);
		const generatedSelectedOverviews = result.addedModels.filter(
			(model) => model.header.modelType === "overview" && model.header.id.endsWith("-edit")
		);

		expect(generatedSelectedOverviews.map((model) => model.header.id)).toEqual([LOCATION_EDIT_OVERVIEW_ID]);
		expect(generatedSelectedOverviews).toHaveLength(1);
		expect(generatedSelectedOverviews.every(hasDeleteAndRestoreActions)).toBe(true);
	});
});

function hasDeleteAndRestoreActions(model: FixtureModel): boolean {
	const events = getRowActionEvents(model);

	return events.includes("event_delete_link") && events.includes("event_restore_link");
}

function getRelationshipLinkDocumentModel(model: FixtureModel): unknown {
	return isRecord(model.content) ? model.content.linkDocumentModel : undefined;
}
