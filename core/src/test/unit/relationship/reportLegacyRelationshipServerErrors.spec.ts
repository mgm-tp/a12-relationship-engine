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

import { reportLegacyRelationshipServerErrors } from "../../../internal/relationship/platform/relationshipDataProvider/server/reportLegacyRelationshipServerErrors.js";
import { RelationshipSelectors } from "../../../internal/relationship/selectors.js";
import { createActivity } from "../../utils/activity.js";

const ACTIVITY_ID = "activity-1";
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
					{ id: "relElement2", name: "relElement2", type: "CustomScreenElement" },
					{ id: "relElement3", name: "relElement3", type: "CustomScreenElement", reference: "reFacilityToRoom" }
				]
			}
		]
	}
};

function binding(elementId: string, relationshipName: string) {
	return { elementId, details: { relationshipName } };
}

const error = {
	relationshipName: "FacilityToRoom",
	errorText: "Too many links.",
	errorTextKey: "re.error.upperBound",
	errorCode: "UPPER_BOUND_REACHED",
	language: "en"
};

const unplaceableError = {
	relationshipName: "RoomToDesk",
	errorText: "Too many desks.",
	errorTextKey: "re.error.upperBound",
	errorCode: "UPPER_BOUND_REACHED",
	language: "en"
};

function mockState(bindings: readonly unknown[], model: unknown = formModel, activity: Activity = nonCddActivity) {
	vi.spyOn(ActivitySelectors, "activityById").mockReturnValue((() => activity) as never);
	vi.spyOn(FormEngineSelectors, "engineState").mockReturnValue((() => ({ models: { formModel: model } })) as never);
	vi.spyOn(RelationshipSelectors, "relationshipBindings").mockReturnValue((() => bindings) as never);
}

function entryPuts(effects: { readonly put?: readonly { readonly payload: { readonly action: unknown } }[] }) {
	return (effects.put ?? [])
		.map((p) => p.payload.action)
		.filter(FormEngineActions.command.match)
		.filter((action) => action.payload.activityId === ACTIVITY_ID)
		.map((action) => action.payload.engineEvent)
		.filter(FormEngineCommands.setCustomMessageEntry.match);
}

describe("reportLegacyRelationshipServerErrors", () => {
	beforeEach(() => {
		vi.restoreAllMocks();
	});

	it("puts the error on the element bound to the relationship", async () => {
		mockState([binding("relElement1", "FacilityToRoom")]);

		const { returnValue, effects } = await expectSaga(reportLegacyRelationshipServerErrors, ACTIVITY_ID, [
			error
		]).silentRun();

		expect(returnValue).toBe(true);
		expect(entryPuts(effects)).toHaveLength(1);
	});

	it("reports on every element bound to the same relationship", async () => {
		mockState([binding("relElement1", "FacilityToRoom"), binding("relElement2", "FacilityToRoom")]);

		const { returnValue, effects } = await expectSaga(reportLegacyRelationshipServerErrors, ACTIVITY_ID, [
			error
		]).silentRun();

		expect(entryPuts(effects)).toHaveLength(2);
		expect(returnValue).toBe(true);
	});

	it("shows and focuses the validation bar once something was reported", async () => {
		mockState([binding("relElement1", "FacilityToRoom")]);

		await expectSaga(reportLegacyRelationshipServerErrors, ACTIVITY_ID, [error])
			.put(
				FormEngineActions.command({
					activityId: ACTIVITY_ID,
					engineEvent: FormEngineCommands.CorrectionMode.setValidationBarState({ validationBar: { visible: true } })
				})
			)
			.put(
				FormEngineActions.command({
					activityId: ACTIVITY_ID,
					engineEvent: FormEngineCommands.CorrectionMode.focusValidationBar()
				})
			)
			.silentRun();
	});

	it("places the placeable error and leaves the one with no matching binding unplaced", async () => {
		mockState([binding("relElement1", "FacilityToRoom")]);

		const { returnValue, effects } = await expectSaga(reportLegacyRelationshipServerErrors, ACTIVITY_ID, [
			error,
			unplaceableError
		]).silentRun();

		expect(returnValue).toBe(true);
		expect(entryPuts(effects)).toHaveLength(1);
	});

	it("reports nothing when no binding matches the relationship", async () => {
		mockState([binding("relElement1", "RoomToDesk")]);

		const { returnValue, effects } = await expectSaga(reportLegacyRelationshipServerErrors, ACTIVITY_ID, [
			error
		]).silentRun();

		expect(returnValue).toBe(false);
		expect(effects.put).toBeUndefined();
	});

	it("reports nothing when the bound element is absent from the form model", async () => {
		mockState([binding("goneElement", "FacilityToRoom")]);

		const { returnValue } = await expectSaga(reportLegacyRelationshipServerErrors, ACTIVITY_ID, [error]).silentRun();

		expect(returnValue).toBe(false);
	});

	it("reports nothing without a form model or for an empty list", async () => {
		mockState([], undefined);

		const noModel = await expectSaga(reportLegacyRelationshipServerErrors, ACTIVITY_ID, [error]).silentRun();
		const noErrors = await expectSaga(reportLegacyRelationshipServerErrors, ACTIVITY_ID, []).silentRun();

		expect(noModel.returnValue).toBe(false);
		expect(noErrors.returnValue).toBe(false);
	});
});
