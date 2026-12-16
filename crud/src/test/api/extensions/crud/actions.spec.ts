// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

import { CRUDActions } from "../../../../internal/actions.js";

describe("com.mgmtp.a12.crud.lib.extensions.crud.actions", () => {
	describe("CRUDActions", () => {
		describe("createNewDocument is an ActionCreator, which", () => {
			describe("given the id of an activity", () => {
				test("creates a CreateNewDocument action for this activity with the payload containing the id", () => {
					const payload: CRUDActions.CreateNewDocumentPayload = {
						activityId: "1",
						model: "CRUD"
					};
					const expectedAction: Action<CRUDActions.CreateNewDocumentPayload> = {
						type: CRUDActions.createNewDocument.type,
						payload
					};

					expect(CRUDActions.createNewDocument(payload)).toEqual(expectedAction);
				});
			});

			describe("given the id of an activity and an optional model", () => {
				test("creates a CreateNewDocument action for this activity with the payload containing the id and the model.", () => {
					const payload: CRUDActions.CreateNewDocumentPayload = {
						activityId: "1",
						model: "CRUD"
					};
					const expectedAction: Action<CRUDActions.CreateNewDocumentPayload> = {
						type: CRUDActions.createNewDocument.type,
						payload
					};

					expect(CRUDActions.createNewDocument(payload)).toEqual(expectedAction);
				});
			});
		});

		describe("selectRow is an ActionCreator, which", () => {
			describe("given the id of an activity, a model and an instanceId", () => {
				test("creates selectRow action for this activity with the payload containing the id, the model and the instanceId", () => {
					const payload: CRUDActions.SelectRowPayload = {
						activityId: "1",
						instanceId: "A"
					};
					const expectedAction: Action<CRUDActions.SelectRowPayload> = {
						type: CRUDActions.selectRow.type,
						payload
					};

					expect(CRUDActions.selectRow(payload)).toEqual(expectedAction);
				});
			});
		});

		describe("deleteRow is an ActionCreator, which", () => {
			describe("given the id of an activity and an instanceId", () => {
				test("creates deleteRow action for this activity with the payload containing the id and the instanceId", () => {
					const payload: CRUDActions.DeleteRowPayload = {
						activityId: "1",
						instanceId: "A"
					};
					const expectedAction: Action<CRUDActions.DeleteRowPayload> = {
						type: CRUDActions.deleteRow.type,
						payload
					};

					expect(CRUDActions.deleteRow(payload)).toEqual(expectedAction);
				});
			});
		});
	});
});
