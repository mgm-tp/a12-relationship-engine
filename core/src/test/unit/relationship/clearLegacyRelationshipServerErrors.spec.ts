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
