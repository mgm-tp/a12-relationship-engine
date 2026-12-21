// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { type ApplicationModel } from "@com.mgmtp.a12.client/client-core";

export const applicationModules: ApplicationModel.Module[] = [
	{
		name: "module",
		menu: {
			name: "module",
			label: [{ locale: "en", text: "module" }],
			initialActivity: {
				descriptor: {
					model: "any"
				}
			}
		},
		flows: [
			{
				name: "flow",
				scenes: [
					{
						name: "scene1",
						matchConditions: [
							{
								key: "model",
								mustEqual: "any"
							},
							{
								key: "instance",
								isSet: false
							}
						],
						sceneChange: {
							onEnter: [
								{
									type: "VIEW_ADD",
									name: "OverviewCRUD",
									models: [{ modelType: "overview", name: "CRUD-overview" }]
								}
							]
						}
					},
					{
						name: "scene2",
						matchConditions: [
							{
								key: "model",
								mustEqual: "any"
							},
							{
								key: "instance",
								isSet: true
							}
						],
						sceneChange: {
							onEnter: [
								{
									type: "VIEW_ADD",
									name: "FormEngine",
									models: [{ modelType: "form", name: "CRUD" }]
								}
							]
						}
					}
				]
			}
		]
	}
];
