// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { type ApplicationModel, NEW_INSTANCE_IDENTIFIER } from "@com.mgmtp.a12.client/client-core";

export const model: ApplicationModel = {
	header: {
		id: "CRUD_Test_Model",
		modelType: "application",
		modelVersion: "1.0.0",
		locales: [{ code: "en" }]
	},
	content: {
		region: {
			name: "APP",
			layout: { name: "ApplicationFrame" },
			subRegions: []
		},
		defaultRegion: ["CONTENT"],
		modules: [
			{
				name: "CRUD Module",
				menu: {
					name: "crud",
					label: [{ locale: "en", text: "CRUD" }],
					initialActivity: {
						descriptor: {
							model: "CRUD"
						}
					}
				},
				flows: [
					{
						name: "CRUDFlow1",
						scenes: [
							{
								name: "CRUDOverview",
								description: "Overview of CRUD",
								matchConditions: [
									{
										key: "model",
										mustEqual: "CRUD"
									},
									{
										key: "instance",
										isSet: false
									}
								],
								sceneChange: {
									onEnter: [
										{
											type: "REGION_CLEAR"
										},
										{
											type: "VIEW_ADD",
											name: "OverviewCRUD",
											models: [{ modelType: "overview", name: "CRUD-overview" }]
										}
									]
								}
							},
							{
								name: "CRUDForm",
								description: "Specific Form of CRUD",
								matchConditions: [
									{
										key: "instance",
										isSet: true
									}
								],
								priorScene: "CRUDOverview",
								sceneChange: {
									onEnter: [
										{
											type: "VIEW_ADD",
											name: "FormEngine",
											models: [{ modelType: "form", name: "CRUD-form" }]
										}
									]
								}
							}
						]
					}
				]
			}
		]
	}
};

/**
 * Mock document factory for CRUD models
 */
export function document(i: number): object {
	const result = {
		id: `CRUD-document/${i}`,
		modelId: "CRUD-document",
		root: {
			DummyField: `Field${i}.1`
		}
	};

	return result;
}

export const DATA_FOR_CRUD = {
	id: NEW_INSTANCE_IDENTIFIER,
	modelId: "CRUD-document",
	root: {
		DummyField: `Value1.1`
	}
};
