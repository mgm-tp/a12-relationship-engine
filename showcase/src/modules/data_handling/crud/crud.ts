// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { DynamicConfiguration } from "@com.mgmtp.a12.client/client-core";

import type { ViewNGComponents } from "../../../viewNGComponents.js";

const SECTION = "DataHandling";

export function createCRUDModule({ ShowcaseOverview, RelationshipFormEngine }: ViewNGComponents): DynamicConfiguration {
	return {
		id: "data_handling.crud",
		flows: [
			{
				name: "data_handling.crud",
				scenes: [
					{
						name: "CRUDOverview",
						matches: (d) => d.section === SECTION && d.feature === "CRUD" && d.model === "CRUDExample" && !d.instance,
						sceneChange: {
							onEnter: [
								{ type: "DYNAMIC_CLEAR_REGION", region: "/CONTENT" },
								{
									type: "DYNAMIC_ADD_VIEW",
									region: "/CONTENT",
									component: ShowcaseOverview,
									constraints: { type: "MasterDetail" },
									models: [{ modelType: "overview", name: "CRUD-overview" }]
								}
							]
						}
					},
					{
						name: "CRUDForm",
						matches: (d) =>
							d.section === SECTION && d.feature === "CRUD" && d.model === "CRUD-document" && !!d.instance,
						sceneChange: {
							onEnter: [
								{
									type: "DYNAMIC_ADD_VIEW",
									region: "/CONTENT",
									component: RelationshipFormEngine,
									models: [{ modelType: "form", name: "CRUD-form" }]
								}
							]
						}
					},
					{
						name: "CRUDNewForm",
						matches: (d) =>
							d.section === SECTION && d.feature === "CRUDNEW" && d.model === "CRUDExample" && !!d.instance,
						sceneChange: {
							onEnter: [
								{
									type: "DYNAMIC_ADD_VIEW",
									region: "/CONTENT",
									component: RelationshipFormEngine,
									models: [{ modelType: "form", name: "CRUD-form" }]
								}
							]
						}
					}
				]
			}
		]
	};
}
