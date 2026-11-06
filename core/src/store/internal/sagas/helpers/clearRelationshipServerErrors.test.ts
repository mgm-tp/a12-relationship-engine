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

import { clearRelationshipServerErrors } from "./clearRelationshipServerErrors.js";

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

function mockState(uiModels: readonly DeepPartial<RelationshipUiModel>[]) {
	vi.spyOn(FormEngineSelectors, "engineState").mockReturnValue((() => ({ models: { formModel } })) as never);
	vi.spyOn(ModelSelectors, "uiModels").mockReturnValue((() => uiModels) as never);
}

function entryPuts(effects: { readonly put?: readonly { readonly payload: { readonly action: unknown } }[] }) {
	return (effects.put ?? [])
		.map((p) => p.payload.action)
		.filter(FormEngineActions.command.match)
		.filter((action) => action.payload.activityId === ACTIVITY_ID)
		.map((action) => action.payload.engineEvent)
		.filter(FormEngineCommands.setCustomMessageEntry.match);
}

function isValidationBarCommand(action: unknown): boolean {
	if (
		FormEngineCommands.CorrectionMode.focusValidationBar.match(action) ||
		FormEngineCommands.CorrectionMode.setValidationBarState.match(action)
	) {
		return true;
	}

	return (
		FormEngineActions.command.match(action) &&
		(FormEngineCommands.CorrectionMode.focusValidationBar.match(action.payload.engineEvent) ||
			FormEngineCommands.CorrectionMode.setValidationBarState.match(action.payload.engineEvent))
	);
}

describe("clearRelationshipServerErrors", () => {
	beforeEach(() => {
		vi.restoreAllMocks();
	});

	it("empties the message list, which removes the entry", async () => {
		mockState([uiModel("reFacilities", "FacilityToRoom")]);

		const { effects } = await expectSaga(clearRelationshipServerErrors, ACTIVITY_ID, "FacilityToRoom")
			.withState(STATE_WITH_ACTIVITIES_SLICE)
			.silentRun();
		const [entry] = entryPuts(effects);

		expect(entry).toBeDefined();
		expect(entry!.payload.entry.validationMessages).toEqual([]);
	});

	it("clears every element showing the relationship", async () => {
		mockState([uiModel("reFacilities", "FacilityToRoom"), uiModel("reFacilitiesTable", "FacilityToRoom")]);

		const { effects } = await expectSaga(clearRelationshipServerErrors, ACTIVITY_ID, "FacilityToRoom")
			.withState(STATE_WITH_ACTIVITIES_SLICE)
			.silentRun();

		expect(entryPuts(effects)).toHaveLength(2);
	});

	it("leaves other relationships alone", async () => {
		mockState([uiModel("reOther", "RoomToDesk")]);

		const { effects } = await expectSaga(clearRelationshipServerErrors, ACTIVITY_ID, "FacilityToRoom")
			.withState(STATE_WITH_ACTIVITIES_SLICE)
			.silentRun();

		expect(entryPuts(effects)).toHaveLength(0);
	});

	it("never shows or focuses the validation bar, enveloped or raw", async () => {
		mockState([uiModel("reFacilities", "FacilityToRoom")]);

		const { effects } = await expectSaga(clearRelationshipServerErrors, ACTIVITY_ID, "FacilityToRoom")
			.withState(STATE_WITH_ACTIVITIES_SLICE)
			.silentRun();
		const barPuts = (effects.put ?? []).filter((p) => isValidationBarCommand(p.payload.action));

		expect(barPuts).toHaveLength(0);
	});

	it("does nothing without a form model", async () => {
		vi.spyOn(FormEngineSelectors, "engineState").mockReturnValue((() => undefined) as never);

		const { effects } = await expectSaga(clearRelationshipServerErrors, ACTIVITY_ID, "FacilityToRoom").silentRun();

		expect(effects.put).toBeUndefined();
	});
});
