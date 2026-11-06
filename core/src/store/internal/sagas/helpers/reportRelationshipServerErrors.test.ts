/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

import { expectSaga } from "redux-saga-test-plan";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
	Commands as FormEngineCommands,
	FormEngineActions,
	FormEngineSelectors
} from "@com.mgmtp.a12.formengine/formengine-core";

import type { RelationshipUiModel } from "../../../../models/index.js";
import { ModelSelectors } from "../../selectors/model.js";

import { reportRelationshipServerErrors } from "./reportRelationshipServerErrors.js";

const ACTIVITY_ID = "activity-1";

const STATE_WITH_ACTIVITIES_SLICE = { activities: { [ACTIVITY_ID]: {} } };

const formModel = {
	header: { id: "form", name: "form" },
	content: {
		screens: [
			{
				id: "Screen1",
				name: "Screen1",
				type: "Screen",
				screenElements: [
					{ id: "dualPane1", name: "dualPane1", type: "CustomScreenElement", reference: "reFacilities" },
					{ id: "tableList1", name: "tableList1", type: "CustomScreenElement", reference: "reFacilitiesTable" }
				]
			}
		]
	}
};

function uiModel(id: string, relationshipName: string): DeepPartial<RelationshipUiModel> {
	return { header: { id }, content: { relationshipName } };
}

const error = {
	relationshipName: "FacilityToRoom",
	errorText: "Too many links.",
	errorTextKey: "re.error.upperBound",
	errorCode: "UPPER_BOUND_REACHED",
	language: "en"
};

function mockState(uiModels: readonly DeepPartial<RelationshipUiModel>[], model: unknown = formModel) {
	vi.spyOn(FormEngineSelectors, "engineState").mockReturnValue((() => ({ models: { formModel: model } })) as never);
	vi.spyOn(ModelSelectors, "uiModels").mockReturnValue((() => uiModels) as never);
}

function entryCommandPuts(effects: { readonly put?: readonly { readonly payload: { readonly action: unknown } }[] }) {
	return (effects.put ?? [])
		.map((p) => p.payload.action)
		.filter(FormEngineActions.command.match)
		.filter((action) => action.payload.activityId === ACTIVITY_ID)
		.map((action) => action.payload.engineEvent)
		.filter(FormEngineCommands.setCustomMessageEntry.match);
}

describe("reportRelationshipServerErrors", () => {
	beforeEach(() => {
		vi.restoreAllMocks();
	});

	it("puts the error on the Custom Screen Element that shows the relationship", async () => {
		mockState([uiModel("reFacilities", "FacilityToRoom")]);

		const { returnValue, effects } = await expectSaga(reportRelationshipServerErrors, ACTIVITY_ID, [error])
			.withState(STATE_WITH_ACTIVITIES_SLICE)
			.silentRun();

		expect(returnValue).toBe(true);

		const [entry] = entryCommandPuts(effects);

		expect(entry).toBeDefined();
		expect(entry!.payload.entry.validationMessages[0].errorCode).toBe("UPPER_BOUND_REACHED");
	});

	it("shows and focuses the validation bar once something was reported", async () => {
		mockState([uiModel("reFacilities", "FacilityToRoom")]);

		await expectSaga(reportRelationshipServerErrors, ACTIVITY_ID, [error])
			.withState(STATE_WITH_ACTIVITIES_SLICE)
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

	it("reports on every element showing the same relationship", async () => {
		mockState([
			uiModel("reFacilities", "FacilityToRoom"),
			uiModel("reFacilitiesTable", "FacilityToRoom"),
			uiModel("reOther", "RoomToDesk")
		]);

		const { effects } = await expectSaga(reportRelationshipServerErrors, ACTIVITY_ID, [error])
			.withState(STATE_WITH_ACTIVITIES_SLICE)
			.silentRun();

		expect(entryCommandPuts(effects)).toHaveLength(2);
	});

	it("reports nothing when no UI model shows the relationship", async () => {
		mockState([uiModel("reOther", "RoomToDesk")]);

		const { returnValue, effects } = await expectSaga(reportRelationshipServerErrors, ACTIVITY_ID, [error])
			.withState(STATE_WITH_ACTIVITIES_SLICE)
			.silentRun();

		expect(returnValue).toBe(false);
		expect(effects.put).toBeUndefined();
	});

	it("reports nothing when the form model is not available", async () => {
		vi.spyOn(FormEngineSelectors, "engineState").mockReturnValue((() => undefined) as never);

		const { returnValue } = await expectSaga(reportRelationshipServerErrors, ACTIVITY_ID, [error]).silentRun();

		expect(returnValue).toBe(false);
	});

	it("does nothing for an empty error list", async () => {
		const { returnValue, effects } = await expectSaga(reportRelationshipServerErrors, ACTIVITY_ID, []).silentRun();

		expect(returnValue).toBe(false);
		expect(effects.select).toBeUndefined();
	});
});
