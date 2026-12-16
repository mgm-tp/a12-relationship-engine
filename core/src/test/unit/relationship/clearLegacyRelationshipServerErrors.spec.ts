// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { expectSaga } from "redux-saga-test-plan";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ActivitySelectors, type Activity } from "@com.mgmtp.a12.client/client-core";
import {
	Commands as FormEngineCommands,
	FormEngineActions,
	FormEngineSelectors
} from "@com.mgmtp.a12.formengine/formengine-core";

import { clearLegacyRelationshipServerErrors } from "../../../internal/relationship/platform/relationshipDataProvider/server/clearLegacyRelationshipServerErrors.js";
import { RelationshipSelectors } from "../../../internal/relationship/selectors.js";
import { createActivity } from "../../utils/activity.js";

const ACTIVITY_ID = "activity-1";
const RELATIONSHIP_NAME = "FacilityToRoom";
const nonCddActivity = createActivity({ id: ACTIVITY_ID });

const formModel = {
	header: { id: "form", name: "form" },
	content: {
		screens: [
			{
				id: "Screen1",
				name: "Screen1",
				type: "Screen",
				screenElements: [
					{ id: "relElement1", name: "relElement1", type: "CustomScreenElement" },
					{ id: "relElement2", name: "relElement2", type: "CustomScreenElement" }
				]
			}
		]
	}
};

function binding(elementId: string, relationshipName: string) {
	return { elementId, details: { relationshipName } };
}

function mockState(bindings: readonly unknown[], model: unknown = formModel, activity: Activity = nonCddActivity) {
	vi.spyOn(ActivitySelectors, "activityById").mockReturnValue((() => activity) as never);
	vi.spyOn(FormEngineSelectors, "engineState").mockReturnValue((() => ({ models: { formModel: model } })) as never);
	vi.spyOn(RelationshipSelectors, "relationshipBindings").mockReturnValue((() => bindings) as never);
}

function clearedEntryPuts(effects: { readonly put?: readonly { readonly payload: { readonly action: unknown } }[] }) {
	return (effects.put ?? [])
		.map((p) => p.payload.action)
		.filter(FormEngineActions.command.match)
		.filter((action) => action.payload.activityId === ACTIVITY_ID)
		.map((action) => action.payload.engineEvent)
		.filter(FormEngineCommands.setCustomMessageEntry.match);
}

describe("clearLegacyRelationshipServerErrors", () => {
	beforeEach(() => {
		vi.restoreAllMocks();
	});

	it("clears the entry of the element bound to the relationship", async () => {
		mockState([binding("relElement1", RELATIONSHIP_NAME)]);

		const { effects } = await expectSaga(
			clearLegacyRelationshipServerErrors,
			ACTIVITY_ID,
			RELATIONSHIP_NAME
		).silentRun();

		const puts = clearedEntryPuts(effects);

		expect(puts).toHaveLength(1);
		expect(puts[0]?.payload.entry.validationMessages).toEqual([]);
	});

	it("clears the entry of every element bound to the same relationship", async () => {
		mockState([binding("relElement1", RELATIONSHIP_NAME), binding("relElement2", RELATIONSHIP_NAME)]);

		const { effects } = await expectSaga(
			clearLegacyRelationshipServerErrors,
			ACTIVITY_ID,
			RELATIONSHIP_NAME
		).silentRun();

		expect(clearedEntryPuts(effects)).toHaveLength(2);
	});

	it("does not show or focus the validation bar", async () => {
		mockState([binding("relElement1", RELATIONSHIP_NAME)]);

		const { effects } = await expectSaga(
			clearLegacyRelationshipServerErrors,
			ACTIVITY_ID,
			RELATIONSHIP_NAME
		).silentRun();

		const engineEvents = (effects.put ?? [])
			.map((p) => p.payload.action)
			.filter(FormEngineActions.command.match)
			.map((action) => action.payload.engineEvent);

		expect(engineEvents.some(FormEngineCommands.CorrectionMode.setValidationBarState.match)).toBe(false);
		expect(engineEvents.some(FormEngineCommands.CorrectionMode.focusValidationBar.match)).toBe(false);
	});

	it("puts nothing when no binding matches the relationship", async () => {
		mockState([binding("relElement1", "RoomToDesk")]);

		const { effects } = await expectSaga(
			clearLegacyRelationshipServerErrors,
			ACTIVITY_ID,
			RELATIONSHIP_NAME
		).silentRun();

		expect(effects.put).toBeUndefined();
	});

	it("puts nothing when the bound element is absent from the form model", async () => {
		mockState([binding("goneElement", RELATIONSHIP_NAME)]);

		const { effects } = await expectSaga(
			clearLegacyRelationshipServerErrors,
			ACTIVITY_ID,
			RELATIONSHIP_NAME
		).silentRun();

		expect(effects.put).toBeUndefined();
	});

	it("puts nothing without a form model", async () => {
		vi.spyOn(ActivitySelectors, "activityById").mockReturnValue((() => nonCddActivity) as never);
		vi.spyOn(FormEngineSelectors, "engineState").mockReturnValue((() => undefined) as never);
		vi.spyOn(RelationshipSelectors, "relationshipBindings").mockReturnValue((() => []) as never);

		const { effects } = await expectSaga(
			clearLegacyRelationshipServerErrors,
			ACTIVITY_ID,
			RELATIONSHIP_NAME
		).silentRun();

		expect(effects.put).toBeUndefined();
	});
});
