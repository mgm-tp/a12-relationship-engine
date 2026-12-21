// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, test, expect, beforeEach } from "vitest";

import { type EntityInstancePath, type GroupInstance } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";

import { resetDocRefCounterForTesting } from "../../../../internal/cdm/cdd/redux/newDocRef.js";
import { addGroupInstance } from "../../../../internal/cdm/cddUtils/addGroupInstance.js";
import {
	type DgChangeLog,
	type DocumentGraph,
	resetAddedLinkIndexForTesting
} from "../../../../internal/documentGraph/core/index.js";

import { setupCddUtilsTestData } from "./testUtils.js";

describe("com.mgmtp.a12.client.extensions.cdm.cdd", () => {
	describe("cddUtils.addGroupInstance", () => {
		describe("given a path to a missing group instance and a defined group instance value", () => {
			test("updates the cdm data to contain the group instance and all contained values", () => {
				const { cdmData, documentModelsInScene, modelGraph } = setupCddUtilsTestData();

				const path: EntityInstancePath = [{ elementName: "businessPartner", index: 1 }];
				const value = {
					notes: [
						{
							note: "hello"
						}
					]
				};

				const expectedDg: DocumentGraph = {
					documents: {
						byDocRef: {
							"cddDocument/0": {
								docRef: "cddDocument/0",
								document: {},
								documentModelName: "NaturalPersonCDM",
								loadingState: "loaded"
							},
							__NEW__: {
								docRef: "__NEW__",
								document: {
									businessPartner: {
										notes: [
											{
												note: "hello"
											}
										]
									}
								},
								documentModelName: "NaturalPerson-document",
								loadingState: "loaded"
							}
						}
					},
					links: {
						byId: {},
						linkIdsByDocId: {}
					}
				};
				const expectedCl: DgChangeLog = {
					changes: [
						{
							kind: "docAdded",
							docRef: "__NEW__"
						},
						{
							kind: "docChanged",
							docRef: "__NEW__"
						}
					],
					changeCounter: 4
				};
				const expectedCdd: GroupInstance = {
					businessPartner: {
						notes: [
							{
								note: "hello"
							}
						]
					},
					t_docRef: "__NEW__",
					id: "__NEW__",
					modelId: "NaturalPerson-document"
				};

				const actual = addGroupInstance(cdmData, value, path, documentModelsInScene, modelGraph);

				expect(actual.documentGraph).toEqual(expectedDg);
				expect(actual.changeLog).toEqual(expectedCl);
				expect(actual.cddState.cachedCdd?.cdd).toEqual(expectedCdd);
			});
		});

		describe("given a path to a missing group instance and a defined empty group instance value", () => {
			test("updates the cdm data to contain the empty group instance", () => {
				const { cdmData, documentModelsInScene, modelGraph } = setupCddUtilsTestData();

				const path: EntityInstancePath = [{ elementName: "businessPartner", index: 1 }];
				const value = {};

				const expectedDg: DocumentGraph = {
					documents: {
						byDocRef: {
							"cddDocument/0": {
								docRef: "cddDocument/0",
								document: {},
								documentModelName: "NaturalPersonCDM",
								loadingState: "loaded"
							},
							__NEW__: {
								docRef: "__NEW__",
								document: {
									businessPartner: {}
								},
								documentModelName: "NaturalPerson-document",
								loadingState: "loaded"
							}
						}
					},
					links: {
						byId: {},
						linkIdsByDocId: {}
					}
				};
				const expectedCl: DgChangeLog = {
					changes: [
						{
							kind: "docAdded",
							docRef: "__NEW__"
						},
						{
							kind: "docChanged",
							docRef: "__NEW__"
						}
					],
					changeCounter: 2
				};
				const expectedCdd: GroupInstance = {
					businessPartner: {},
					t_docRef: "__NEW__",
					id: "__NEW__",
					modelId: "NaturalPerson-document"
				};

				const actual = addGroupInstance(cdmData, value, path, documentModelsInScene, modelGraph);

				expect(actual.documentGraph).toEqual(expectedDg);
				expect(actual.changeLog).toEqual(expectedCl);
				expect(actual.cddState.cachedCdd?.cdd).toEqual(expectedCdd);
			});
		});

		describe("given a path which points to field and some value", () => {
			beforeEach(() => {
				resetDocRefCounterForTesting();
				resetAddedLinkIndexForTesting();
			});
			test("throws an error", () => {
				const { cdmData, documentModelsInScene, modelGraph } = setupCddUtilsTestData();

				const path: EntityInstancePath = [
					{ elementName: "businessPartner", index: 1 },
					{ elementName: "id", index: 1 }
				];
				const value = "abc";

				expect(() => addGroupInstance(cdmData, value, path, documentModelsInScene, modelGraph)).toThrowError(
					`group not found: /businessPartner[1]/id[1]`
				);
			});
		});

		describe("given a path which doesn't point to an existing element and some value", () => {
			test("throws an error", () => {
				const { cdmData, documentModelsInScene, modelGraph } = setupCddUtilsTestData();

				const path: EntityInstancePath = [
					{ elementName: "businessPartner", index: 1 },
					{ elementName: "foobar", index: 1 }
				];
				const value = "abc";

				expect(() => addGroupInstance(cdmData, value, path, documentModelsInScene, modelGraph)).toThrowError(
					`group not found: /businessPartner[1]/foobar[1]`
				);
			});
		});
	});
});
